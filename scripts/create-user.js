'use strict';
require('dotenv').config();
const readline = require('node:readline');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { db } = require('../database');

function askHidden(prompt) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY || typeof input.setRawMode !== 'function') {
      const rl = readline.createInterface({ input, output: process.stdout });
      rl.question(`${prompt} `, value => { rl.close(); resolve(value); });
      return;
    }
    process.stdout.write(prompt);
    let value = '';
    const onData = chunk => {
      const key = chunk.toString();
      if (key === '\u0003') { cleanup(); reject(new Error('Cancelled.')); return; }
      if (key === '\r' || key === '\n') { cleanup(); process.stdout.write('\n'); resolve(value); return; }
      if (key === '\u007f' || key === '\b') { value = value.slice(0, -1); return; }
      if (key >= ' ' && key <= '~') value += key;
    };
    const cleanup = () => { input.off('data', onData); input.setRawMode(false); input.pause(); };
    input.setRawMode(true); input.resume(); input.on('data', onData);
  });
}
(async () => {
  const username = (process.argv[2] || '').trim();
  if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) {
    console.error('Usage: npm run create-user -- <username>\nUsername: 3–32 characters (letters, numbers, dot, underscore, hyphen).');
    process.exit(1);
  }
  if (db.prepare('SELECT 1 FROM users WHERE username = ? COLLATE NOCASE').get(username)) {
    console.error('That username already exists.'); process.exit(1);
  }
  const password = await askHidden('Choose a password (at least 12 characters):');
  if (password.length < 12) { console.error('Password must contain at least 12 characters.'); process.exit(1); }
  const confirm = await askHidden('Confirm password:');
  if (password !== confirm) { console.error('The passwords did not match.'); process.exit(1); }
  const userId = crypto.randomUUID();
  const hash = await bcrypt.hash(password, 12);
  const insert = db.transaction(() => {
    db.prepare('INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)').run(userId, username, hash);
    db.prepare('INSERT INTO private_letters (id,user_id,content) VALUES (?,?,?)').run(crypto.randomUUID(), userId, '');
    const add = db.prepare('INSERT INTO bucket_list (id,user_id,title,description) VALUES (?,?,?,?)');
    [
      ['Proper coffee date bina kisi jaldi ke.', 'A simple coffee date, with no rush.'],
      ['Late-night music and song exchange.', 'Share songs and talk about what makes them special.'],
      ['Funny selfie or meme exchange instead of unnecessary apologies.', 'A little laugh can make an ordinary day nicer.']
    ].forEach(([title, description]) => add.run(crypto.randomUUID(), userId, title, description));
  });
  insert();
  console.log(`Created the private account "${username}". The three starter bucket-list ideas were added.`);
  console.log('No public registration route exists. Keep the password private.');
  db.close();
})().catch(error => { console.error(error.message); process.exit(1); });
