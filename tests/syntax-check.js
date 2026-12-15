/* Fails fast (before launching browsers) if the inline script of index.html has a syntax error. */
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const tmp = path.join(os.tmpdir(), 'saai-syntax-' + process.pid + '.js');
fs.writeFileSync(tmp, scripts.join('\n;\n'));
try { cp.execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' }); console.log('index.html script syntax OK'); }
catch (e) { console.error('SYNTAX ERROR in index.html:\n' + e.stderr.toString()); process.exit(1); }
finally { fs.unlinkSync(tmp); }
