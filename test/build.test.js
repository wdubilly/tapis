import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// version en ligne (tools/build.mjs) : assemblée dans un dossier temporaire, puis contrôlée
const out = join(mkdtempSync(join(tmpdir(), 'treadtrek-')), 'dist');
execFileSync(process.execPath, ['tools/build.mjs', out]);
const read = f => readFileSync(join(out, f), 'utf8');

test('assemblage : un seul fichier de code, sans import restant ; une seule feuille de style pour l\'appli', () => {
  const js = read('src/entry.js'); assert.doesNotMatch(js, /from ?["']\.\//); assert.ok(js.length > 20000);
  assert.deepEqual(readdirSync(join(out, 'src')), ['entry.js', 'lang', 'news-old.js']); assert.match(js, /import\("\.\/lang\/de\.js"\)/);
  for (const f of readdirSync(join(out, 'src/lang'))) { assert.match(f, /^[a-z]{2}\.js$/); assert.doesNotMatch(read('src/lang/' + f), /from ?["']\.\//); }
  const app = read('app.html'); assert.deepEqual([...app.matchAll(/rel="stylesheet" href="([^"]+)"/g)].map(m => m[1]), ['css/bundle.css']);
  assert.match(app, /<script type="module" src="src\/entry.js">/); for (const p of [app, read('index.html'), read('en/index.html')]) assert.match(p, /cloud\.umami\.is\/script\.js" data-website-id="[0-9a-f-]{36}" data-domains="treadtrek\.club"/); assert.match(read('css/bundle.css'), /url\(\.\.\/fonts\/inter\.woff2\)/);
});
test('assemblage : le service worker ne garde hors ligne que des fichiers présents, dont le code et la feuille regroupés', () => {
  const sw = read('sw.js'), files = [...sw.match(/const SHELL = \[([\s\S]*?)\];/)[1].matchAll(/'(\.\/[^']*)'/g)].map(m => m[1]).filter(f => f !== './');   // toutes les entrées, même plusieurs par ligne
  for (const f of files) assert.ok(existsSync(join(out, f)), f + ' absent de la version en ligne');
  for (const f of ['./src/entry.js', './css/bundle.css', './app.html', './index.html', './fonts/inter.woff2']) assert.ok(files.includes(f), f);
  assert.match(sw, /const C = 'tapis-v\d+\.\d+\.\d+'/);
});
test('assemblage : le moteur de la ville porte l\'empreinte de son code (calculs gardés sur l\'appareil), jamais « dev »', () => {
  const js = read('ville/js/walk.js'); assert.doesNotMatch(js, /__ENGINE_V__/); assert.match(js, /"[0-9a-f]{12}"/);
});
test('référencement : chaque adresse du plan du site existe, et chaque page publique y figure', () => {
  const urls = [...read('sitemap.xml').matchAll(/<loc>https:\/\/treadtrek\.club([^<]*)<\/loc>/g)].map(m => m[1]);
  const file = u => u === '/app' ? 'app.html' : u.endsWith('/') ? u.slice(1) + 'index.html' : u.slice(1);
  for (const u of urls) assert.ok(existsSync(join(out, file(u))), u);
  for (const page of ['/', '/en/', '/app', '/contact.html', '/en/contact.html', '/coulisses.html', '/en/engineering.html'])
    assert.ok(urls.includes(page), page);
  // une page en noindex (mentions légales) n'a rien à faire dans le plan du site : Google le signale
  for (const u of urls) assert.doesNotMatch(read(file(u)), /name="robots" content="[^"]*noindex/, u);
  assert.equal(new Set(urls).size, urls.length);
});
test('assemblage : présentation, parcours d\'exemple, manifeste et référencement présents', () => {
  for (const f of ['index.html', 'en/index.html', 'legal.html', 'en/legal.html', 'contact.html', 'en/contact.html', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml', 'og.png', 'gpx/vidauban-chateauneuf.gpx', 'music/sluv.mp3', 'views/run.html', 'img/mode-ville.webp'])
    assert.ok(existsSync(join(out, f)), f);
  rmSync(join(out, '..'), {recursive: true, force: true});
});
