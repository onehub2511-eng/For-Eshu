'use strict';
const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../../database');
const { requireAuth, requireCsrf, createSession, clearCookie } = require('../middleware/auth');
const router = express.Router();

router.get('/csrf', requireAuth, (req, res) => res.json({ ok: true, data: { csrfToken: req.auth.csrfToken } }));
router.post('/login', (req, res) => {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (username.length < 3 || username.length > 32 || password.length < 1 || password.length > 200) {
    return res.status(400).json({ ok: false, error: { message: 'Enter your username and password.' } });
  }
  const user = db.prepare('SELECT id, username, password_hash FROM users WHERE username = ? COLLATE NOCASE').get(username);
  const valid = user ? bcrypt.compareSync(password, user.password_hash) : bcrypt.compareSync(password, '$2a$12$C6UzMDM.H6dfI/f/IKcEe.1p7fYFOn1i3S/x3NfZ4e0W2Q3W8q8mK');
  if (!user || !valid) return res.status(401).json({ ok: false, error: { message: 'That username or password did not match.' } });
  const csrfToken = createSession(res, user.id);
  res.json({ ok: true, data: { user: { id: user.id, username: user.username }, csrfToken } });
});
router.get('/me', requireAuth, (req, res) => res.json({ ok: true, data: { user: { id: req.auth.userId, username: req.auth.username } } }));
router.post('/logout', requireAuth, requireCsrf, (req, res) => {
  db.prepare('DELETE FROM sessions WHERE id = ?').run(req.auth.sessionId);
  clearCookie(res);
  res.json({ ok: true, data: { signedOut: true } });
});
module.exports = router;
