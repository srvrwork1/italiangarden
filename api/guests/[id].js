"use strict";

const auth = require("../../lib/auth");
const { readBody } = require("../../lib/http");
const store = require("../../lib/blob-store");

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

  const id = req.query && req.query.id;
  if (!id) {
    return res.status(400).json({ ok: false, error: "ID tamu tidak ditemukan." });
  }

  const list = await store.readJson("guests.json", []);
  const index = list.findIndex(function (item) { return item.id === id; });
  if (index === -1) {
    return res.status(404).json({ ok: false, error: "Tamu tidak ditemukan." });
  }

  if (req.method === "DELETE") {
    list.splice(index, 1);
    await store.writeJson("guests.json", list);
    return res.status(200).json({ ok: true });
  }

  if (req.method === "PUT") {
    let body;
    try {
      body = await readBody(req);
    } catch (error) {
      return res.status(400).json({ ok: false, error: error.message });
    }
    list[index] = Object.assign({}, list[index], {
      name: body.name !== undefined ? String(body.name).slice(0, 120) : list[index].name,
      address: body.address !== undefined ? String(body.address).slice(0, 200) : list[index].address
    });
    await store.writeJson("guests.json", list);
    return res.status(200).json({ ok: true, guest: guestWithLink(req, list[index]) });
  }

  res.status(405).json({ ok: false, error: "Metode tidak diizinkan." });
};
