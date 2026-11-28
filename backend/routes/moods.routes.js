'use strict';
const express = require('express');
const { db } = require('../../database');
const { id, now } = require('../services/database.service');
const { text, optionalText } = require('../middleware/validation');
const { requireAuth, requireCsrf } = require('../middleware/auth');
const router = express.Router();
const ALLOWED = ['Sleepy','Overthinking','Happy','Busy/Travelling','Missing Dakshu','Other'];
router.use(requireAuth);
router.get('/', (req, res) => {
  const items = db.prepare('SELECT id,mood,optional_note,created_at FROM mood_checkins WHERE user_id=? ORDER BY created_at DESC').all(req.auth.userId);
  res.json({ ok: true, data: { items } });
});
router.post('/', requireCsrf, (req, res) => {
  const mood = text(req.body?.mood, 'mood', { min: 1, max: 40 });
  if (!ALLOWED.includes(mood)) return res.status(400).json({ ok: false, error: { message: 'Choose one of the available moods.' } });
  const note = optionalText(req.body?.optional_note, 'note', 1000);
  const recordId = id();
  db.prepare('INSERT INTO mood_checkins (id,user_id,mood,optional_note) VALUES (?,?,?,?)').run(recordId, req.auth.userId, mood, note || null);
  res.status(201).json({ ok: true, data: { item: db.prepare('SELECT id,mood,optional_note,created_at FROM mood_checkins WHERE id=?').get(recordId) } });
});
router.patch('/:id', requireCsrf, (req, res) => {
  const current = db.prepare('SELECT * FROM mood_checkins WHERE id=? AND user_id=?').get(req.params.id, req.auth.userId);
  if (!current) return res.status(404).json({ ok: false, error: { message: 'Mood entry not found.' } });
  const mood = req.body?.mood === undefined ? current.mood : text(req.body.mood, 'mood', { min: 1, max: 40 });
  if (!ALLOWED.includes(mood)) return res.status(400).json({ ok: false, error: { message: 'Choose one of the available moods.' } });
  const note = req.body?.optional_note === undefined ? current.optional_note : (optionalText(req.body.optional_note, 'note', 1000) || null);
  db.prepare('UPDATE mood_checkins SET mood=?,optional_note=? WHERE id=? AND user_id=?').run(mood, note, current.id, req.auth.userId);
  res.json({ ok: true, data: { item: db.prepare('SELECT id,mood,optional_note,created_at FROM mood_checkins WHERE id=?').get(current.id) } });
});
router.delete('/:id', requireCsrf, (req, res) => {
  const result = db.prepare('DELETE FROM mood_checkins WHERE id=? AND user_id=?').run(req.params.id, req.auth.userId);
  if (!result.changes) return res.status(404).json({ ok: false, error: { message: 'Mood entry not found.' } });
  res.json({ ok: true, data: { deleted: true } });
});
module.exports = router;
