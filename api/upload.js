"use strict";

const { put } = require('@vercel/blob');

module.exports = async (req, res) => {
  const { file, filename } = req.body;
  if (!file || !filename) {
    return res.status(400).json({ ok: false, error: "Data gambar hilang." });
  }
  try {
    const blob = await put(filename, file, { access: "public" });
    res.json({ ok: true, url: blob.url });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
};