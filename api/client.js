"use strict";

module.exports = async (req, res) => {
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/wedding_session=([^;]+)/);
  if (!match) return res.status(401).json({ ok: false, error: "Login dulu" });
  const kv = require('@vercel/kv');
  const user = await kv.get(`user:${match[1]}`);
  if (!user || user.role !== 'developer') {
    return res.status(403).json({ ok: false, error: "Hanya developer yang bisa akses." });
  }

  if (req.method === 'GET') {
    const client = await kv.get(`client:current`) || null;
    res.json({ ok: true, client: client ? { id: client.id, name: client.name, username: client.username } : null });
    return;
  }

  if (req.method === 'POST') {
    // cek sudah ada
    const existing = await kv.get(`client:current`);
    if (existing) return res.status(409).json({ ok: false, error: "Client sudah ada. Maksimal satu akun client." });
    const { name, username, password } = req.body;
    if (!name || !username || !password) return res.status(400).json({ ok: false, error: "Lengkapi data" });
    const hashed = { password: password }; // di sini seharusnya hash, tapi buat cepat dipakai langsung
    const client = { id: require('crypto').randomUUID(), name, username, role: 'client', createdAt: new Date().toISOString(), ...hashed };
    await kv.set(`client:current`, client);
    res.status(201).json({ ok: true, client: { id: client.id, name: client.name, username: client.username } });
    return;
  }

  if (req.method === 'PUT') {
    const { name, username, password } = req.body;
    const client = await kv.get(`client:current`);
    if (!client) return res.status(404).json({ ok: false, error: "Belum ada client" });
    if (name) client.name = name;
    if (username) client.username = username;
    if (password) client.password = password; // implement hash kalau mau
    await kv.set(`client:current`, client);
    // kalau password/diubah, boleh invalidate sesi client lama
    res.json({ ok: true, client: { id: client.id, name: client.name, username: client.username } });
    return;
  }

  if (req.method === 'DELETE') {
    await kv.del(`client:current`);
    res.json({ ok: true });
    return;
  }

  res.status(405).json({ ok: false, error: "Metode tidak diizinkan" });
};