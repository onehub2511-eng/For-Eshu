'use strict';
const express = require('express');
const { db } = require('../../database');
const { id, now } = require('../services/database.service');
const { text, optionalText } = require('../middleware/validation');
const { requireAuth, requireCsrf } = require('../middleware/auth');
const router = express.Router();
router.use(requireAuth);
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT id,title,content,mood,created_at,updated_at FROM secret_notes WHERE user_id=? ORDER BY updated_at DESC').all(req.auth.userId);
  res.json({ ok: true, data: { items: rows } });
});
router.post('/', requireCsrf, (req, res) => {
  const title = text(req.body?.title, 'title', { min: 1, max: 100 });
  const content = text(req.body?.content, 'content', { min: 1, max: 12000 });
  const mood = optionalText(req.body?.mood, 'mood', 40);
  const recordId = id();
  db.prepare('INSERT INTO secret_notes (id,user_id,title,content,mood) VALUES (?,?,?,?,?)').run(recordId, req.auth.userId, title, content, mood || null);
  const item = db.prepare('SELECT id,title,content,mood,created_at,updated_at FROM secret_notes WHERE id=?').get(recordId);
  res.status(201).json({ ok: true, data: { item } });
});
router.patch('/:id', requireCsrf, (req, res) => {
  const current = db.prepare('SELECT * FROM secret_notes WHERE id=? AND user_id=?').get(req.params.id, req.auth.userId);
  if (!current) return res.status(404).json({ ok: false, error: { message: 'Note not found.' } });
  const title = req.body?.title === undefined ? current.title : text(req.body.title, 'title', { min: 1, max: 100 });
  const content = req.body?.content === undefined ? current.content : text(req.body.content, 'content', { min: 1, max: 12000 });
  const mood = req.body?.mood === undefined ? current.mood : (optionalText(req.body.mood, 'mood', 40) || null);
  db.prepare('UPDATE secret_notes SET title=?,content=?,mood=?,updated_at=? WHERE id=? AND user_id=?').run(title, content, mood, now(), current.id, req.auth.userId);
  res.json({ ok: true, data: { item: db.prepare('SELECT id,title,content,mood,created_at,updated_at FROM secret_notes WHERE id=?').get(current.id) } });
});
router.delete('/:id', requireCsrf, (req, res) => {
  const result = db.prepare('DELETE FROM secret_notes WHERE id=? AND user_id=?').run(req.params.id, req.auth.userId);
  if (!result.changes) return res.status(404).json({ ok: false, error: { message: 'Note not found.' } });
  res.json({ ok: true, data: { deleted: true } });
});
module.exports = router;
