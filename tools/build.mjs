// Version en ligne (Netlify : npm run build → dist/) : la même appli, avec les modules JS regroupés en un fichier
// et les feuilles de style de l'appli en une seule, soit une quinzaine de requêtes au lieu de plus de 80.
// Le dépôt, lui, reste sans compilation : on développe et on teste les fichiers d'origine.
import { build } from 'esbuild';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const OUT = process.argv[2] || 'dist';
const COPY = ['index.html', 'legal.html', 'contact.html', 'en', 'app.html', 'sw.js', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml', 'og.png',
  'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'css', 'fonts', 'img', 'gpx', 'music', 'views'];
rmSync(OUT, {recursive: true, force: true});
for (const f of COPY) cpSync(f, OUT + '/' + f, {recursive: true});

// JavaScript : tous les modules en un seul fichier, à la place du point d'entrée (app.html ne change pas)
await build({entryPoints: ['src/entry.js'], bundle: true, minify: true, format: 'esm', target: 'es2022',
  outfile: OUT + '/src/entry.js', legalComments: 'none', logLevel: 'warning'});

// CSS : les feuilles de app.html, dans leur ordre, regroupées dans css/bundle.css (les polices restent des fichiers à part)
let app = readFileSync('app.html', 'utf8');
const LINK = /<link rel="stylesheet" href="(css\/[^"]+)">\n/g, sheets = [...app.matchAll(LINK)].map(m => m[1]);
await build({stdin: {contents: sheets.map(s => `@import "./${s.slice(4)}";`).join('\n'), resolveDir: 'css', loader: 'css'},
  bundle: true, minify: true, outfile: OUT + '/css/bundle.css', external: ['*.woff2'], logLevel: 'warning'});
let first = true;
app = app.replace(LINK, () => first ? (first = false, '<link rel="stylesheet" href="css/bundle.css">\n') : '');
writeFileSync(OUT + '/app.html', app);

// service worker : la liste des fichiers à garder hors ligne suit le regroupement
const gone = new Set(sheets.map(s => './' + s));
const sw = readFileSync('sw.js', 'utf8').replace(/^ {2}'(\.\/[^']+)',\n/gm, (l, f) =>
  (f.startsWith('./src/') && f !== './src/entry.js') || gone.has(f) ? '' : l).replace("  './src/entry.js',\n", "  './src/entry.js',\n  './css/bundle.css',\n");
writeFileSync(OUT + '/sw.js', sw);
console.log(`Version en ligne prête dans ${OUT}/ : ${sheets.length} feuilles et tous les modules regroupés.`);
