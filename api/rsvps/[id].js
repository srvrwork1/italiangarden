"use strict";

const auth = require("../../lib/auth");
const { readBody } = require("../../lib/http");
const store = require("../../lib/blob-store");

module.exports = async (req, res) => {
  const actor = await auth.requireUser(req, res, "developer");
  if (!actor) return;

  const id = req.query && req.query.id;
  if (!id) {
    return res.status(400).json({ ok: false, error: "ID RSVP tidak ditemukan." });
  }

  const list = await store.readJson("rsvps.json", []);
  const index = list.findIndex(function (item) { return item.id === id; });
  if (index === -1) {
    return res.status(404).json({ ok: false, error: "RSVP tidak ditemukan." });
  }

  if (req.method === "DELETE") {
    list.splice(index, 1);
    await store.writeJson("rsvps.json", list);
    return res.status(200).json({ ok: true });
  }

  if (req.method === "PUT") {
    let body;
    try {
      body = await readBody(req);
    } catch (error) {
      return res.status(400).json({ ok: false, error: error.message });
    }
    const current = list[index];
    list[index] = {
      id: current.id,
      name: body.name !== undefined ? String(body.name).slice(0, 120) : current.name,
      attendance:
        body.attendance === "declined"
          ? "declined"
          : body.attendance === "accepted"
          ? "accepted"
          : current.attendance,
      guests: body.guests !== undefined ? Number(body.guests) || 0 : current.guests,
      message: body.message !== undefined ? String(body.message).slice(0, 1000) : current.message,
      submittedAt: body.submittedAt || current.submittedAt
    };
    await store.writeJson("rsvps.json", list);
    return res.status(200).json({ ok: true, rsvp: list[index] });
  }

  res.status(405).json({ ok: false, error: "Metode tidak diizinkan." });
};
