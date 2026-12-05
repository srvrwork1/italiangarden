"use strict";

const defaults = require("./defaults");
const store = require("./blob-store");

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function deepMerge(base, override) {
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return override === undefined ? base : override;
  }
  const result = Object.assign({}, base);
  Object.keys(override).forEach(function (key) {
    result[key] =
      isPlainObject(base[key]) && isPlainObject(override[key])
        ? deepMerge(base[key], override[key])
        : override[key];
  });
  return result;
}

async function getEffectiveConfig() {
  let stored = {};
  try {
    stored = (await store.readJson("wedding.json", {})) || {};
  } catch (error) {
    stored = {};
  }

  const merged = deepMerge(JSON.parse(JSON.stringify(defaults)), stored);
  merged.rsvp = merged.rsvp || {};
  merged.rsvp.endpoint = "/api/rsvp";
  merged.rsvp.method = merged.rsvp.method || "POST";
  merged.rsvp.api = "/api/rsvps";
  return merged;
}

async function saveConfig(config) {
  await store.writeJson("wedding.json", config);
  return getEffectiveConfig();
}

module.exports = { getEffectiveConfig, saveConfig, deepMerge };
