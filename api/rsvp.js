"use strict";

const crypto = require("crypto");
const { readBody } = require("../lib/http");
const store = require("../lib/blob-store");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Metode tidak diizinkan." });
  }

  let body;
  try {
    body = await readBody(req);
  } catch (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }

  const name = String(body.name || "").trim();
  if (name.length < 2) {
    return res.status(400).json({ ok: false, error: "Nama wajib diisi." });
  }

  const record = {
    id: crypto.randomUUID(),
    name: name.slice(0, 120),
    attendance: body.attendance === "declined" ? "declined" : "accepted",
    guests: Number(body.guests) || 0,
    message: String(body.message || "").slice(0, 1000),
    submittedAt: new Date().toISOString()
  };

  const list = await store.readJson("rsvps.json", []);
  list.push(record);
  await store.writeJson("rsvps.json", list);
  res.status(201).json({ ok: true, rsvp: record });
};
