'use strict';

const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');
const { db } = require('../../database');
const { now } = require('../services/database.service');
const { requireAuth, requireCsrf } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const bundledDirectory = path.resolve(__dirname, '..', '..', 'data', 'supplied-photos');
const uploadsDirectory = path.resolve(process.env.UPLOADS_DIR || path.join(__dirname, '..', '..', 'data', 'uploads'));
const collectionDirectory = path.join(uploadsDirectory, 'collection');
fs.mkdirSync(collectionDirectory, { recursive: true });

const bundleManifest = [
  ['01', 'IMG_20261114_195321_150.webp', '2026-11-14'],
  ['02', 'IMG_20261114_195324_550.webp', '2026-11-14'],
  ['03', 'IMG_20261116_221112_863.webp', '2026-11-16'],
  ['04', 'pic_20261117192745_0.webp', '2026-11-17'],
  ['05', 'pic_20261118202349_0.webp', '2026-11-18'],
  ['06', 'pic_20261121185056_0.webp', '2026-11-21'],
  ['07', 'pic_20261122100002_0.webp', '2026-11-22'],
  ['08', 'pic_20261122100025_0.webp', '2026-11-22'],
  ['09', 'pic_20261127212924_0.webp', '2026-11-27'],
  ['10', 'pic_20261128093851_0.webp', '2026-11-28'],
  ['11', 'pic_20261128095421_0.webp', '2026-11-28']
];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 }
});

function identifyImage(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buffer.length >= 6 && ['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6))) return 'gif';
  return null;
}

function imageDateFromName(filename) {
  const match = String(filename || '').match(/(?:^|\D)(20\d{2})(\d{2})(\d{2})(?:\D|$)/);
  if (!match) return null;
  const [, year, month, day] = match;
  const dateValue = `${year}-${month}-${day}`;
  const parsed = new Date(`${dateValue}T12:00:00Z`);
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dateValue ? null : dateValue;
}

function setImageType(res, filePath) {
  const extension = path.extname(filePath).toLowerCase();
  const type = ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' })[extension];
  if (type) res.setHeader('Content-Type', type);
}

function sendPrivatePhoto(res, filePath) {
  setImageType(res, filePath);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.sendFile(filePath);
}

function bundledPhotoPath(bundleId) {
  const match = /^bundle-(0[1-9]|1[01])$/.exec(String(bundleId || ''));
  if (!match) return null;
  const entry = bundleManifest.find(([id]) => id === match[1]);
  if (!entry) return null;
  const filePath = path.join(bundledDirectory, entry[1]);
  return filePath.startsWith(`${bundledDirectory}${path.sep}`) && fs.existsSync(filePath) ? filePath : null;
}

router.get('/', (req, res) => {
  const bundledPhotos = bundleManifest
    .filter(([id]) => Boolean(bundledPhotoPath(`bundle-${id}`)))
    .map(([id, , photo_date]) => ({ id: `bundle-${id}`, title: `Photograph ${id}`, photo_date, bundled: true }));
  const uploadedPhotos = db.prepare(`SELECT id, title, photo_date, created_at
    FROM collection_photos WHERE user_id=? ORDER BY COALESCE(photo_date, substr(created_at,1,10)), created_at, id`)
    .all(req.auth.userId)
    .map(item => ({ ...item, bundled: false }));
  res.json({ ok: true, data: { bundledPhotos, items: uploadedPhotos } });
});

router.get('/featured', (req, res) => {
  const uploaded = db.prepare('SELECT photo_path FROM collection_photos WHERE user_id=? ORDER BY created_at, id LIMIT 1').get(req.auth.userId);
  if (uploaded?.photo_path) {
    const filePath = path.join(collectionDirectory, path.basename(uploaded.photo_path));
    if (filePath.startsWith(`${collectionDirectory}${path.sep}`) && fs.existsSync(filePath)) {
      return sendPrivatePhoto(res, filePath);
    }
  }
  const fallback = bundledPhotoPath('bundle-03') || bundleManifest.map(([id]) => bundledPhotoPath(`bundle-${id}`)).find(Boolean);
  if (!fallback) return res.status(404).json({ ok: false, error: { message: 'No featured photograph has been added yet.' } });
  return sendPrivatePhoto(res, fallback);
});

router.post('/', requireCsrf, upload.single('photo'), (req, res) => {
  if (!req.file) return res.status(400).json({ ok: false, error: { message: 'Choose one photograph to upload.' } });
  const extension = identifyImage(req.file.buffer);
  if (!extension) return res.status(415).json({ ok: false, error: { message: 'Use a valid JPG, PNG, WebP or GIF image.' } });

  const existingCount = db.prepare('SELECT COUNT(*) AS count FROM collection_photos WHERE user_id=?').get(req.auth.userId).count;
  if (existingCount >= 60) return res.status(413).json({ ok: false, error: { message: 'This collection can hold up to 60 uploaded photographs.' } });

  const id = crypto.randomUUID();
  const filename = `${id}.${extension}`;
  const filePath = path.join(collectionDirectory, filename);
  fs.writeFileSync(filePath, req.file.buffer, { flag: 'wx' });

  const originalName = path.basename(req.file.originalname || 'photograph').slice(0, 180);
  const title = `Photograph ${String(existingCount + 1).padStart(2, '0')}`;
  const photoDate = imageDateFromName(originalName);
  try {
    db.prepare(`INSERT INTO collection_photos (id,user_id,title,original_name,photo_path,photo_date,created_at)
      VALUES (?,?,?,?,?,?,?)`).run(id, req.auth.userId, title, originalName, filename, photoDate, now());
  } catch (error) {
    fs.unlinkSync(filePath);
    throw error;
  }

  res.status(201).json({ ok: true, data: { item: { id, title, photo_date: photoDate, created_at: now() } } });
});

router.get('/:photoId', (req, res) => {
  const bundlePath = bundledPhotoPath(req.params.photoId);
  if (bundlePath) {
    return sendPrivatePhoto(res, bundlePath);
  }

  const item = db.prepare('SELECT photo_path FROM collection_photos WHERE id=? AND user_id=?').get(req.params.photoId, req.auth.userId);
  if (!item?.photo_path) return res.status(404).json({ ok: false, error: { message: 'Photograph not found.' } });
  const filePath = path.join(collectionDirectory, path.basename(item.photo_path));
  if (!filePath.startsWith(`${collectionDirectory}${path.sep}`) || !fs.existsSync(filePath)) {
    return res.status(404).json({ ok: false, error: { message: 'Photograph file is missing.' } });
  }
  return sendPrivatePhoto(res, filePath);
});

router.delete('/:photoId', requireCsrf, (req, res) => {
  const item = db.prepare('SELECT photo_path FROM collection_photos WHERE id=? AND user_id=?').get(req.params.photoId, req.auth.userId);
  if (!item) return res.status(404).json({ ok: false, error: { message: 'Photograph not found.' } });
  db.prepare('DELETE FROM collection_photos WHERE id=? AND user_id=?').run(req.params.photoId, req.auth.userId);
  if (item.photo_path) {
    const filePath = path.join(collectionDirectory, path.basename(item.photo_path));
    if (filePath.startsWith(`${collectionDirectory}${path.sep}`) && fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
  res.json({ ok: true, data: { deleted: true } });
});

module.exports = router;
