"use strict";
/* Shared helpers for Comeback Mode serverless functions.
   Tokens live only in an encrypted, httpOnly cookie. The encryption key is
   derived from the Hevy client secret, which never leaves the server. */
const crypto = require("node:crypto");

const APP_URL = (process.env.APP_URL || "https://comeback-mode-rho.vercel.app").replace(/\/$/, "");
const CLIENT_ID = process.env.HEVY_CLIENT_ID || "";
const CLIENT_SECRET = process.env.HEVY_CLIENT_SECRET || "";
const REDIRECT_URI = `${APP_URL}/oauth/callback`;
const SESSION_COOKIE = "cm_session";
const STATE_COOKIE = "cm_oauth_state";

function key() {
  return crypto.createHash("sha256").update(`comeback-mode:${CLIENT_SECRET}`).digest();
}
function encrypt(obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(obj), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, data]).toString("base64url");
}
function decrypt(value) {
  try {
    const buf = Buffer.from(value, "base64url");
    const iv = buf.subarray(0, 12), tag = buf.subarray(12, 28), data = buf.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    return JSON.parse(Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8"));
  } catch { return null; }
}
function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function cookieHeader(name, value, maxAgeSeconds) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}
function getSession(req) {
  const raw = parseCookies(req)[SESSION_COOKIE];
  return raw ? decrypt(raw) : null;
}
function setSession(res, session) {
  // 30 days; refresh token inside keeps it alive, each refresh rotates it.
  res.setHeader("Set-Cookie", cookieHeader(SESSION_COOKIE, encrypt(session), 60 * 60 * 24 * 30));
}
function clearSession(res) {
  res.setHeader("Set-Cookie", cookieHeader(SESSION_COOKIE, "", 0));
}

async function tokenRequest(params) {
  const r = await fetch("https://hevy.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ...params, client_id: CLIENT_ID, client_secret: CLIENT_SECRET }),
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Hevy token request failed (${r.status})`);
  return body;
}

/* Returns a valid access token, refreshing (and persisting the rotated
   refresh token into the cookie) when the current one is near expiry. */
async function accessToken(req, res) {
  const session = getSession(req);
  if (!session) return null;
  if (session.expires_at && Date.now() < session.expires_at - 60_000) {
    return { token: session.access_token, session };
  }
  const fresh = await tokenRequest({ grant_type: "refresh_token", refresh_token: session.refresh_token });
  const updated = {
    ...session,
    access_token: fresh.access_token,
    refresh_token: fresh.refresh_token,
    expires_at: Date.now() + (fresh.expires_in || 3600) * 1000,
  };
  setSession(res, updated);
  return { token: updated.access_token, session: updated };
}

async function hevyFetch(token, path, options = {}) {
  const r = await fetch(`https://api.hevyapp.com${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(`Hevy API ${path} failed (${r.status})`);
    err.status = r.status;
    err.detail = JSON.stringify(body).slice(0, 500);
    console.error(err.message, err.detail);
    throw err;
  }
  return body;
}

function configured() { return Boolean(CLIENT_ID && CLIENT_SECRET); }

module.exports = {
  APP_URL, CLIENT_ID, REDIRECT_URI, SESSION_COOKIE, STATE_COOKIE,
  encrypt, decrypt, parseCookies, cookieHeader, getSession, setSession,
  clearSession, tokenRequest, accessToken, hevyFetch, configured,
};
