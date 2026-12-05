"use strict";

const auth = require("../lib/auth");
const { readBody } = require("../lib/http");
const store = require("../lib/blob-store");

const EXTENSIONS = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg"
};

module.exports = async (req, res) => {
  const actor = await auth.requireUser(req, res, "developer");
  if (!actor) return;

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Metode tidak diizinkan." });
  }

  let body;
  try {
    body = await readBody(req);
  } catch (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }

  const data = String(body.data || body.file || "");
  const match = /^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i.exec(data);
  if (!match) {
    return res.status(400).json({ ok: false, error: "Format gambar tidak valid." });
  }

  const mime = match[1].toLowerCase();
  const ext = EXTENSIONS[mime];
  if (!ext) {
    return res.status(400).json({ ok: false, error: "Tipe gambar tidak didukung." });
  }

  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length > 8 * 1024 * 1024) {
    return res.status(400).json({ ok: false, error: "Ukuran gambar maksimal 8 MB." });
  }

  const rawName =
    String(body.filename || "gambar")
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9._-]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "gambar";

  const filename = Date.now() + "-" + rawName + "." + ext;

  try {
    const url = await store.writeBuffer("uploads/" + filename, buffer, mime);
    return res.status(200).json({ ok: true, url: url });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message || "Gagal mengunggah gambar." });
  }
};
