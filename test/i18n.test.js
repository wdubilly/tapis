import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { setup, done } from './helpers/setup.js';
import { L, pickLang, t, trHtml, trShell } from '../src/i18n.js';
import { EN } from '../src/lang/en.js';
import { set } from '../src/store.js';

const en = () => { L.lang = 'en'; }, fr = () => { L.lang = 'fr'; };
test('langue : choix des Réglages, sinon celle du téléphone (français s\'il le parle, anglais sinon)', async () => {
  const e = await setup(); const lang = l => { navigator.language = l; pickLang(); return L.lang; };
  set.lang = ''; assert.equal(lang(undefined), 'fr'); assert.equal(lang('fr-CA'), 'fr'); assert.equal(lang('en-US'), 'en'); assert.equal(lang('de-DE'), 'en'); assert.equal(e.doc.documentElement.lang, 'en');
  set.lang = 'fr'; assert.equal(lang('en-US'), 'fr'); set.lang = 'en'; assert.equal(lang('fr-FR'), 'en'); set.lang = 'xx'; assert.equal(lang('fr-FR'), 'fr');
  set.lang = ''; delete navigator.language; fr(); done();
});
test('t : français tel quel, anglais du dictionnaire, valeurs remplacées, texte inconnu laissé en français', async () => {
  await setup(); fr(); assert.equal(t('Démarrer'), 'Démarrer'); assert.equal(t('Il reste {n} min', {n: 3}), 'Il reste 3 min');
  en(); assert.equal(t('Démarrer'), 'Start'); assert.equal(t('Pas   traduit {x} {y}', {x: 1}), 'Pas   traduit 1 {y}'); assert.equal(t('Annuler'), 'Cancel'); fr(); done();
});
test('écrans : textes et attributs traduits, espaces gardés, rien en français', async () => {
  const e = await setup(); const h = '<p title="Plein écran"> Démarrer\n </p><b>Inconnu</b><i> </i><input placeholder="Balade en forêt">';
  fr(); assert.equal(trHtml(h), h); trShell(); assert.equal(e.doc.body.innerHTML, '');
  en(); assert.equal(trHtml(h), '<p title="Full screen"> Start\n </p><b>Inconnu</b><i> </i><input placeholder="Forest walk">');
  e.doc.body.innerHTML = '<button>Annuler</button>'; document.title = 'Treadtrek : randonnées réelles sur ton tapis de marche'; trShell();
  assert.equal(e.doc.body.innerHTML, '<button>Cancel</button>'); assert.equal(document.title, 'Treadtrek: real hikes on your treadmill'); fr(); done();
});

// textes qui restent tels quels dans toutes les langues : noms propres, sigles, liens, lieux des parcours d'exemple
const SAME = /^(Treadtrek|OK|FTMS|0xFFF0|Visorando|IGN Rando|Wikiloc|Komoot|AllTrails|gpx\.studio|OpenRunner|https:\/\/youtu\.be\/…|km\/h|0 m|0,00 km|–|[\d\s:.,]+|Français|English)$/;
const PLACES = /^(Vidauban|Le Cannet|De L'Avelan|Cantal)/;
const segments = h => [...h.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, '').matchAll(/(?:aria-label|placeholder|title|alt)="([^"]+)"|>([^<]+)</g)]
  .map(m => (m[1] ?? m[2]).trim().replace(/\s+/g, ' ')).filter(s => /[A-Za-zÀ-ÿ]/.test(s) && !SAME.test(s) && !PLACES.test(s));
test('dictionnaire anglais complet : chaque texte des écrans et chaque t(\'…\') du code a sa traduction', () => {
  const app = readFileSync('app.html', 'utf8'), shell = app.match(/<title>[^<]*<\/title>/)[0] + app.replace(/^[\s\S]*?<body[^>]*>/, '');   // titre de l'onglet compris
  const html = [shell, ...readdirSync('views').map(f => readFileSync('views/' + f, 'utf8'))].flatMap(segments);
  const code = readdirSync('src', {recursive: true}).filter(f => f.endsWith('.js')).flatMap(f => [...readFileSync('src/' + f, 'utf8').matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, '\'')));
  const missing = [...new Set([...html, ...code])].filter(k => !(k in EN));
  assert.deepEqual(missing, [], 'à traduire en anglais');
  for (const [k, v] of Object.entries(EN)) assert.deepEqual(v.match(/\{\w+\}/g)?.sort(), k.match(/\{\w+\}/g)?.sort(), 'valeurs {…} différentes : ' + k);
});
