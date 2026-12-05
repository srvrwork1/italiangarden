"use strict";

const { getEffectiveConfig } = require("../lib/config");

module.exports = async (req, res) => {
  let config;
  try {
    config = await getEffectiveConfig();
  } catch (error) {
    config = require("../lib/defaults");
  }

  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.status(200).end("window.WEDDING_CONFIG = " + JSON.stringify(config) + ";\n");
};
