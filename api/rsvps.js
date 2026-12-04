"use strict";

module.exports = async (req, res) => {
  // GET: public (untuk tampilkan di undangan)
  if (req.method === 'GET') {
    // Di sini biasanya baca dari KV atau return static kosong
    res.json({ ok: true, rsvps: [] });
    return;
  }
  // PUT/DELETE butuh developer
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/wedding_session=([^;]+)/);
  if (!match) return res.status(401).json({ ok: false, error: "Login dulu" });
  const kv = require('@vercel/kv');
  const user = await kv.get(`user:${match[1]}`);
  if (!user || user.role !== 'developer') {
    return res.status(403).json({ ok: false, error: "Forbidden" });
  }
  if (req.method === 'PUT') {
    const body = await req.text();
    // implement update RSVP di sini jika perlu
    res.json({ ok: true, rsvp: {} });
    return;
  }
  if (req.method === 'DELETE') {
    // implement delete RSVP
    res.json({ ok: true });
    return;
  }
  res.status(405).json({ ok: false, error: "Metode tidak diizinkan" });
};