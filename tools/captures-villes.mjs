// Mini captures des villes en 3D (cartes de src/villes.js) : chaque ville ouverte dans un vrai Chrome, en plein jour, l'image de la
// ville seule (sans mesures ni boutons), réduite à 240 × 150. Toutes dans UNE image, img/villes.webp, l'une sous l'autre dans l'ordre de
// ville/data/captures.json : une seule requête pour toute la liste (EcoIndex). À relancer après `npm run city` ou un changement de
// rendu, le site servi en local (python3 -m http.server 8765) : node tools/captures-villes.mjs [--villes porto,rome] [--km 0.3]
// [--chrome chemin]. --villes : refaire celles-là seulement (les autres restent) ; --km : où prendre la vue, en km depuis le départ
// (une capture face à un mur se refait plus loin). Outil du PC, hors appli : il demande playwright-core (npm i --no-save playwright-core).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const all = Object.values(JSON.parse(readFileSync('ville/data/villes.json', 'utf8'))).filter(c => !c.variantOf).map(c => c.itinerary)   // une capture par ville, pas par boucle, km = +arg('km', 0.06);
const ids = arg('villes', all.join(',')).split(',').filter(id => all.includes(id));
const LIST = 'ville/data/captures.json', SHEET = 'img/villes.webp', W = 240, H = 150;
const before = existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')) : [], shots = {};
const browser = await chromium.launch({ executablePath: arg('chrome', '/usr/bin/google-chrome'), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const id of ids) {
  const pg = await browser.newPage({ viewport: { width: 800, height: 500 } });
  await pg.addInitScript(() => localStorage.setItem('tapis.settings.v1', JSON.stringify({ welcomed: true, lang: 'fr', music: 'off', cityL: 'jour', cityQ: 'qualite', cityV: 'moi', cityW: 'sec', hudShow: [] })));
  await pg.goto('http://localhost:8765/app.html?drw#parcours/mes-parcours/ville'); await pg.waitForTimeout(2500);
  await pg.evaluate(c => document.querySelector('[data-city="' + c + '"]')?.click(), id); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { location.hash = '#seance'; }); await pg.waitForTimeout(15000);
  await pg.evaluate(async d => { const { run } = await import('/src/runstate.js'); run.dist = d; }, km);   // la distance de l'écran Séance : quelques pas, ou plus loin
  await pg.waitForTimeout(5000);
  await pg.addStyleTag({ content: '#vwrap>:not(#citybox),#citybox>:not(canvas){visibility:hidden}' });
  const box = await pg.$('#citybox');
  if (box) { shots[id] = 'data:image/png;base64,' + (await box.screenshot({ type: 'png' })).toString('base64'); console.log(id); }
  await pg.close();
}
// la planche : les nouvelles captures réduites au centre, les autres reprises de l'ancienne planche
const order = all.filter(id => shots[id] || before.includes(id)), pg = await browser.newPage();
const old = existsSync(SHEET) ? 'data:image/webp;base64,' + readFileSync(SHEET).toString('base64') : null;
const webp = await pg.evaluate(async ({ order, before, shots, old, W, H }) => {
  const load = async src => { const im = new Image(); im.src = src; await im.decode(); return im; };
  const c = document.createElement('canvas'); c.width = W; c.height = H * order.length; const g = c.getContext('2d'), sheet = old && await load(old);
  for (const [i, id] of order.entries()) {
    if (shots[id]) { const im = await load(shots[id]), k = Math.max(W / im.width, H / im.height), w = W / k, h = H / k; g.drawImage(im, (im.width - w) / 2, (im.height - h) / 2, w, h, 0, i * H, W, H); }
    else g.drawImage(sheet, 0, before.indexOf(id) * H, W, H, 0, i * H, W, H);
  }
  return c.toDataURL('image/webp', 0.72).split(',')[1];
}, { order, before, shots, old, W, H });
writeFileSync(SHEET, Buffer.from(webp, 'base64')); writeFileSync(LIST, JSON.stringify(order) + '\n');
await browser.close();
console.log(Object.keys(shots).length + ' capture(s) faite(s), ' + order.length + ' villes dans ' + SHEET);
