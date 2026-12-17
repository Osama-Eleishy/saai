#!/usr/bin/env node
/* Adds the same ?v=<timestamp> to every css/js link in index.html so browsers never mix old and new files after a deploy.
   Run it before committing a change that touches css/ or js/:  node tools/stamp.js */
const fs = require('fs'), path = require('path');
const p = path.join(__dirname, '..', 'index.html'); let h = fs.readFileSync(p, 'utf8');
const v = new Date().toISOString().replace(/\D/g, '').slice(0, 12);
h = h.replace(/(<script src="js\/[^"?]+)(?:\?v=\d+)?(")/g, `$1?v=${v}$2`).replace(/(<link rel="stylesheet" href="css\/[^"?]+)(?:\?v=\d+)?(")/g, `$1?v=${v}$2`);
fs.writeFileSync(p, h); console.log('stamped index.html with v=' + v);
