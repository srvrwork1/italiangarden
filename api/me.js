"use strict";

module.exports = async (req, res) => {
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/wedding_session=([^;]+)/);
  let user = null;
  if (match) {
    const kv = require('@vercel/kv');
    const session = await kv.get(`session:${match[1]}`);
    if (session) {
      user = { role: session.role, name: session.username };
    }
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ ok: true, user }));
};