/* Renders each Lantern Valley scene's 3 s animation to a small MP4 (needs ffmpeg + Playwright).
   Usage: node tools/render-scenes.js [outDir] [nodeId...]   Frames are seeked, not recorded in real time. */
const t = require('../tests/lib.js'), fs = require('fs'), path = require('path'), cp = require('child_process');
const out = path.resolve(process.argv[2] || 'content/video'), only = process.argv.slice(3);
const W = 640, H = 280, FPS = 24, SECS = 3, tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'scn-'));
(async () => {
  await t.serve(); fs.mkdirSync(out, { recursive: true });
  const browser = await require('playwright').chromium.launch();
  const app = await t.freshPlayer(browser, new t.Backend(), 'r@b.co', { name: 'R', good: ['Walk'], bad: [] });
  const p = app.page; await p.setViewportSize({ width: W, height: H });
  await t.goTab(p, 'adv'); await p.waitForFunction(() => typeof ADV!=="undefined" && ADV && ADV.nodes);
  const ids = await p.evaluate(() => ADV.nodes.map(n => n.id));
  for (const id of ids.filter(i => !only.length || only.includes(i))) {
    await p.evaluate(({ id, W, H }) => {
      const n = ADV.byId[id];
      ui.playNode = id; document.body.innerHTML = '<style>body{margin:0;background:#0c0a08}.scene{margin:0;border:0;border-radius:0}.scene svg{width:' + W + 'px;height:' + H + 'px;max-height:none}</style>' + advScene(n);
    }, { id, W, H });
    const dir = path.join(tmp, id); fs.mkdirSync(dir);
    for (let f = 0; f < FPS * SECS; f++) {
      await p.evaluate(ms => document.getAnimations().forEach(a => { a.pause(); a.currentTime = ms; }), f / FPS * 1000);
      await p.screenshot({ path: path.join(dir, String(f).padStart(3, '0') + '.png') });
    }
    cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', FPS, '-i', path.join(dir, '%03d.png'), '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-an', '-movflags', '+faststart', path.join(out, id + '.mp4')]);
    console.log(id, fs.statSync(path.join(out, id + '.mp4')).size, 'bytes');
  }
  await browser.close(); t.stopServe(); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(0);
})();
