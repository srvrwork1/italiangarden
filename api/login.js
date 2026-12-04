"use strict";

const kv = require('@vercel/kv');

module.exports = async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ ok: false, error: "Username dan password wajib diisi." });
  }
  const user = await kv.get(`user:${username}`);
  if (!user || user.password !== password) {
    return res.status(401).json({ ok: false, error: "Username atau password salah." });
  }
  const token = require('crypto').randomUUID();
  await kv.set(`session:${token}`, { username: user.username, role: user.role });
  res.setHeader('Set-Cookie', `wedding_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400`);
  res.json({ ok: true, user: { username: user.username, role: user.role } });
};