"use strict";

const crypto = require("crypto");
const { put, head } = require("@vercel/blob");

function seed() {
  // Harus stabil lintas deployment. JANGAN pakai VERCEL_OIDC_TOKEN karena berputar.
  return (
    process.env.SESSION_SECRET ||
    process.env.BLOB_READ_WRITE_TOKEN ||
    "italiangarden-fixed-data-seed-v1"
  );
}

function dataPrefix() {
  return "d" + crypto.createHash("sha256").update(String(seed())).digest("hex").slice(0, 24);
}

function dataPath(name) {
  return dataPrefix() + "/" + name;
}

async function readJson(name, fallback) {
  const pathname = dataPath(name);
  try {
    const meta = await head(pathname);
    const separator = meta.url.indexOf("?") === -1 ? "?" : "&";
    const response = await fetch(meta.url + separator + "t=" + Date.now(), { cache: "no-store" });
    if (!response.ok) return fallback;
    const text = await response.text();
    return text ? JSON.parse(text) : fallback;
  } catch (error) {
    return fallback;
  }
}

async function writeJson(name, data) {
  const pathname = dataPath(name);
  await put(pathname, JSON.stringify(data, null, 2), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60
  });
}

async function writeBuffer(pathname, buffer, contentType) {
  const blob = await put(pathname, buffer, {
    access: "public",
    addRandomSuffix: true,
    contentType: contentType
  });
  return blob.url;
}

module.exports = { readJson, writeJson, writeBuffer, dataPrefix, dataPath };
