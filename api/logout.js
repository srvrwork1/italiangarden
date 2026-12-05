"use strict";

const auth = require("../lib/auth");

module.exports = async (req, res) => {
  auth.clearSessionCookie(res);
  res.status(200).json({ ok: true });
};
