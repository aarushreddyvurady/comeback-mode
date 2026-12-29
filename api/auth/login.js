"use strict";
const crypto = require("node:crypto");
const { CLIENT_ID, REDIRECT_URI, STATE_COOKIE, cookieHeader, configured } = require("../_lib");

module.exports = (req, res) => {
  if (!configured()) {
    res.status(503).json({ error: "Hevy sign-in is not configured yet." });
    return;
  }
  const state = crypto.randomBytes(24).toString("base64url");
  res.setHeader("Set-Cookie", cookieHeader(STATE_COOKIE, state, 600));
  const url = "https://hevy.com/oauth/authorize?" + new URLSearchParams({
    client_id: CLIENT_ID, redirect_uri: REDIRECT_URI, state,
  });
  res.writeHead(302, { Location: url });
  res.end();
};
