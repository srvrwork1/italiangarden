"use strict";

const crypto = require("crypto");
const auth = require("../lib/auth");
const { readBody } = require("../lib/http");

function findClient(store) {
  return (store.users || []).find(function (item) {
    return item.role === "client";
  }) || null;
}

module.exports = async (req, res) => {
  const actor = await auth.requireUser(req, res, "developer");
  if (!actor) return;

  const store = await auth.getUsers();
  const client = findClient(store);

  if (req.method === "GET") {
    return res.status(200).json({ ok: true, client: client ? auth.publicUser(client) : null });
  }

  if (req.method === "POST") {
    if (client) {
      return res.status(409).json({ ok: false, error: "Client sudah ada. Maksimal satu akun client." });
    }
    let body;
    try {
      body = await readBody(req);
    } catch (error) {
      return res.status(400).json({ ok: false, error: error.message });
    }
    const name = String(body.name || "").trim().slice(0, 80);
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (name.length < 2) {
      return res.status(400).json({ ok: false, error: "Nama client minimal 2 karakter." });
    }
    if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
      return res.status(400).json({
        ok: false,
        error: "Username 3-32 karakter, hanya huruf, angka, titik, garis bawah, atau strip."
      });
    }
    if (store.users.some(function (item) { return item.username === username; })) {
      return res.status(409).json({ ok: false, error: "Username sudah digunakan." });
    }
    if (password.length < 6) {
      return res.status(400).json({ ok: false, error: "Password client minimal 6 karakter." });
    }
    const created = Object.assign(
      {
        id: crypto.randomUUID(),
        username: username,
        name: name,
        role: "client",
        createdAt: new Date().toISOString()
      },
      auth.hashPassword(password)
    );
    store.users.push(created);
    await auth.saveUsers(store);
    return res.status(201).json({ ok: true, client: auth.publicUser(created) });
  }

  if (req.method === "PUT") {
    if (!client) {
      return res.status(404).json({ ok: false, error: "Belum ada client yang dapat diperbarui." });
    }
    let body;
    try {
      body = await readBody(req);
    } catch (error) {
      return res.status(400).json({ ok: false, error: error.message });
    }
    const name = body.name !== undefined ? String(body.name).trim().slice(0, 80) : client.name;
    const username = body.username !== undefined ? String(body.username).trim().toLowerCase() : client.username;
    const password = body.password !== undefined ? String(body.password) : "";

    if (name.length < 2) {
      return res.status(400).json({ ok: false, error: "Nama client minimal 2 karakter." });
    }
    if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
      return res.status(400).json({
        ok: false,
        error: "Username 3-32 karakter, hanya huruf, angka, titik, garis bawah, atau strip."
      });
    }
    if (store.users.some(function (item) { return item.username === username && item.id !== client.id; })) {
      return res.status(409).json({ ok: false, error: "Username sudah digunakan." });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ ok: false, error: "Password client minimal 6 karakter." });
    }

    client.name = name;
    client.username = username;
    if (password) Object.assign(client, auth.hashPassword(password));
    await auth.saveUsers(store);
    return res.status(200).json({ ok: true, client: auth.publicUser(client) });
  }

  if (req.method === "DELETE") {
    if (!client) {
      return res.status(404).json({ ok: false, error: "Belum ada client." });
    }
    store.users = store.users.filter(function (item) { return item.id !== client.id; });
    await auth.saveUsers(store);
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ ok: false, error: "Metode tidak diizinkan." });
};
