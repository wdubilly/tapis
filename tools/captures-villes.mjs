// Mini captures des villes en 3D (cartes de src/villes.js) : chaque ville ouverte dans un vrai Chrome, en plein jour, à quelques
// dizaines de mètres du départ ; l'image de la ville seule (sans mesures ni boutons), réduite à 240 × 150 dans img/villes/<ville>.webp,
// et la liste des villes qui en ont une dans ville/data/captures.json. À relancer après `npm run city` (ou un changement de rendu),
// le site servi en local (python3 -m http.server 8765) : node tools/captures-villes.mjs [chemin de Chrome]. Outil du PC, hors appli :
// il demande playwright-core (npm i --no-save playwright-core) ; Chrome fait lui-même la réduction et le WebP.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const ids = Object.values(JSON.parse(readFileSync('ville/data/villes.json', 'utf8'))).map(c => c.itinerary), done = [];
const browser = await chromium.launch({ executablePath: process.argv[2] || '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
mkdirSync('img/villes', { recursive: true });
for (const id of ids) {
  const pg = await browser.newPage({ viewport: { width: 800, height: 500 } });
  await pg.addInitScript(() => localStorage.setItem('tapis.settings.v1', JSON.stringify({ welcomed: true, lang: 'fr', music: 'off', cityL: 'jour', cityQ: 'qualite', cityV: 'moi', cityW: 'sec', hudShow: [] })));
  await pg.goto('http://localhost:8765/app.html#parcours/mes-parcours/ville'); await pg.waitForTimeout(2500);
  await pg.evaluate(c => document.querySelector('[data-city="' + c + '"]')?.click(), id); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { location.hash = '#seance'; }); await pg.waitForTimeout(15000);
  await pg.evaluate(async () => { const { Ct } = await import('/src/cityview.js'); Ct.sync(0.06, 4); });   // quelques pas dans la rue
  await pg.waitForTimeout(4000);
  await pg.addStyleTag({ content: '#vwrap>:not(#citybox),#citybox>:not(canvas){visibility:hidden}' });
  const box = await pg.$('#citybox');
  if (!box) { await pg.close(); continue; }
  const shot = await box.screenshot({ type: 'png' });
  const webp = await pg.evaluate(async src => {   // réduite au centre, en 240 × 150
    const im = new Image(); im.src = src; await im.decode();
    const c = document.createElement('canvas'); c.width = 240; c.height = 150;
    const k = Math.max(240 / im.width, 150 / im.height), w = 240 / k, h = 150 / k;
    c.getContext('2d').drawImage(im, (im.width - w) / 2, (im.height - h) / 2, w, h, 0, 0, 240, 150);
    return c.toDataURL('image/webp', 0.72).split(',')[1];
  }, 'data:image/png;base64,' + shot.toString('base64'));
  writeFileSync('img/villes/' + id + '.webp', Buffer.from(webp, 'base64'));
  done.push(id); console.log(id); await pg.close();
}
await browser.close();
writeFileSync('ville/data/captures.json', JSON.stringify(done) + '\n');
console.log(done.length + ' captures dans img/villes/');
