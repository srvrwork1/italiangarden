"use strict";

const auth = require("../lib/auth");

module.exports = async (req, res) => {
  const user = await auth.getSessionUser(req);
  res.status(200).json({ ok: true, user: user ? auth.publicUser(user) : null });
};
