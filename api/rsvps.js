"use strict";

const store = require("../lib/blob-store");

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Metode tidak diizinkan." });
  }
  const list = await store.readJson("rsvps.json", []);
  res.status(200).json(Array.isArray(list) ? list : []);
};
