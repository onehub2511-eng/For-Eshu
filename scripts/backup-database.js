'use strict';
require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { db, databasePath } = require('../database');

(async () => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const baseDir = path.dirname(databasePath);
  const backupDir = path.join(baseDir, 'backups', timestamp);
  fs.mkdirSync(backupDir, { recursive: true });
  const targetDb = path.join(backupDir, 'eshu_space.db');
  await db.backup(targetDb);
  const uploads = path.resolve(process.env.UPLOADS_DIR || path.join(baseDir, 'uploads'));
  const targetUploads = path.join(backupDir, 'uploads');
  if (fs.existsSync(uploads)) await fs.promises.cp(uploads, targetUploads, { recursive: true, errorOnExist: false });
  db.close();
  console.log(`Database backup created: ${backupDir}`);
  console.log('Keep this backup private and copy it to a separate secure location.');
})().catch(error => { console.error(`Backup failed: ${error.message}`); try { db.close(); } catch {} process.exit(1); });
