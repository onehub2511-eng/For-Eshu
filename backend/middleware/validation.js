'use strict';
const { URL } = require('node:url');

function text(value, field, { min = 0, max = 5000, required = true } = {}) {
  if (value === undefined || value === null) {
    if (!required) return '';
    throw Object.assign(new Error(`${field} is required.`), { status: 400 });
  }
  if (typeof value !== 'string') throw Object.assign(new Error(`${field} must be text.`), { status: 400 });
  const v = value.trim();
  if (required && v.length < min) throw Object.assign(new Error(`${field} is too short.`), { status: 400 });
  if (v.length > max) throw Object.assign(new Error(`${field} is too long (maximum ${max} characters).`), { status: 400 });
  return v;
}
function optionalText(value, field, max = 5000) { return text(value ?? '', field, { max, required: false }); }
function url(value, field = 'url') {
  const raw = text(value, field, { min: 1, max: 2048 });
  let parsed;
  try { parsed = new URL(raw); } catch { throw Object.assign(new Error(`${field} must be a valid URL.`), { status: 400 }); }
  if (!['https:', 'http:'].includes(parsed.protocol)) throw Object.assign(new Error(`${field} must use HTTPS or HTTP.`), { status: 400 });
  return parsed.toString();
}
function date(value, field = 'date') {
  if (value === undefined || value === null || value === '') return null;
  const raw = text(value, field, { min: 1, max: 40 });
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00Z`) : null;
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
    throw Object.assign(new Error(`${field} must be a real calendar date in YYYY-MM-DD format.`), { status: 400 });
  }
  return raw;
}
function enumValue(value, allowed, field) {
  if (!allowed.includes(value)) throw Object.assign(new Error(`${field} is not an allowed value.`), { status: 400 });
  return value;
}
module.exports = { text, optionalText, url, date, enumValue };
