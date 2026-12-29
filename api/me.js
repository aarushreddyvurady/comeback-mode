"use strict";
const { getSession, configured } = require("./_lib");

module.exports = (req, res) => {
  const session = getSession(req);
  res.status(200).json({
    configured: configured(),
    connected: Boolean(session),
    username: session ? session.username : null,
    profile_pic: session ? session.profile_pic : null,
  });
};
