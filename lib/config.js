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

function applyInfoVenue(item, schedule) {
  if (!item || !schedule) return;
  if (schedule.venueName !== undefined) item.value = schedule.venueName;
  if (schedule.venueAddress !== undefined || schedule.venueCity !== undefined) {
    item.note = schedule.venueAddress || schedule.venueCity || "";
  }
  if (schedule.mapUrl !== undefined) item.href = schedule.mapUrl;
}

function syncScheduleInfo(merged) {
  const wedding = merged.wedding || {};
  const info = Array.isArray(merged.info) ? merged.info : null;
  if (!info) return;

  const akad = wedding.akad;
  if (akad) {
    if (info[0]) {
      if (akad.dateShort) info[0].value = akad.dateShort;
      if (akad.timeLabel) info[0].note = akad.timeLabel;
    }
    applyInfoVenue(info[1], akad);
  }

  const reception = wedding.reception;
  if (reception) {
    if (reception.isoDate) wedding.isoDate = reception.isoDate;
    if (reception.dateShort) wedding.dateShort = reception.dateShort;
    if (reception.dateDisplay) wedding.dateDisplay = reception.dateDisplay;
    if (reception.dateLong) wedding.dateLong = reception.dateLong;
    if (info[2]) {
      if (reception.dateShort) info[2].value = reception.dateShort;
      if (reception.timeLabel) info[2].note = reception.timeLabel;
    }
    applyInfoVenue(info[3], reception);
  }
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
  syncScheduleInfo(merged);
  return merged;
}

async function saveConfig(config) {
  await store.writeJson("wedding.json", config);
  return getEffectiveConfig();
}

module.exports = { getEffectiveConfig, saveConfig, deepMerge };
