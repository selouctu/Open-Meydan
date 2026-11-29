#!/usr/bin/env node
/* Builds a static copy of the demo into dist/. Upload that folder to any web host, no server needed.
   node tools/export-demo.js [talk folder] */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const out = path.join(root, 'dist');
const talk = path.resolve(process.argv[2] || path.join(root, 'talks', 'demo'));
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'public'), out, { recursive: true });
fs.mkdirSync(path.join(out, 'demo'), { recursive: true });
for (const f of fs.readdirSync(talk).filter((x) => /^talk(\.[a-z]{2})?\.json$/.test(x))) fs.copyFileSync(path.join(talk, f), path.join(out, 'demo', f));
if (fs.existsSync(path.join(talk, 'assets'))) fs.cpSync(path.join(talk, 'assets'), path.join(out, 'demo', 'assets'), { recursive: true });
// Cache busting: every local script and stylesheet gets ?v=<content hash>, so browsers never mix old and new files
const crypto = require('node:crypto');
const hash = crypto.createHash('sha1');
(function walk(d) { for (const f of fs.readdirSync(d).sort()) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(js|css|json)$/.test(f)) hash.update(fs.readFileSync(p)); } })(out);
const v = hash.digest('hex').slice(0, 8);
for (const f of fs.readdirSync(out).filter((x) => x.endsWith('.html'))) {
  const file = path.join(out, f);
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/((?:src|href)="(?!https?:|\/)[^"?]+\.(?:js|css))"/g, '$1?v=' + v + '"'));
}
const dj = path.join(out, 'demo.js');
fs.writeFileSync(dj, fs.readFileSync(dj, 'utf8').replace("'.json', { cache", "'.json?v=" + v + "', { cache").replace(/'(stage|phone)\.html\?local/g, "'$1.html?v=" + v + "&local"));
fs.copyFileSync(path.join(out, 'demo.html'), path.join(out, 'index.html'));
console.log('Version ' + v);
console.log('Static demo written to ' + path.relative(process.cwd(), out) + '/ (open index.html through any web server)');
