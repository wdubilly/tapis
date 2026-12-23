// Version en ligne (Netlify : npm run build → dist/) : la même appli, avec les modules JS regroupés en un fichier
// et les feuilles de style de l'appli en une seule, soit une quinzaine de requêtes au lieu de plus de 80.
// Le dépôt, lui, reste sans compilation : on développe et on teste les fichiers d'origine.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const OUT = process.argv[2] || 'dist';
const COPY = ['index.html', 'sobre.html', 'coulisses.html', 'legal.html', 'contact.html', 'en', 'de', 'es', 'it', 'pt', 'nl', 'pl', 'ja', 'zh', 'app.html', 'sw.js', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml', 'llms.txt', 'og.png', 'og-en.png', 'favicon.ico', 'favicon-32.png',
  'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'css', 'fonts', 'img', 'gpx', 'music', 'views'];
// empreinte du moteur de la ville (tout ville/js) : les calculs gardés sur l'appareil ne servent que pour le code qui les a produits
const engine = createHash('sha1'); for (const f of readdirSync('ville/js', {recursive: true}).filter(f => f.endsWith('.js')).sort()) engine.update(f + readFileSync('ville/js/' + f));
rmSync(OUT, {recursive: true, force: true});
for (const f of COPY) cpSync(f, OUT + '/' + f, {recursive: true});

// JavaScript : tous les modules en un seul fichier, à la place du point d'entrée (app.html ne change pas)
// les dictionnaires (src/lang), la ville en 3D (ville/js/walk.js) et l'aperçu de l'avatar (ville/js/pc/preview.js) restent à part : chargés seulement quand on en a
// besoin (sans quoi three.js, 600 Ko, partirait dans le fichier de l'appli et à chaque première ouverture)
const apart = {name: 'ville', setup: b => b.onResolve({filter: /\/ville\/js\/(walk|pc\/preview)\.js$|^\.\/lang\/[a-z]{2}\.js$|^\.\/news-old\.js$/}, a => ({path: a.path, external: true}))};
await build({entryPoints: ['src/entry.js'], bundle: true, minify: true, format: 'esm', target: 'es2022',
  outfile: OUT + '/src/entry.js', legalComments: 'none', logLevel: 'warning', plugins: [apart]});
// dictionnaires des langues (chargés à la demande, src/i18n.js) : un fichier par langue
const LANG = readdirSync('src/lang').filter(f => /^[a-z]{2}\.js$/.test(f)).map(f => 'src/lang/' + f);
await build({entryPoints: ['src/news-old.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', outdir: OUT + '/src', legalComments: 'none', logLevel: 'warning'});   // anciennes nouveautés, chargées à la demande
await build({entryPoints: LANG, bundle: true, minify: true, format: 'esm', target: 'es2022', outdir: OUT + '/src/lang', legalComments: 'none', logLevel: 'warning'});
// ville en 3D : moteur et three.js regroupés ; chaque ville (données OpenStreetMap) et les figurants en morceaux à part, chargés
// à la demande ; le transcodeur de textures (WebAssembly) copié tel quel. Sans compilation, app.html trouve three.js par sa carte
// d'import (node_modules) : inutile en ligne, elle est retirée plus bas.
await build({entryPoints: ['ville/js/walk.js', 'ville/js/pc/preview.js'], bundle: true, splitting: true, minify: true, format: 'esm', target: 'es2022',
  outdir: OUT + '/ville/js', chunkNames: 'morceaux/[name]-[hash]', legalComments: 'eof', logLevel: 'warning',   // eof : la licence MIT de three.js reste dans la version en ligne
  define: {'globalThis.__ENGINE_V__': JSON.stringify(engine.digest('hex').slice(0, 12))}});
cpSync('ville/basis', OUT + '/ville/basis', {recursive: true});

// CSS : les feuilles de app.html, dans leur ordre, regroupées dans css/bundle.css (les polices restent des fichiers à part)
let app = readFileSync('app.html', 'utf8');
const LINK = /<link rel="stylesheet" href="(css\/[^"]+)">\n/g, sheets = [...app.matchAll(LINK)].map(m => m[1]);
await build({stdin: {contents: sheets.map(s => `@import "./${s.slice(4)}";`).join('\n'), resolveDir: 'css', loader: 'css'},
  bundle: true, minify: true, outfile: OUT + '/css/bundle.css', external: ['*.woff2', '*.webp'], logLevel: 'warning'});
let first = true;
app = app.replace(/<script type="importmap">[^<]*<\/script>\n/, '');
app = app.replace(LINK, () => first ? (first = false, '<link rel="stylesheet" href="css/bundle.css">\n') : '');
writeFileSync(OUT + '/app.html', app);

// service worker : la liste des fichiers à garder hors ligne suit le regroupement
const gone = new Set([...sheets.map(s => './' + s), './ville/data/villes.json', './ville/data/vignettes.json', './ville/data/captures.json']);   // feuilles et catalogue des villes sont dans les paquets
const sw = readFileSync('sw.js', 'utf8').replace(/'(\.\/[^']+)', ?/g, (l, f) =>   // une ou plusieurs entrées par ligne
  (f.startsWith('./src/') && f !== './src/entry.js') || gone.has(f) ? '' : l).replace(/^ {2}\n/gm, '').replace("  './src/entry.js',\n", "  './src/entry.js',\n  './css/bundle.css',\n");
writeFileSync(OUT + '/sw.js', sw);
console.log(`Version en ligne prête dans ${OUT}/ : ${sheets.length} feuilles et tous les modules regroupés.`);
