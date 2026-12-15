/* Test runner: node tests/run.js [filter] */
const fs = require('fs'), path = require('path');
const lib = require('./lib');
(async () => {
  const filter = process.argv[2] || '';
  const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js') && f.includes(filter)).sort();
  await lib.serve();
  const browser = await lib.launch();
  let pass = 0, fail = 0; const failures = [];
  for(const f of files){
    console.log('\n# ' + f);
    const t = {
      browser, ...lib,
      check(cond, msg){ if(cond){ pass++; console.log('  PASS', msg); } else { fail++; failures.push(f + ': ' + msg); console.log('  FAIL', msg); } },
      noErrors(app, label){ const e = app.errors; this.check(e.length === 0, (label || 'no console/page errors') + (e.length ? ' -> ' + e.join(' | ') : '')); }
    };
    try { await require(path.join(__dirname, f))(t); }
    catch(e){ fail++; failures.push(f + ': crashed - ' + e.message); console.log('  CRASH', e.stack || e); }
  }
  await browser.close(); lib.stopServe();
  console.log(`\n${pass} passed, ${fail} failed`);
  if(fail){ console.log('Failures:\n - ' + failures.join('\n - ')); process.exit(1); }
})();
