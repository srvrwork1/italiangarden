"use strict";

const auth = require("../lib/auth");
const { readBody } = require("../lib/http");
const { getEffectiveConfig, saveConfig } = require("../lib/config");

module.exports = async (req, res) => {
  const actor = await auth.requireUser(req, res, "developer");
  if (!actor) return;

  if (req.method === "GET") {
    const config = await getEffectiveConfig();
    return res.status(200).json({ ok: true, config: config });
  }

  if (req.method === "PUT" || req.method === "POST") {
    const hasBlobAuth = Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
    if (!hasBlobAuth) {
      return res.status(500).json({
        ok: false,
        error: "Penyimpanan Blob belum terhubung ke project ini. Hubungkan Blob store di Vercel (Storage > Blob) lalu redeploy."
      });
    }
    let body;
    try {
      body = await readBody(req);
    } catch (error) {
      return res.status(400).json({ ok: false, error: error.message });
    }
    const config = body && body.config ? body.config : body;
    if (!config || typeof config !== "object" || Array.isArray(config)) {
      return res.status(400).json({ ok: false, error: "Data konfigurasi tidak valid." });
    }
    try {
      const saved = await saveConfig(config);
      return res.status(200).json({ ok: true, config: saved });
    } catch (error) {
      return res.status(500).json({ ok: false, error: error.message || "Gagal menyimpan konfigurasi." });
    }
  }

  res.status(405).json({ ok: false, error: "Metode tidak diizinkan." });
};
