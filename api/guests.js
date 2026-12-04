"use strict";

module.exports = async (req, res) => {
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/wedding_session=([^;]+)/);
  // Bisa diakses developer atau client
  let allowed = false;
  if (match) {
    const kv = require('@vercel/kv');
    const user = await kv.get(`user:${match[1]}`);
    if (user && (user.role === 'developer' || user.role === 'client')) allowed = true;
  }
  if (!allowed) return res.status(401).json({ ok: false, error: "Login dulu" });

  if (req.method === 'GET') {
    const kv = require('@vercel/kv');
    const list = await kv.get(`guests:list`) || [];
    res.json({ ok: true, guests: list });
    return;
  }
  if (req.method === 'POST') {
    const body = await req.text();
    const kv = require('@vercel/kv');
    const list = await kv.get(`guests:list`) || [];
    const newGuest = { id: require('crypto').randomUUID(), ...JSON.parse(body) };
    list.push(newGuest);
    await kv.set(`guests:list`, list);
    res.json({ ok: true, guest: newGuest });
    return;
  }
  if (req.method === 'PUT') {
    // implement update
    res.json({ ok: true });
    return;
  }
  if (req.method === 'DELETE') {
    // implement delete
    res.json({ ok: true });
    return;
  }
  res.status(405).json({ ok: false, error: "Metode tidak diizinkan" });
};