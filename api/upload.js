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
  "image/svg+xml": "svg",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/m4a": "m4a",
  "audio/ogg": "ogg",
  "audio/oga": "ogg",
  "audio/wav": "wav",
  "audio/wave": "wav",
  "audio/x-wav": "wav",
  "audio/aac": "aac",
  "audio/webm": "webm",
  "audio/flac": "flac",
  "audio/x-flac": "flac"
};

const IMAGE_MAX = 8 * 1024 * 1024;
const AUDIO_MAX = 10 * 1024 * 1024;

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
  const match = /^data:((?:image|audio)\/[a-z0-9.+-]+);base64,(.+)$/i.exec(data);
  if (!match) {
    return res.status(400).json({ ok: false, error: "Format file tidak valid." });
  }

  const mime = match[1].toLowerCase();
  const ext = EXTENSIONS[mime];
  if (!ext) {
    return res.status(400).json({ ok: false, error: "Tipe file tidak didukung." });
  }

  const isAudio = mime.indexOf("audio/") === 0;
  const buffer = Buffer.from(match[2], "base64");
  const maxSize = isAudio ? AUDIO_MAX : IMAGE_MAX;
  if (buffer.length > maxSize) {
    return res.status(400).json({
      ok: false,
      error: isAudio ? "Ukuran audio maksimal 10 MB." : "Ukuran gambar maksimal 8 MB."
    });
  }

  const rawName =
    String(body.filename || "file")
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9._-]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "file";

  const filename = Date.now() + "-" + rawName + "." + ext;

  try {
    const url = await store.writeBuffer("uploads/" + filename, buffer, mime);
    return res.status(200).json({ ok: true, url: url });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message || "Gagal mengunggah file." });
  }
};
