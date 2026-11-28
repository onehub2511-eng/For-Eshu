'use strict';
const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');
const { db } = require('../../database');
const { id, now } = require('../services/database.service');
const { text, optionalText, date } = require('../middleware/validation');
const { requireAuth, requireCsrf } = require('../middleware/auth');
const router = express.Router(); router.use(requireAuth);
const uploadsDir = path.resolve(process.env.UPLOADS_DIR || path.join(__dirname, '..', '..', 'data', 'uploads'));
fs.mkdirSync(uploadsDir, { recursive: true });
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, _file, cb) => cb(null, `${crypto.randomUUID()}.upload`)
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024, files: 1 } });
function identifyImage(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buffer.length >= 6 && ['GIF87a','GIF89a'].includes(buffer.toString('ascii', 0, 6))) return 'gif';
  return null;
}
function safeItem(row) {
  if (!row) return row;
  const { photo_path, ...item } = row;
  return { ...item, has_photo: Boolean(photo_path) };
}
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM memories WHERE user_id=? ORDER BY COALESCE(memory_date, substr(created_at,1,10)) DESC, created_at DESC').all(req.auth.userId);
  res.json({ ok: true, data: { items: rows.map(safeItem) } });
});
router.post('/', requireCsrf, (req, res) => {
  const title = text(req.body?.title, 'title', { min: 1, max: 140 });
  const description = optionalText(req.body?.description, 'description', 3000);
  const memoryDate = date(req.body?.memory_date, 'memory_date');
  const category = optionalText(req.body?.category, 'category', 60) || 'A moment';
  const recordId = id();
  db.prepare('INSERT INTO memories (id,user_id,title,description,memory_date,category) VALUES (?,?,?,?,?,?)').run(recordId, req.auth.userId, title, description, memoryDate, category);
  res.status(201).json({ ok: true, data: { item: safeItem(db.prepare('SELECT * FROM memories WHERE id=?').get(recordId)) } });
});
router.patch('/:id', requireCsrf, (req, res) => {
  const current = db.prepare('SELECT * FROM memories WHERE id=? AND user_id=?').get(req.params.id, req.auth.userId);
  if (!current) return res.status(404).json({ ok: false, error: { message: 'Memory not found.' } });
  const title = req.body?.title === undefined ? current.title : text(req.body.title, 'title', { min: 1, max: 140 });
  const description = req.body?.description === undefined ? current.description : optionalText(req.body.description, 'description', 3000);
  const memoryDate = req.body?.memory_date === undefined ? current.memory_date : date(req.body.memory_date, 'memory_date');
  const category = req.body?.category === undefined ? current.category : (optionalText(req.body.category, 'category', 60) || 'A moment');
  db.prepare('UPDATE memories SET title=?,description=?,memory_date=?,category=?,updated_at=? WHERE id=? AND user_id=?').run(title, description, memoryDate, category, now(), current.id, req.auth.userId);
  res.json({ ok: true, data: { item: safeItem(db.prepare('SELECT * FROM memories WHERE id=?').get(current.id)) } });
});
router.post('/:id/photo', requireCsrf, upload.single('photo'), (req, res) => {
  const current = db.prepare('SELECT * FROM memories WHERE id=? AND user_id=?').get(req.params.id, req.auth.userId);
  if (!current) { if (req.file) fs.unlinkSync(req.file.path); return res.status(404).json({ ok: false, error: { message: 'Memory not found.' } }); }
  if (!req.file) return res.status(400).json({ ok: false, error: { message: 'Choose an image to upload.' } });
  const buffer = fs.readFileSync(req.file.path);
  const extension = identifyImage(buffer);
  if (!extension) { fs.unlinkSync(req.file.path); return res.status(415).json({ ok: false, error: { message: 'Use a valid JPG, PNG, WebP or GIF image.' } }); }
  const finalName = `${path.basename(req.file.filename, '.upload')}.${extension}`;
  const finalPath = path.join(uploadsDir, finalName);
  fs.renameSync(req.file.path, finalPath);
  if (current.photo_path) {
    const previous = path.join(uploadsDir, path.basename(current.photo_path));
    if (previous.startsWith(`${uploadsDir}${path.sep}`) && fs.existsSync(previous)) fs.unlinkSync(previous);
  }
  db.prepare('UPDATE memories SET photo_path=?,updated_at=? WHERE id=? AND user_id=?').run(finalName, now(), current.id, req.auth.userId);
  res.json({ ok: true, data: { item: safeItem(db.prepare('SELECT * FROM memories WHERE id=?').get(current.id)) } });
});
router.get('/:id/photo', (req, res) => {
  const current = db.prepare('SELECT photo_path FROM memories WHERE id=? AND user_id=?').get(req.params.id, req.auth.userId);
  if (!current || !current.photo_path) return res.status(404).json({ ok: false, error: { message: 'Photo not found.' } });
  const filePath = path.join(uploadsDir, path.basename(current.photo_path));
  if (!filePath.startsWith(`${uploadsDir}${path.sep}`) || !fs.existsSync(filePath)) return res.status(404).json({ ok: false, error: { message: 'Photo file is missing.' } });
  res.setHeader('Cache-Control', 'private, no-store');
  res.sendFile(filePath);
});
router.delete('/:id/photo', requireCsrf, (req, res) => {
  const current = db.prepare('SELECT photo_path FROM memories WHERE id=? AND user_id=?').get(req.params.id, req.auth.userId);
  if (!current) return res.status(404).json({ ok: false, error: { message: 'Memory not found.' } });
  if (current.photo_path) {
    const filePath = path.join(uploadsDir, path.basename(current.photo_path));
    if (filePath.startsWith(`${uploadsDir}${path.sep}`) && fs.existsSync(filePath)) fs.unlinkSync(filePath);
    db.prepare('UPDATE memories SET photo_path=NULL,updated_at=? WHERE id=? AND user_id=?').run(now(), req.params.id, req.auth.userId);
  }
  res.json({ ok: true, data: { photoRemoved: true } });
});
router.delete('/:id', requireCsrf, (req, res) => {
  const current = db.prepare('SELECT photo_path FROM memories WHERE id=? AND user_id=?').get(req.params.id, req.auth.userId);
  if (!current) return res.status(404).json({ ok: false, error: { message: 'Memory not found.' } });
  const remove = db.transaction(() => db.prepare('DELETE FROM memories WHERE id=? AND user_id=?').run(req.params.id, req.auth.userId));
  remove();
  if (current.photo_path) {
    const filePath = path.join(uploadsDir, path.basename(current.photo_path));
    if (filePath.startsWith(`${uploadsDir}${path.sep}`) && fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
  res.json({ ok: true, data: { deleted: true } });
});
module.exports = router;
