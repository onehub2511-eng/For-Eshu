'use strict';
require('dotenv').config();
const express = require('express');
const path = require('node:path');
const fs = require('node:fs');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { db } = require('./database');

if (process.env.NODE_ENV === 'production') {
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    throw new Error('SESSION_SECRET must be at least 32 characters in production.');
  }
  if (!process.env.FRONTEND_ORIGIN) {
    throw new Error('FRONTEND_ORIGIN must be set to the exact HTTPS frontend origin in production.');
  }
  let frontendUrl;
  try { frontendUrl = new URL(process.env.FRONTEND_ORIGIN); }
  catch { throw new Error('FRONTEND_ORIGIN must be a valid origin, for example https://your-site.netlify.app.'); }
  if (frontendUrl.protocol !== 'https:' || frontendUrl.origin !== process.env.FRONTEND_ORIGIN) {
    throw new Error('FRONTEND_ORIGIN must be an exact HTTPS origin without a path or trailing slash.');
  }
}
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);
const origins = new Set([process.env.FRONTEND_ORIGIN, ...(process.env.ADDITIONAL_ORIGINS || '').split(',')]
  .map(value => (value || '').trim()).filter(Boolean));
if (process.env.NODE_ENV !== 'production') origins.add(`http://localhost:${process.env.PORT || 3000}`);
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", 'https://cdnjs.cloudflare.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'", ...(process.env.FRONTEND_ORIGIN ? [process.env.FRONTEND_ORIGIN] : [])],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"]
    }
  }
}));
app.use(cors({
  origin(origin, callback) {
    if (!origin || origins.has(origin)) return callback(null, true);
    return callback(Object.assign(new Error('Origin is not permitted by this API.'), { status: 403 }));
  },
  credentials: true,
  methods: ['GET','POST','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','X-CSRF-Token']
}));
app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ extended: false, limit: '32kb' }));
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false, message: { ok: false, error: { message: 'Too many sign-in attempts. Please try again later.' } } }));
app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 180, standardHeaders: 'draft-7', legacyHeaders: false }));

app.get('/api/health', (_req, res) => res.json({ ok: true, data: { status: 'healthy', time: new Date().toISOString() } }));
db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
app.use('/api/auth', require('./backend/routes/auth.routes'));
app.use('/api/notes', require('./backend/routes/notes.routes'));
app.use('/api/moods', require('./backend/routes/moods.routes'));
app.use('/api/bucket-list', require('./backend/routes/bucketlist.routes'));
app.use('/api/open-when', require('./backend/routes/envelopes.routes'));
app.use('/api/memories', require('./backend/routes/memories.routes'));
app.use('/api/music', require('./backend/routes/music.routes'));
app.use('/api/letter', require('./backend/routes/letter.routes'));
app.use('/api/account', require('./backend/routes/account.routes'));
app.use('/api/collection-photos', require('./backend/routes/collection-photos.routes'));

const frontendPath = path.join(__dirname, 'frontend');
app.use(express.static(frontendPath, { extensions: ['html'], maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0 }));
app.get('/', (_req, res) => res.redirect('/slides/01-welcome.html'));
app.use('/api', (_req, res) => res.status(404).json({ ok: false, error: { message: 'API endpoint not found.' } }));
app.use((err, _req, res, _next) => {
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ ok: false, error: { message: 'Image must be 10 MB or smaller.' } });
  if (err?.status === 403) return res.status(403).json({ ok: false, error: { message: 'This website origin is not permitted.' } });
  console.error(`[server] ${err?.stack || err}`);
  const status = Number.isInteger(err?.status) ? err.status : 500;
  res.status(status).json({ ok: false, error: { message: status >= 500 ? 'Something went wrong. Please try again.' : err.message } });
});

const port = Number(process.env.PORT || 3000);
const server = app.listen(port, () => console.log(`For Eshu server listening on http://localhost:${port}`));
function shutdown() {
  server.close(() => { db.close(); process.exit(0); });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
