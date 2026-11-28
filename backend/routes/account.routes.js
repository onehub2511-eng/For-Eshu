'use strict';
const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const { db } = require('../../database');
const { requireAuth, requireCsrf } = require('../middleware/auth');
const router = express.Router(); router.use(requireAuth);
router.delete('/data', requireCsrf, (req, res) => {
  const userId = req.auth.userId;
  const uploadsDir = path.resolve(process.env.UPLOADS_DIR || path.join(__dirname, '..', '..', 'data', 'uploads'));
  const photoRows = db.prepare('SELECT photo_path FROM memories WHERE user_id=? AND photo_path IS NOT NULL').all(userId);
  const collectionPhotoRows = db.prepare('SELECT photo_path FROM collection_photos WHERE user_id=?').all(userId);
  const clear = db.transaction(() => {
    db.prepare('DELETE FROM secret_notes WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM mood_checkins WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM bucket_list WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM open_when_logs WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM envelope_messages WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM memories WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM collection_photos WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM music_items WHERE user_id=?').run(userId);
    db.prepare('DELETE FROM private_letters WHERE user_id=?').run(userId);
  });
  clear();
  for (const row of photoRows) {
    const filename = path.basename(row.photo_path);
    const filePath = path.join(uploadsDir, filename);
    if (filePath.startsWith(`${uploadsDir}${path.sep}`) && fs.existsSync(filePath)) { try { fs.unlinkSync(filePath); } catch (error) { console.error('[account] Could not remove uploaded image:', error.message); } }
  }
  const collectionDir = path.join(uploadsDir, 'collection');
  for (const row of collectionPhotoRows) {
    const filename = path.basename(row.photo_path);
    const filePath = path.join(collectionDir, filename);
    if (filePath.startsWith(`${collectionDir}${path.sep}`) && fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); } catch (error) { console.error('[account] Could not remove collection image:', error.message); }
    }
  }
  res.json({ ok: true, data: { cleared: true } });
});
module.exports = router;
