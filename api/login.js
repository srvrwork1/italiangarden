"use strict";

const auth = require("../lib/auth");
const { readBody } = require("../lib/http");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Metode tidak diizinkan." });
  }

  let body;
  try {
    body = await readBody(req);
  } catch (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }

  const username = String(body.username || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!username || !password) {
    return res.status(400).json({ ok: false, error: "Username dan password wajib diisi." });
  }

  const data = await auth.getUsers();
  const user = (data.users || []).find(function (item) {
    return item.username === username;
  });

  if (!user || !auth.verifyPassword(password, user)) {
    return res.status(401).json({ ok: false, error: "Username atau password salah." });
  }

  auth.setSessionCookie(req, res, user);
  res.status(200).json({ ok: true, user: auth.publicUser(user) });
};
