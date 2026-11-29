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
fs.copyFileSync(path.join(talk, 'talk.json'), path.join(out, 'demo', 'talk.json'));
if (fs.existsSync(path.join(talk, 'assets'))) fs.cpSync(path.join(talk, 'assets'), path.join(out, 'demo', 'assets'), { recursive: true });
fs.copyFileSync(path.join(out, 'demo.html'), path.join(out, 'index.html'));
console.log('Static demo written to ' + path.relative(process.cwd(), out) + '/ (open index.html through any web server)');
