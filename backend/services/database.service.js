'use strict';
const { db } = require('../../database');
const crypto = require('node:crypto');

function id() { return crypto.randomUUID(); }
function now() { return new Date().toISOString(); }
function owned(table, userId, recordId) {
  return db.prepare(`SELECT * FROM ${table} WHERE id = ? AND user_id = ?`).get(recordId, userId);
}
module.exports = { db, id, now, owned };
