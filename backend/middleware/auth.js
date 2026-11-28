'use strict';
const crypto = require('node:crypto');
const { db } = require('../../database');
const COOKIE = 'eshu_session';
const SESSION_DAYS = 14;

function sha256(value) { return crypto.createHmac('sha256', process.env.SESSION_SECRET || 'local-development-only-secret-change-before-deploy').update(value).digest('hex'); }
function readCookie(req, key) {
  const parts = (req.headers.cookie || '').split(';');
  for (const part of parts) {
    const cookie = part.trim();
    if (!cookie) continue;
    const separator = cookie.indexOf('=');
    if (separator < 0 || cookie.slice(0, separator).trim() !== key) continue;
    try { return decodeURIComponent(cookie.slice(separator + 1)); }
    catch { return null; }
  }
  return null;
}
function cookieOptions() {
  const production = process.env.NODE_ENV === 'production';
  return `Path=/; HttpOnly; SameSite=${production ? 'None' : 'Lax'}; Max-Age=${SESSION_DAYS * 86400}${production ? '; Secure' : ''}`;
}
function clearCookie(res) {
  const production = process.env.NODE_ENV === 'production';
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=${production ? 'None' : 'Lax'}; Max-Age=0${production ? '; Secure' : ''}`);
}
function createSession(res, userId) {
  const token = crypto.randomBytes(36).toString('base64url');
  const csrfToken = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  db.prepare('INSERT INTO sessions (id, user_id, csrf_token, expires_at) VALUES (?, ?, ?, ?)')
    .run(sha256(token), userId, csrfToken, expiresAt);
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(token)}; ${cookieOptions()}`);
  return csrfToken;
}
function requireAuth(req, res, next) {
  try {
    const token = readCookie(req, COOKIE);
    if (!token) return res.status(401).json({ ok: false, error: { message: 'Please sign in to continue.' } });
    const session = db.prepare(`SELECT s.id AS session_id, s.user_id, s.csrf_token, s.expires_at, u.username
      FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > ?`).get(sha256(token), new Date().toISOString());
    if (!session) {
      clearCookie(res);
      return res.status(401).json({ ok: false, error: { message: 'Your session has expired. Please sign in again.' } });
    }
    req.auth = { userId: session.user_id, username: session.username, sessionId: session.session_id, csrfToken: session.csrf_token };
    next();
  } catch (error) { next(error); }
}
function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const left = Buffer.from(a); const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}
function requireCsrf(req, res, next) {
  if (!constantTimeEqual(req.get('x-csrf-token'), req.auth?.csrfToken)) {
    return res.status(403).json({ ok: false, error: { message: 'Security token missing or invalid. Refresh and try again.' } });
  }
  next();
}
module.exports = { COOKIE, db, readCookie, createSession, requireAuth, requireCsrf, clearCookie, sha256 };
