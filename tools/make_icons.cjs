// Ikony aplikacji w każdym wzorze i kolorze (180 px, wspólne dla strony i iPhone'a) oraz główna ikona 1024 px. Uruchom: node tools/make_icons.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
(async () => {
  const R = path.join(__dirname, '..'), m = await import(path.join(R, 'js/icons.js')), A = path.join(R, 'ios/App/Assets.xcassets'), W = path.join(R, 'icons/app'); fs.rmSync(W, { recursive: true, force: true }); fs.mkdirSync(W, { recursive: true });
  const b = await chromium.launch(), todo = m.DESIGNS.flatMap(d => m.PALETTE.map(([c]) => [d, c]));
  const one = async (p, svg, n) => { await p.setViewportSize({ width: n, height: n }); await p.setContent(`<style>body{margin:0;overflow:hidden}svg{display:block;width:${n}px;height:${n}px}</style>${svg}`); return p.screenshot({ type: 'png' }); };
  await Promise.all(Array.from({ length: 4 }, async () => {
    const p = await b.newPage(); for (let x; (x = todo.shift());) {
      const [d, c] = x, svg = m.icon(d, c);
      fs.writeFileSync(path.join(W, `${d}-${c}.png`), await one(p, svg, 180));
      if (d === 'szczyt' && c === 'zorza') { fs.writeFileSync(path.join(A, 'AppIcon.appiconset/1024.png'), await one(p, svg, 1024)); for (const n of [180, 192, 512]) fs.writeFileSync(path.join(R, `icons/${n}.png`), await one(p, svg, n)); }
    }
  }));
  await b.close();
})();
