'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const required = [
  'server.js', 'database.js', 'package.json', 'netlify.toml', 'render.yaml', '.env.example', '.gitignore', '.nvmrc', '.node-version', 'FIX-INSTALL-WINDOWS.cmd',
  'frontend/index.html', 'frontend/login.html',
  ...Array.from({ length: 13 }, (_, index) => {
    const names = ['welcome', 'home', 'yes-moment', 'letter', 'open-when', 'gallery', 'memories', 'private-vault', 'bucket-list', 'constellation', 'music', 'settings', 'previous-worlds'];
    return `frontend/slides/${String(index + 1).padStart(2, '0')}-${names[index]}.html`;
  }),
  'backend/middleware/auth.js', 'backend/middleware/validation.js',
  'backend/routes/auth.routes.js', 'backend/routes/notes.routes.js', 'backend/routes/moods.routes.js',
  'backend/routes/bucketlist.routes.js', 'backend/routes/envelopes.routes.js', 'backend/routes/memories.routes.js',
  'backend/routes/music.routes.js', 'backend/routes/letter.routes.js', 'backend/routes/account.routes.js',
  'backend/routes/collection-photos.routes.js', 'backend/services/database.service.js',
  'frontend/js/app.js', 'frontend/js/api.js', 'frontend/js/navigation.js',
  'frontend/js/modules/login.js', 'frontend/js/modules/chronometer.js',
  'frontend/css/base.css', 'frontend/css/components.css', 'frontend/css/screens.css',
  'frontend/css/responsive.css', 'frontend/css/polish.css', 'frontend/css/pages/gallery.css', 'frontend/css/pages/previous-worlds.css',
  'frontend/assets/icons/eshu-monogram.svg',
  'scripts/create-user.js', 'scripts/backup-database.js', 'data/supplied-photos/.gitkeep'
];

let failures = 0;
function fail(message) { failures += 1; console.error(`FAIL: ${message}`); }
function walkFiles(directory, predicate) {
  const found = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) found.push(...walkFiles(full, predicate));
    else if (predicate(full)) found.push(full);
  }
  return found;
}

// Pass 0: runtime and native dependency compatibility guard.
const packageMetadata = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
if (packageMetadata.dependencies?.['better-sqlite3'] !== '^12.10.1') {
  fail('better-sqlite3 must remain on the Node 26-prebuilt 12.10.1+ major-12 line.');
}
if (packageMetadata.dependencies?.multer !== '^2.5.0') {
  fail('Multer must remain on the patched 2.5.0+ major-2 line.');
}
if (packageMetadata.engines?.node !== '^22.0.0 || ^24.0.0 || ^26.0.0') {
  fail('Node engine range must target supported LTS lines 22, 24 and 26.');
}
if (fs.readFileSync(path.join(root, '.nvmrc'), 'utf8').trim() !== '26' || fs.readFileSync(path.join(root, '.node-version'), 'utf8').trim() !== '26') {
  fail('Node version files must select Node.js 26.');
}

// Pass 1: required structure and JavaScript parser checks.
const missing = required.filter(file => !fs.existsSync(path.join(root, file)));
if (missing.length) missing.forEach(file => fail(`Missing required file: ${file}`));

function walkJs(directory) { return walkFiles(directory, file => file.endsWith('.js')); }
const backendFiles = [
  path.join(root, 'server.js'), path.join(root, 'database.js'),
  ...walkJs(path.join(root, 'backend')),
  ...walkJs(path.join(root, 'scripts'))
];
for (const file of backendFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) fail(`JavaScript syntax: ${path.relative(root, file)}\n${result.stderr}`);
}
const frontendFiles = walkJs(path.join(root, 'frontend', 'js'));
for (const file of frontendFiles) {
  const source = fs.readFileSync(file, 'utf8');
  const result = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: source, encoding: 'utf8' });
  if (result.status !== 0) fail(`ES module syntax: ${path.relative(root, file)}\n${result.stderr}`);
}

// Pass 2: every HTML document, local reference, module import and stylesheet cascade.
const htmlFiles = walkFiles(path.join(root, 'frontend'), file => file.endsWith('.html'));
for (const file of htmlFiles) {
  const source = fs.readFileSync(file, 'utf8');
  const relative = path.relative(root, file);
  if (!/name=["']viewport["']/.test(source)) fail(`Missing viewport meta: ${relative}`);

  const stylesheets = [...source.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi)].map(match => match[1]);
  const localStylesheets = stylesheets.filter(href => href.startsWith('/css/'));
  if (localStylesheets.length && localStylesheets.at(-1) !== '/css/polish.css') {
    fail(`polish.css must be the last local stylesheet: ${relative} (last: ${localStylesheets.at(-1)})`);
  }
  if (localStylesheets.includes('/css/polish.css') && localStylesheets.indexOf('/css/polish.css') < localStylesheets.indexOf('/css/responsive.css')) {
    fail(`polish.css must load after responsive.css: ${relative}`);
  }

  const ids = [...source.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
  const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  if (duplicates.length) fail(`Duplicate HTML IDs in ${relative}: ${duplicates.join(', ')}`);

  for (const match of source.matchAll(/(?:href|src)=["']([^"']+)["']/g)) {
    const reference = match[1];
    if (/^(?:https?:|mailto:|tel:|data:|#|\/api\/)/i.test(reference)) continue;
    const target = reference.startsWith('/')
      ? path.join(root, 'frontend', reference.slice(1))
      : path.resolve(path.dirname(file), reference);
    if (!fs.existsSync(target)) fail(`Missing local HTML reference in ${relative}: ${reference}`);
  }

  for (const image of source.matchAll(/<img\b([^>]*)>/gi)) {
    if (!/\balt=["']/.test(image[1])) fail(`Image missing alt text in ${relative}: ${image[0].slice(0, 90)}`);
  }
}

const archivePath = path.join(root, 'frontend', 'slides', '13-previous-worlds.html');
if (fs.existsSync(archivePath)) {
  const archiveHtml = fs.readFileSync(archivePath, 'utf8');
  const expectedLinks = [
    'https://beyond-the-stars-five.vercel.app',
    'https://dhwani-lovely.netlify.app',
    'https://dhwani-a-little-world-bouquet.netlify.app',
    'https://gift-theta-blush.vercel.app'
  ];
  for (const url of expectedLinks) {
    const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const anchor = new RegExp(`<a\\b(?=[^>]*href=[\"']${escaped}[\"'])(?=[^>]*target=[\"']_blank[\"'])(?=[^>]*rel=[\"'][^\"']*noopener[^\"']*noreferrer[^\"']*[\"'])[^>]*>`, 'i');
    if (!anchor.test(archiveHtml)) fail(`Archive link must open safely in a new tab: ${url}`);
  }
  if ((archiveHtml.match(/class=\"previous-world-card /g) || []).length !== 4) fail('The earlier-gifts archive must contain exactly four site cards.');
}

for (const file of frontendFiles) {
  const source = fs.readFileSync(file, 'utf8');
  for (const match of source.matchAll(/(?:from\s*|import\s*\()\s*["'](\.[^"']+)["']/g)) {
    const target = path.resolve(path.dirname(file), match[1]);
    if (!fs.existsSync(target)) fail(`Missing module import in ${path.relative(root, file)}: ${match[1]}`);
  }
}

// Pass 3: input validation regression tests.
try {
  const { date: validateDate } = require('../backend/middleware/validation');
  for (const value of ['2024-02-29', '2026-11-28', '2000-01-01']) {
    if (validateDate(value) !== value) fail(`Valid calendar date rejected or changed: ${value}`);
  }
  for (const value of ['2026-02-29', '2026-02-31', '2026-13-01', 'not-a-date']) {
    let rejected = false;
    try { validateDate(value); } catch (error) { rejected = error.status === 400; }
    if (!rejected) fail(`Invalid calendar date accepted: ${value}`);
  }
} catch (error) { fail(`Date validation regression test failed: ${error.message}`); }

// Pass 4: CSS delimiters, private-photo manifest, file signatures, and access-control guards.
const cssFiles = walkFiles(path.join(root, 'frontend', 'css'), file => file.endsWith('.css'));
for (const file of cssFiles) {
  const source = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '');
  let depth = 0;
  for (const character of source) {
    if (character === '{') depth += 1;
    if (character === '}') depth -= 1;
    if (depth < 0) break;
  }
  if (depth !== 0) fail(`Unbalanced CSS braces in ${path.relative(root, file)}`);
}

const photoDirectory = path.join(root, 'data', 'supplied-photos');
const photoFiles = fs.existsSync(photoDirectory)
  ? fs.readdirSync(photoDirectory).filter(name => name.toLowerCase().endsWith('.webp'))
  : [];
if (photoFiles.length !== 11) fail(`Expected 11 optimized supplied photographs; found ${photoFiles.length}.`);
for (const filename of photoFiles) {
  const filePath = path.join(photoDirectory, filename);
  const bytes = fs.readFileSync(filePath);
  if (bytes.length < 32 || bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
    fail(`Invalid WebP asset: data/supplied-photos/${filename}`);
  }
}
const manifestSource = fs.readFileSync(path.join(root, 'backend', 'routes', 'collection-photos.routes.js'), 'utf8');
for (const filename of photoFiles) {
  if (!manifestSource.includes(filename)) fail(`Bundled photo is missing from the API manifest: ${filename}`);
}
if (!/router\.use\(requireAuth\)/.test(manifestSource)) fail('Bundled photo route must require authentication.');
if (!/app\.use\('\/api\/collection-photos'/.test(fs.readFileSync(path.join(root, 'server.js'), 'utf8'))) {
  fail('Collection photo API route is not mounted in server.js.');
}
const ignoreRules = fs.readFileSync(path.join(root, '.gitignore'), 'utf8').split(/\r?\n/).map(line => line.trim());
if (ignoreRules.some(rule => rule.includes('supplied-photos') || rule === '*.webp')) {
  fail('Bundled photos must be trackable in the intended private Git repository.');
}

// Pass 5: archive navigation and safe external-link behavior.
const navigationSource = fs.readFileSync(path.join(root, 'frontend', 'js', 'navigation.js'), 'utf8');
const homeSource = fs.readFileSync(path.join(root, 'frontend', 'slides', '02-home.html'), 'utf8');
if (!navigationSource.includes("['13-previous-worlds.html','Earlier gifts','13']")) {
  fail('Earlier gifts page is missing from desktop/mobile navigation.');
}
if (!homeSource.includes('href="13-previous-worlds.html"')) {
  fail('Home screen must link to the earlier-gifts archive.');
}
if (fs.existsSync(archivePath)) {
  const archiveHtml = fs.readFileSync(archivePath, 'utf8');
  const safeExternalAnchors = [...archiveHtml.matchAll(/<a\b([^>]*)>/gi)].filter((match) => {
    const attrs = match[1];
    return /target=["']_blank["']/i.test(attrs) && /rel=["'][^"']*noopener[^"']*noreferrer[^"']*["']/i.test(attrs);
  });
  if (safeExternalAnchors.length !== 4) fail(`Expected four safe external archive anchors; found ${safeExternalAnchors.length}.`);
}


const logoSource = fs.readFileSync(path.join(root, 'frontend', 'assets', 'icons', 'eshu-monogram.svg'), 'utf8');
if (!logoSource.includes('<svg') || !logoSource.includes('D&amp;E')) fail('The shared D&E SVG monogram is missing or incomplete.');
for (const file of ['frontend/slides/01-welcome.html','frontend/slides/04-letter.html','frontend/login.html','frontend/js/navigation.js','frontend/js/modules/envelopes.js']) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  if (!source.includes('/assets/icons/eshu-monogram.svg')) fail(`Shared monogram is not used in ${file}.`);
}
const galleryModule = fs.readFileSync(path.join(root, 'frontend', 'js', 'modules', 'gallery.js'), 'utf8');
if (!galleryModule.includes("(a.sortDate || '9999-12-31').localeCompare(b.sortDate || '9999-12-31')")) {
  fail('Gallery photos must be sorted by their recorded date before rendering.');
}
if (!galleryModule.includes('Moment ${item.id.slice(-2)}')) fail('Bundled gallery titles must use the clean Moment 01–11 numbering.');
const polishCss = fs.readFileSync(path.join(root, 'frontend', 'css', 'polish.css'), 'utf8');
if (!polishCss.includes('grid-template-columns: repeat(6,minmax(0,1fr))') || !polishCss.includes('object-fit: contain')) fail('Gallery must use balanced desktop columns and uncropped source images.');
if (!polishCss.includes('.gallery-item:nth-child(10) { grid-column: 2 / span 2; }') || !polishCss.includes('.gallery-item:nth-child(11) { grid-column: 4 / span 2; }')) fail('The final two desktop gallery cards must be centered as a pair.');
if (!polishCss.includes('.mobile-dock { display: none !important; }')) fail('Mobile gallery must not be obscured by the fixed slide dock.');
if (!polishCss.includes('.letter-tools { display: grid; grid-template-columns: minmax(0,1fr);')) fail('Letter controls must stack cleanly on narrow screens.');
if (!polishCss.includes('.letter-paper__meta { padding-right: 108px; }') || !polishCss.includes('.letter-tool-actions { display: flex; align-items: center; justify-content: flex-end; gap: 18px; }')) fail('Letter seal and actions must remain spaced from the heading and each other.');

if (failures) {
  console.error(`\nProject checks failed: ${failures} issue(s).`);
  process.exit(1);
}
console.log('PASS 0: Node.js LTS range and compatible SQLite/Multer dependency versions are configured.');
console.log(`PASS 1: ${backendFiles.length} backend scripts and ${frontendFiles.length} frontend modules passed Node.js syntax checks.`);
console.log(`PASS 2: ${htmlFiles.length} HTML pages passed viewport, unique-ID, local-reference, import and stylesheet-order checks.`);
console.log('PASS 3: valid calendar dates are accepted; impossible dates are rejected.');
console.log(`PASS 4: ${cssFiles.length} CSS files passed brace checks; ${photoFiles.length} WebP assets are valid, manifest-linked and auth-protected.`);
console.log('PASS 5: archive page, home tile and four safe external links are present.');
console.log('PASS 6: shared D&E mark is used across entry, navigation, login, letter and envelopes; gallery is date-ordered and aligned.');
console.log('PASS: bundled photos are not excluded by .gitignore and can be committed to the private repository.');
console.log('Note: run the integration checklist in docs/TESTING.md after npm install and account creation.');
