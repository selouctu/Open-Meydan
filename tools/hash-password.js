#!/usr/bin/env node
/* Prints a scrypt hash for MEYDAN_PASSWORD_HASH, so the plain password never sits in a config file.
   node tools/hash-password.js 'your password' */
'use strict';
const pw = process.argv[2];
if (!pw || pw.length < 10) { console.error('Usage: node tools/hash-password.js "a password with at least 10 characters"'); process.exit(1); }
console.log(require('../lib/admin.js').hashPassword(pw));
