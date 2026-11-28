'use strict';
const express = require('express');
const { db } = require('../../database');
const { id, now } = require('../services/database.service');
const { text, optionalText } = require('../middleware/validation');
const { requireAuth, requireCsrf } = require('../middleware/auth');
const router = express.Router(); router.use(requireAuth);
router.get('/', (req, res) => res.json({ ok: true, data: { items: db.prepare('SELECT id,title,description,completed,completed_at,created_at,updated_at FROM bucket_list WHERE user_id=? ORDER BY completed ASC, created_at ASC').all(req.auth.userId) } }));
router.post('/', requireCsrf, (req, res) => {
  const title = text(req.body?.title, 'title', { min: 1, max: 140 });
  const description = optionalText(req.body?.description, 'description', 1000);
  const recordId = id();
  db.prepare('INSERT INTO bucket_list (id,user_id,title,description) VALUES (?,?,?,?)').run(recordId, req.auth.userId, title, description);
  res.status(201).json({ ok: true, data: { item: db.prepare('SELECT * FROM bucket_list WHERE id=?').get(recordId) } });
});
router.patch('/:id', requireCsrf, (req, res) => {
  const current = db.prepare('SELECT * FROM bucket_list WHERE id=? AND user_id=?').get(req.params.id, req.auth.userId);
  if (!current) return res.status(404).json({ ok: false, error: { message: 'Bucket-list item not found.' } });
  const title = req.body?.title === undefined ? current.title : text(req.body.title, 'title', { min: 1, max: 140 });
  const description = req.body?.description === undefined ? current.description : optionalText(req.body.description, 'description', 1000);
  if (req.body?.completed !== undefined && typeof req.body.completed !== 'boolean') return res.status(400).json({ ok: false, error: { message: 'completed must be true or false.' } });
  const completed = req.body?.completed === undefined ? Boolean(current.completed) : req.body.completed;
  const completedAt = completed ? (current.completed_at || now()) : null;
  db.prepare('UPDATE bucket_list SET title=?,description=?,completed=?,completed_at=?,updated_at=? WHERE id=? AND user_id=?').run(title, description, Number(completed), completedAt, now(), current.id, req.auth.userId);
  res.json({ ok: true, data: { item: db.prepare('SELECT * FROM bucket_list WHERE id=?').get(current.id) } });
});
router.delete('/:id', requireCsrf, (req, res) => {
  const result = db.prepare('DELETE FROM bucket_list WHERE id=? AND user_id=?').run(req.params.id, req.auth.userId);
  if (!result.changes) return res.status(404).json({ ok: false, error: { message: 'Bucket-list item not found.' } });
  res.json({ ok: true, data: { deleted: true } });
});
module.exports = router;
