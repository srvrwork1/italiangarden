"use strict";

const crypto = require("crypto");
const auth = require("../lib/auth");
const { readBody } = require("../lib/http");
const store = require("../lib/blob-store");

function baseUrl(req) {
  const proto = String((req.headers && req.headers["x-forwarded-proto"]) || "http")
    .split(",")[0]
    .trim();
  const host = (req.headers && req.headers.host) || "localhost";
  return proto + "://" + host;
}

function guestWithLink(req, guest) {
  const link =
    baseUrl(req) +
    "/?nama=" + encodeURIComponent(guest.name || "") +
    (guest.address ? "&alamat=" + encodeURIComponent(guest.address) : "") +
    "&kode=" + encodeURIComponent(guest.token || "");
  return Object.assign({}, guest, { link: link });
}

module.exports = async (req, res) => {
  const actor = await auth.requireUser(req, res);
  if (!actor) return;

  if (req.method === "GET") {
    const list = await store.readJson("guests.json", []);
    return res.status(200).json((Array.isArray(list) ? list : []).map(function (guest) {
      return guestWithLink(req, guest);
    }));
  }

  if (req.method === "POST") {
    let body;
    try {
      body = await readBody(req);
    } catch (error) {
      return res.status(400).json({ ok: false, error: error.message });
    }
    const name = String(body.name || "").trim();
    if (name.length < 2) {
      return res.status(400).json({ ok: false, error: "Nama tamu wajib diisi." });
    }
    const list = await store.readJson("guests.json", []);
    const guest = {
      id: crypto.randomUUID(),
      token: crypto.randomBytes(6).toString("hex"),
      name: name.slice(0, 120),
      address: String(body.address || "").slice(0, 200),
      createdAt: new Date().toISOString()
    };
    list.push(guest);
    await store.writeJson("guests.json", list);
    return res.status(201).json({ ok: true, guest: guestWithLink(req, guest) });
  }

  res.status(405).json({ ok: false, error: "Metode tidak diizinkan." });
};
