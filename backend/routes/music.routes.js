'use strict';
const express = require('express');
const { db } = require('../../database');
const { id } = require('../services/database.service');
const { text, optionalText, url } = require('../middleware/validation');
const { requireAuth, requireCsrf } = require('../middleware/auth');
const router = express.Router(); router.use(requireAuth);
router.get('/', (req, res) => res.json({ ok: true, data: { items: db.prepare('SELECT id,title,artist,url,caption,created_at FROM music_items WHERE user_id=? ORDER BY created_at DESC').all(req.auth.userId) } }));
router.post('/', requireCsrf, (req, res) => {
  const title = text(req.body?.title, 'title', { min: 1, max: 140 });
  const artist = optionalText(req.body?.artist, 'artist', 140);
  const link = url(req.body?.url);
  const caption = optionalText(req.body?.caption, 'caption', 1000);
  const recordId = id();
  db.prepare('INSERT INTO music_items (id,user_id,title,artist,url,caption) VALUES (?,?,?,?,?,?)').run(recordId, req.auth.userId, title, artist, link, caption);
  res.status(201).json({ ok: true, data: { item: db.prepare('SELECT id,title,artist,url,caption,created_at FROM music_items WHERE id=?').get(recordId) } });
});
router.patch('/:id', requireCsrf, (req, res) => {
  const current = db.prepare('SELECT * FROM music_items WHERE id=? AND user_id=?').get(req.params.id, req.auth.userId);
  if (!current) return res.status(404).json({ ok: false, error: { message: 'Song not found.' } });
  const title = req.body?.title === undefined ? current.title : text(req.body.title, 'title', { min: 1, max: 140 });
  const artist = req.body?.artist === undefined ? current.artist : optionalText(req.body.artist, 'artist', 140);
  const link = req.body?.url === undefined ? current.url : url(req.body.url);
  const caption = req.body?.caption === undefined ? current.caption : optionalText(req.body.caption, 'caption', 1000);
  db.prepare('UPDATE music_items SET title=?,artist=?,url=?,caption=? WHERE id=? AND user_id=?').run(title, artist, link, caption, current.id, req.auth.userId);
  res.json({ ok: true, data: { item: db.prepare('SELECT id,title,artist,url,caption,created_at FROM music_items WHERE id=?').get(current.id) } });
});
router.delete('/:id', requireCsrf, (req, res) => {
  const result = db.prepare('DELETE FROM music_items WHERE id=? AND user_id=?').run(req.params.id, req.auth.userId);
  if (!result.changes) return res.status(404).json({ ok: false, error: { message: 'Song not found.' } });
  res.json({ ok: true, data: { deleted: true } });
});
module.exports = router;
