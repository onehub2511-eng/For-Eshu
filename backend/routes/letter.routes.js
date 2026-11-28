'use strict';
const express = require('express');
const crypto = require('node:crypto');
const { db } = require('../../database');
const { requireAuth, requireCsrf } = require('../middleware/auth');
const router = express.Router();
router.use(requireAuth);
router.get('/', (req, res) => {
  const item = db.prepare('SELECT content,updated_at FROM private_letters WHERE user_id=?').get(req.auth.userId);
  res.json({ ok: true, data: { content: item?.content || '', updated_at: item?.updated_at || null } });
});
router.patch('/', requireCsrf, (req, res) => {
  if (typeof req.body?.content !== 'string') return res.status(400).json({ ok: false, error: { message: 'Letter content must be text.' } });
  if (req.body.content.length > 20000) return res.status(400).json({ ok: false, error: { message: 'The letter must be 20,000 characters or fewer.' } });
  const updated = new Date().toISOString();
  db.prepare(`INSERT INTO private_letters (id,user_id,content,updated_at) VALUES (?,?,?,?)
    ON CONFLICT(user_id) DO UPDATE SET content=excluded.content, updated_at=excluded.updated_at`)
    .run(crypto.randomUUID(), req.auth.userId, req.body.content, updated);
  res.json({ ok: true, data: { content: req.body.content, updated_at: updated } });
});
module.exports = router;
