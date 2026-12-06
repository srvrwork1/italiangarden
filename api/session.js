"use strict";

const auth = require("../lib/auth");

module.exports = async (req, res) => {
  if (req.method === "GET") {
    const user = await auth.getSessionUser(req);
    return res.status(200).json({ ok: true, user: user ? auth.publicUser(user) : null });
  }

  if (req.method === "POST" || req.method === "DELETE") {
    auth.clearSessionCookie(res);
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ ok: false, error: "Metode tidak diizinkan." });
};
