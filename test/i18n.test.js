import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { setup, done } from './helpers/setup.js';
import { L, cityLabel, pickLang, relang, retr, t, trHtml, trShell } from '../src/i18n.js';
import { EN } from '../src/lang/en.js';
import { DE } from '../src/lang/de.js';
import { ES } from '../src/lang/es.js';
import { set } from '../src/store.js';
import { RECS } from '../src/history.js';
import { THEMES } from '../src/themes.js';
import { ZONES } from '../src/zone.js';
import { BASIC, PARCOURS } from '../src/courses.js';
import { GEN_N, LVL_N, SAY } from '../src/generator.js';
import { PLANS } from '../src/plans.js';
import { NEWS } from '../src/news.js';

const en = () => { L.lang = 'en'; }, fr = () => { L.lang = 'fr'; };
test('langue : choix des Réglages, sinon celle du téléphone (une des quatre langues de l\'appli, anglais sinon)', async () => {
  const e = await setup(); const lang = l => { navigator.language = l; pickLang(); return L.lang; };
  set.lang = ''; assert.equal(lang(undefined), 'fr'); assert.equal(lang('fr-CA'), 'fr'); assert.equal(lang('en-US'), 'en'); assert.equal(lang('it-IT'), 'en'); assert.equal(e.doc.documentElement.lang, 'en');
  assert.equal(lang('de-AT'), 'de'); assert.equal(L.loc, 'de-AT'); assert.equal(lang('es-MX'), 'es'); assert.equal(L.loc, 'es-MX');
  set.lang = 'de'; assert.equal(lang('fr-FR'), 'de'); assert.equal(L.loc, 'de-DE', 'téléphone en français : format allemand'); set.lang = 'es'; assert.equal(lang('en-US'), 'es'); assert.equal(L.loc, 'es-ES'); set.lang = '';
  set.lang = 'fr'; assert.equal(lang('en-US'), 'fr'); set.lang = 'en'; assert.equal(lang('fr-FR'), 'en'); set.lang = 'xx'; assert.equal(lang('fr-FR'), 'fr');
  set.lang = ''; delete navigator.language; fr(); done();
});
test('t : français tel quel, anglais du dictionnaire, valeurs remplacées, texte inconnu laissé en français', async () => {
  await setup(); fr(); assert.equal(t('Démarrer'), 'Démarrer'); assert.equal(t('Il reste {n} min', {n: 3}), 'Il reste 3 min');
  en(); assert.equal(t('Démarrer'), 'Start'); assert.equal(t('Pas   traduit {x} {y}', {x: 1}), 'Pas   traduit 1 {y}'); assert.equal(t('Annuler'), 'Cancel');
  L.lang = 'de'; assert.equal(t('Démarrer'), 'Starten'); const old = NEWS.flatMap(n => n[1]).find(s => !(s in DE)); assert.equal(t(old), EN[old], 'pas traduit : en anglais'); L.lang = 'es'; assert.equal(t('Annuler'), 'Cancelar');
  assert.equal(cityLabel({label: 'Venise, Rialto et Saint-Marc', labelEn: 'Venice'}), 'Venecia, Rialto y San Marcos'); assert.equal(cityLabel({label: 'Inconnue', labelEn: 'Unknown'}), 'Unknown');
  fr(); assert.equal(cityLabel({label: 'Venise', labelEn: 'Venice'}), 'Venise'); en(); assert.equal(cityLabel({label: 'Venise', labelEn: 'Venice'}), 'Venice'); fr(); done();
});
test('écrans : textes et attributs traduits, espaces gardés, rien en français', async () => {
  const e = await setup(); const h = '<p title="Plein écran"> Démarrer\n </p><b>Inconnu</b><i> </i><input placeholder="Balade en forêt">';
  fr(); assert.equal(trHtml(h), h); trShell(); assert.equal(e.doc.body.innerHTML, '');
  en(); assert.equal(trHtml(h), '<p title="Full screen"> Start\n </p><b>Inconnu</b><i> </i><input placeholder="Forest walk">');
  e.doc.body.innerHTML = '<button>Annuler</button>'; document.title = 'Treadtrek : randonnées réelles sur ton tapis de marche'; trShell();
  assert.equal(e.doc.body.innerHTML, '<button>Cancel</button>'); assert.equal(document.title, 'Treadtrek: real hikes on your treadmill'); fr(); done();
});

// textes qui restent tels quels dans toutes les langues : noms propres, sigles, liens, lieux des parcours d'exemple
const SAME = /^(Treadtrek|OK|FTMS|0xFFF0|Visorando|IGN Rando|Wikiloc|Komoot|AllTrails|gpx\.studio|OpenRunner|https:\/\/youtu\.be\/…|km\/h|0 m|0,00 km|–|[\d\s:.,]+|Français|English|Deutsch|Español)$/;
const PLACES = /^(Vidauban|Le Cannet|De L'Avelan|Cantal)/;
const segments = h => [...h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').matchAll(/(?:aria-label|placeholder|title|alt)="([^"]+)"|>([^<]+)</g)]
  .map(m => (m[1] ?? m[2]).trim().replace(/\s+/g, ' ')).filter(s => /[A-Za-zÀ-ÿ]/.test(s) && !SAME.test(s) && !PLACES.test(s));
// textes écrits directement dans le 1er argument de t(…) ou tr(…), y compris les deux branches d'un « a ? 'x' : 'y' »
// (pas ceux des valeurs {…} ni des appels imbriqués, vérifiés à leur propre t)
function keys(src) {
  const out = [];
  for (const m of src.matchAll(/(?<![\w.$])tr?\(/g)) {
    let i = m.index + m[0].length, par = 1, br = 0;
    for (; i < src.length && par; i++) {
      const c = src[i];
      if (c === "'") { let j = i + 1, s = ''; for (; src[j] !== "'"; j++) s += src[j] === '\\' ? src[++j] : src[j]; if (par === 1 && !br) out.push(s); i = j; }
      else if (c === '(') par++; else if (c === ')') par--; else if (c === '{') br++; else if (c === '}') br--;
      else if (c === ',' && par === 1 && !br) break;
    }
  }
  return out;
}
test('dictionnaire anglais complet : chaque texte des écrans et chaque t(\'…\') du code a sa traduction', () => {
  const app = readFileSync('app.html', 'utf8'), shell = app.match(/<title>[^<]*<\/title>/)[0] + app.replace(/^[\s\S]*?<body[^>]*>/, '');   // titre de l'onglet compris
  const html = [shell, ...readdirSync('views').map(f => readFileSync('views/' + f, 'utf8'))].flatMap(segments);
  const code = readdirSync('src', {recursive: true}).filter(f => f.endsWith('.js') && !f.startsWith('lang')).flatMap(f => keys(readFileSync('src/' + f, 'utf8')));
  const tables = [...RECS.flatMap(r => [r[1], r[3]]), 'FTMS (standard)', 'Propriétaire 0xFFF0 (expérimental)', 'Simulateur', ...[...PARCOURS(), ...BASIC()].flatMap(p => [p.name, ...p.steps.map(s => s.say).filter(Boolean)]),
    ...Object.values(SAY).flat(), ...Object.values(GEN_N), ...LVL_N, ...Object.values(PLANS).flatMap(P => [P.n, P.d]), ...NEWS.flatMap(n => n[1]), ...Object.values(THEMES).map(th => th.n), ...Object.values(ZONES).map(z => z[2])];   // traduits à l'affichage : t(l), t(th.n), t(z[2])
  const all = [...new Set([...html, ...code, ...tables])], missing = all.filter(k => !(k in EN));
  assert.deepEqual(missing, [], 'à traduire en anglais');
  // allemand et espagnol : tout aussi, sauf les anciens « Quoi de neuf » (affichés en anglais)
  const news = new Set(NEWS.flatMap(n => n[1]).map(s => s.replace(/\s+/g, ' ')));
  for (const [l, D] of [['allemand', DE], ['espagnol', ES]]) {
    assert.deepEqual(all.filter(k => !(k in D) && !news.has(k)), [], 'à traduire en ' + l);
    for (const [k, v] of Object.entries(D)) assert.deepEqual(v.match(/\{\w+\}/g)?.sort(), k.match(/\{\w+\}/g)?.sort(), 'valeurs {…} différentes (' + l + ') : ' + k);
  }
  for (const [k, v] of Object.entries(EN)) assert.deepEqual(v.match(/\{\w+\}/g)?.sort(), k.match(/\{\w+\}/g)?.sort(), 'valeurs {…} différentes : ' + k);
});
test('parcours enregistrés : textes connus redonnés dans la langue de l\'appli, dans les deux sens ; textes perso intacts', async () => {
  await setup(); const p = () => ({name: 'Montée au col', steps: [{say: 'Retour au calme.'}, {say: ''}, {say: 'Mon texte'}]}); const a = p();
  en(); relang([a]); assert.equal(a.name, 'Climb to the pass'); assert.deepEqual(a.steps.map(s => s.say), ['Cool-down.', '', 'Mon texte']);
  fr(); relang([a]); assert.deepEqual(a, p()); assert.equal(retr(undefined), undefined); done();
});
