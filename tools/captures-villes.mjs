// Mini captures des villes en 3D (cartes de src/villes.js) : chaque ville ouverte dans un vrai Chrome, en plein jour, à quelques
// dizaines de mètres du départ ; l'image de la ville seule (sans mesures ni boutons), réduite à 240 × 150 dans img/villes/<ville>.webp,
// et la liste des villes qui en ont une dans ville/data/captures.json. À relancer après `npm run city` (ou un changement de rendu),
// le site servi en local (python3 -m http.server 8765) : node tools/captures-villes.mjs [--villes porto,rome] [--km 0.3] [--chrome chemin].
// --km : où prendre la vue, en km depuis le départ (une capture face à un mur se refait plus loin). Outil du PC, hors appli :
// il demande playwright-core (npm i --no-save playwright-core) ; Chrome fait lui-même la réduction et le WebP.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const all = Object.values(JSON.parse(readFileSync('ville/data/villes.json', 'utf8'))).map(c => c.itinerary), km = +arg('km', 0.06);
const ids = arg('villes', all.join(',')).split(',').filter(id => all.includes(id));
const LIST = 'ville/data/captures.json', done = existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')) : [];
const browser = await chromium.launch({ executablePath: arg('chrome', '/usr/bin/google-chrome'), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
mkdirSync('img/villes', { recursive: true });
for (const id of ids) {
  const pg = await browser.newPage({ viewport: { width: 800, height: 500 } });
  await pg.addInitScript(() => localStorage.setItem('tapis.settings.v1', JSON.stringify({ welcomed: true, lang: 'fr', music: 'off', cityL: 'jour', cityQ: 'qualite', cityV: 'moi', cityW: 'sec', hudShow: [] })));
  await pg.goto('http://localhost:8765/app.html#parcours/mes-parcours/ville'); await pg.waitForTimeout(2500);
  await pg.evaluate(c => document.querySelector('[data-city="' + c + '"]')?.click(), id); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { location.hash = '#seance'; }); await pg.waitForTimeout(15000);
  await pg.evaluate(async d => { const { run } = await import('/src/runstate.js'); run.dist = d; }, km);   // la distance de l'écran Séance : quelques pas dans la rue, ou plus loin
  await pg.waitForTimeout(5000);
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
  if (!done.includes(id)) done.push(id);
  console.log(id); await pg.close();
}
await browser.close();
writeFileSync(LIST, JSON.stringify(all.filter(id => done.includes(id))) + '\n');   // dans l'ordre du catalogue
console.log(ids.length + ' capture(s) faite(s), ' + done.length + ' en tout dans img/villes/');
