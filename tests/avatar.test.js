/* Project rule: the player's face is ALWAYS blank; female characters are fully covered; beginners look like beginners. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'av@b.co', { name: 'Av' }); const p = app.page;
  const res = await p.evaluate(async () => {
    const out = [];
    const xpForLevel = L => { let x = 0; while(levelInfo(x).lvl < L) x += 10; return x; };
    const raster = svg => new Promise((ok, no) => {
      const img = new Image();
      img.onload = () => { const c = document.createElement('canvas'); c.width = 400; c.height = 600; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 400, 600); ok(g.getImageData(0, 0, 400, 600)); };
      img.onerror = no; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    for(const gender of ['m', 'f']) for(const cover of (gender === 'f' ? [false, true] : [false])) for(let skin = 0; skin < SKIN.length; skin++) for(const robe of [0, 3, 6]) for(const lvl of [1, 3, 5, 10, 20, 30]){
      state.char = Object.assign({}, state.char, { gender, cover, skin, robe });
      state.log = [{ id: 'l', ts: 1, date: today(), type: 'done', label: 'x', xp: xpForLevel(lvl), coins: 0 }];
      const svg = avatarSVG(); const img = await raster(svg); const W = 400;
      const px = (x, y) => { const i = ((Math.round(y * 2)) * W + Math.round(x * 2)) * 4; return [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]]; };
      const skinRGB = hex(SKIN[skin]); const isSkin = c => c[3] === 255 && c[0] === skinRGB[0] && c[1] === skinRGB[1] && c[2] === skinRGB[2];
      let faceBad = 0, faceTotal = 0;
      for(let y = 54; y <= 80; y += 2) for(let x = 92; x <= 108; x += 2){ faceTotal++; if(!isSkin(px(x, y))) faceBad++; }
      let skinInBody = 0;
      if(gender === 'f'){
        for(let y = 100; y <= 278; y += 1) for(let x = 30; x <= 170; x += 1){
          const inHand = (x >= 43 && x <= 63 || x >= 137 && x <= 157) && y >= 195 && y <= 215;
          if(!inHand && isSkin(px(x, y))) skinInBody++;
        }
      }
      const hem = px(100, 268); const hemOk = gender !== 'f' || (hem[3] === 255 && !isSkin(hem));
      out.push({ gender, cover, skin, robe, lvl, faceBad, faceTotal, skinInBody, hemOk, gold: /e8b04a/i.test(svg), cloak: /opacity=".55"/.test(svg),
                 featureTags: (svg.match(/<(text|image|use|line|polyline|polygon)\b/g) || []).length });
    }
    return out;
  });
  const bad = res.filter(r => r.faceBad > 0);
  t.check(bad.length === 0, `face region is one flat skin colour in all ${res.length} avatar variants` + (bad.length ? ' — first failing: ' + JSON.stringify(bad[0]) : ''));
  const exposed = res.filter(r => r.skinInBody > 0);
  t.check(exposed.length === 0, 'female avatars show skin only on face, neck and hands' + (exposed.length ? ' — first failing: ' + JSON.stringify(exposed[0]) : ''));
  t.check(res.filter(r => r.gender === 'f').every(r => r.hemOk), 'female robe reaches the ground (legs covered)');
  t.check(res.every(r => r.featureTags === 0), 'avatar uses only plain shapes (no text/image/line elements that could draw features)');
  t.check(res.filter(r => r.lvl < 3).every(r => !r.gold && !r.cloak), 'beginner (level < 3) has no gear, glow or cloak');
  t.check(res.filter(r => r.lvl >= 3).every(r => r.gold), 'earned gear appears from level 3');
  t.noErrors(app); await app.ctx.close();
};
