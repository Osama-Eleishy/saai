/* Fails fast (before launching browsers) if any app script (js/*.js, in the order index.html loads them) has a syntax error. */
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="(js\/[^"?]+)(?:\?[^"]*)?"><\/script>/g)].map(m => m[1]);
if (!files.length) { console.error('SYNTAX ERROR: index.html loads no js/ files'); process.exit(1); }
let bad = 0;
for (const f of files) {
  try { cp.execFileSync(process.execPath, ['--check', path.join(root, f)], { stdio: 'pipe' }); }
  catch (e) { bad++; console.error('SYNTAX ERROR in ' + f + ':\n' + e.stderr.toString()); }
}
// every js/ file must be loaded, so a forgotten <script> tag is caught here
const onDisk = fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f);
const missing = onDisk.filter(f => !files.includes(f));
if (missing.length) { bad++; console.error('NOT LOADED by index.html: ' + missing.join(', ')); }
if (bad) process.exit(1);
console.log(`app scripts syntax OK (${files.length} files)`);
