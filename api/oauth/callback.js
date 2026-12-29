"use strict";
const { APP_URL, STATE_COOKIE, parseCookies, cookieHeader, tokenRequest, setSession } = require("../_lib");

module.exports = async (req, res) => {
  const url = new URL(req.url, APP_URL);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");
  const expected = parseCookies(req)[STATE_COOKIE];
  // Clear the one-time state cookie either way.
  const clearState = cookieHeader(STATE_COOKIE, "", 0);

  if (error || !code || !state || !expected || state !== expected) {
    res.setHeader("Set-Cookie", clearState);
    res.writeHead(302, { Location: `${APP_URL}/?connect=failed` });
    res.end();
    return;
  }
  try {
    const tokens = await tokenRequest({ grant_type: "authorization_code", code });
    const session = {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expires_at: Date.now() + (tokens.expires_in || 3600) * 1000,
      user_id: tokens.user_id,
      username: tokens.username,
      profile_pic: tokens.profile_pic || null,
    };
    // setSession sets its own Set-Cookie; combine with state clearing.
    const headers = {};
    const fakeRes = { setHeader: (k, v) => { headers[k] = v; } };
    setSession(fakeRes, session);
    res.setHeader("Set-Cookie", [headers["Set-Cookie"], clearState]);
    res.writeHead(302, { Location: `${APP_URL}/?connected=1#simulator` });
    res.end();
  } catch {
    res.setHeader("Set-Cookie", clearState);
    res.writeHead(302, { Location: `${APP_URL}/?connect=failed` });
    res.end();
  }
};
