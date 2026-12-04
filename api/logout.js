"use strict";

module.exports = async (req, res) => {
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/wedding_session=([^;]+)/);
  if (match) {
    const kv = require('@vercel/kv');
    await kv.del(`session:${match[1]}`);
  }
  res.setHeader('Set-Cookie', `wedding_session=; Path=/; HttpOnly; Max-Age=0`);
  res.json({ ok: true });
};