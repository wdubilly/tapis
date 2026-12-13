import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { APP, verdict, version } from '../tools/check-version.mjs';

test('version : lue dans config.js (3 chiffres)', () => {
  assert.deepEqual(version("export const APP_V = '1.1.12';"), [1, 1, 12]); assert.equal(version('rien'), null);
});
test('fichiers de l\'appli : code, écrans, styles, service worker, randonnées d\'exemple, ville 3D ; pas la présentation, la doc, les outils ni les tests', () => {
  for (const f of ['src/nav.js', 'views/reg.html', 'css/app.css', 'app.html', 'sw.js', 'fonts/inter.woff2', 'gpx/vidauban-thoronet.gpx', 'ville/js/city/souq.js', 'ville/data/souq-waqif.json']) assert.ok(APP.test(f), f);
  for (const f of ['index.html', 'en/index.html', 'css/site.css', 'README.md', 'AGENTS.md', 'test/nav.test.js', 'tools/build.mjs', 'tools/ville/osm-tags.ts', 'test/ville/city/souq.test.js', 'netlify.toml']) assert.ok(!APP.test(f), f);
});
test('verdict : appli modifiée → numéro plus grand exigé ; sinon rien à dire', () => {
  assert.equal(verdict(['README.md', 'index.html'], [1, 1, 12], [1, 1, 12]), '');   // présentation ou doc seules
  assert.equal(verdict(['src/nav.js'], [1, 1, 12], [1, 1, 13]), ''); assert.equal(verdict(['src/nav.js'], [1, 1, 12], [1, 2, 0]), ''); assert.equal(verdict(['src/nav.js'], [1, 9, 9], [2, 0, 0]), '');
  assert.match(verdict(['src/nav.js', 'css/app.css'], [1, 1, 12], [1, 1, 12]), /^L'appli a changé \(src\/nav\.js, css\/app\.css\) mais pas son numéro de version \(1\.1\.12\)\.\nPasser au numéro suivant/);
  assert.match(verdict(['src/a.js', 'src/b.js', 'src/c.js', 'src/d.js', 'src/e.js', 'src/f.js'], [1, 1, 12], [1, 1, 11]), /src\/e\.js…\)/);   // numéro en baisse : refusé aussi
  assert.equal(verdict(['src/nav.js'], null, [1, 1, 12]), ''); assert.match(verdict(['src/nav.js'], [1, 1, 12], null), /introuvable/);
});
test('en ligne de commande, sans version de référence : rien à comparer', () => {
  const out = execFileSync('node', ['tools/check-version.mjs'], {encoding: 'utf8', env: {...process.env, BASE_REF: '', CACHED_COMMIT_REF: ''}});
  assert.match(out, /pas de version de référence/);
});
