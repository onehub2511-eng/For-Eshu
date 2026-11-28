'use strict';
const express = require('express');
const crypto = require('node:crypto');
const { db } = require('../../database');
const { id } = require('../services/database.service');
const { requireAuth, requireCsrf } = require('../middleware/auth');
const router = express.Router(); router.use(requireAuth);
const ALLOWED = ['sleep','future','bored','miss'];

router.get('/', (req, res) => {
  const saved = db.prepare('SELECT envelope_id,content,updated_at FROM envelope_messages WHERE user_id=?').all(req.auth.userId);
  const byId = new Map(saved.map(item => [item.envelope_id, item]));
  res.json({ ok: true, data: { items: ALLOWED.map(envelope_id => ({
    envelope_id,
    content: byId.get(envelope_id)?.content || '',
    updated_at: byId.get(envelope_id)?.updated_at || null
  })) } });
});

router.patch('/:id', requireCsrf, (req, res) => {
  if (!ALLOWED.includes(req.params.id)) return res.status(404).json({ ok: false, error: { message: 'Envelope not found.' } });
  if (typeof req.body?.content !== 'string') return res.status(400).json({ ok: false, error: { message: 'Envelope note must be text.' } });
  if (req.body.content.length > 6000) return res.status(400).json({ ok: false, error: { message: 'Envelope notes must be 6,000 characters or fewer.' } });
  const content = req.body.content;
  if (!content.trim()) {
    db.prepare('DELETE FROM envelope_messages WHERE user_id=? AND envelope_id=?').run(req.auth.userId, req.params.id);
    return res.json({ ok: true, data: { envelope_id: req.params.id, content: '', cleared: true } });
  }
  const updatedAt = new Date().toISOString();
  db.prepare(`INSERT INTO envelope_messages (id,user_id,envelope_id,content,updated_at) VALUES (?,?,?,?,?)
    ON CONFLICT(user_id,envelope_id) DO UPDATE SET content=excluded.content, updated_at=excluded.updated_at`)
    .run(crypto.randomUUID(), req.auth.userId, req.params.id, content, updatedAt);
  res.json({ ok: true, data: { envelope_id: req.params.id, content, updated_at: updatedAt } });
});

router.post('/:id', requireCsrf, (req, res) => {
  if (!ALLOWED.includes(req.params.id)) return res.status(404).json({ ok: false, error: { message: 'Envelope not found.' } });
  const recordId = id();
  db.prepare('INSERT INTO open_when_logs (id,envelope_id,user_id) VALUES (?,?,?)').run(recordId, req.params.id, req.auth.userId);
  const item = db.prepare('SELECT id,envelope_id,opened_at FROM open_when_logs WHERE id=?').get(recordId);
  res.status(201).json({ ok: true, data: { item } });
});
router.get('/logs', (req, res) => res.json({ ok: true, data: { items: db.prepare('SELECT id,envelope_id,opened_at FROM open_when_logs WHERE user_id=? ORDER BY opened_at DESC').all(req.auth.userId) } }));
module.exports = router;
