import test from 'node:test';
import { avatarWalk } from '../src/avatar.js';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { Ct } from '../src/cityview.js';
import { bindCity } from '../src/bind-city.js';
import { Vd } from '../src/video.js';
import { live } from '../src/live.js';
import { run } from '../src/runstate.js';
import { ctx, set } from '../src/store.js';
import { FTMS } from '../src/ftms.js';
import { ui } from '../src/display.js';
import { L } from '../src/i18n.js';
import { cityName } from '../src/cityview.js';

// faux moteur 3D : enregistre les villes ouvertes, les distances et les arrêts
const realOpen = Ct.open;
const opened = [];
const walker = city => { const w = {city, at: [], stopped: 0, walk: d => w.at.push(d), views: [], view: (v, sx) => w.views.push([v, sx]), stop: () => { w.stopped++; },
  map: {path: 'M0 0L10 10', streets: 'M0 5L10 5', lengthM: 1000, at: d => ({x: d / 10, y: 5, street: d > 100 ? 'Rue Haute' : ''})}}; opened.push(w); return w; };
const engine = {startWalk: async (box, city, opts) => Object.assign(walker(city), {opts})};
const prog = (o = {}) => ({id: 'v1', name: 'Souk', theme: 'ville', city: 'doha-souq-waqif', steps: [{d: 300, s: 3.5, i: 0, say: ''}, {d: 600, s: 4.5, i: 0, say: ''}], ...o});
const init = async () => { const e = await setup(); opened.length = 0; Object.assign(Ct, {p: null, walk: null, open: async () => engine}); return e; };

test('parcours de ville : la ville 3D prend le cadre de la séance, puis avance de la distance marchée', async () => {
  const e = await init(); Vd.load(prog());
  assert.equal(e.el('citybox').hidden, false); assert.equal(e.el('vwrap').hidden, false); assert.equal(e.el('scnWrap').hidden, true);
  assert.equal(e.el('citymsg').hidden, false); assert.equal(e.el('citymsg').textContent, 'Chargement de la ville…');
  assert.equal(e.el('cname').hidden, false); assert.equal(e.el('cmapn').textContent, 'Doha, souk Waqif');   // le nom de la ville, puis la rue où l'on marche
  Ct.sync(.5); await flush(); await flush();
  assert.equal(e.el('cmapd').getAttribute('cx'), '0.0');   // avant le premier pas : le point au départ
  assert.equal(opened.length, 1); assert.equal(opened[0].city, 'doha-souq-waqif'); assert.equal(e.el('citymsg').hidden, true);
  Ct.sync(.25); assert.deepEqual(opened[0].at, [250]);
  // la carte de la boucle : tracé posé, point à la position atteinte, nom de la rue où l'on marche
  assert.equal(e.el('cmap').hidden, false); assert.equal(e.el('cmapp').getAttribute('d'), 'M0 0L10 10'); assert.equal(e.el('cmapr').getAttribute('d'), 'M0 5L10 5');
  assert.equal(e.el('cmapd').getAttribute('cx'), '25.0'); assert.equal(e.el('cmaps').textContent, 'Rue Haute');
  assert.equal(e.el('cmapw').getAttribute('d'), 'M0 0L10 10'); assert.equal(e.el('cmapw').style.strokeDasharray, '25.0 101.0');   // un quart de la boucle parcouru
  Ct.sync(1.1); assert.equal(e.el('cmapw').style.strokeDasharray, '10.0 101.0'); Ct.walk.map.lengthM = 0; Ct.sync(.3); assert.equal(e.el('cmapw').style.strokeDasharray, '0.0 101.0');   // deuxième tour ; longueur inconnue
  Vd.load(prog({id: 'copie'})); assert.equal(opened.length, 1);   // même ville (la séance travaille sur une copie) : rien n'est rechargé
  Vd.load(prog({city: 'rome'})); await flush(); await flush(); assert.equal(opened[0].stopped, 1); assert.equal(opened[1].city, 'rome');
  Vd.load({id: 'x', name: 'Plat', steps: [{d: 60, s: 4, i: 0}]}); assert.equal(opened[1].stopped, 1); assert.equal(Ct.p, null);
  assert.equal(e.el('cname').hidden, true); assert.equal(e.el('cmapn').textContent, '');
  assert.equal(e.el('citybox').hidden, true); assert.equal(e.el('vwrap').hidden, true); done();
});
test('ville changée pendant le chargement : la ville arrivée trop tard est arrêtée aussitôt', async () => {
  await init(); Ct.load(prog()); Ct.load(null); await flush(); await flush();
  assert.equal(opened[0].stopped, 1); assert.equal(Ct.walk, null); done();
});
test('moteur 3D introuvable (hors ligne, WebGL absent) : retour à l\'illustration, sauf si autre chose occupe le cadre', async () => {
  const e = await init(); Ct.open = async () => { throw new Error('hors ligne'); };
  e.el('vid').hidden = e.el('ytbox').hidden = e.el('mapbox').hidden = true; Vd.load(prog()); await flush(); await flush();
  assert.equal(Ct.p, null); assert.equal(e.el('citybox').hidden, true); assert.equal(e.el('vwrap').hidden, true); assert.equal(e.el('scnWrap').hidden, false); assert.equal(e.el('cname').hidden, true);
  e.el('vwrap').hidden = false; e.el('mapbox').hidden = false; Ct.fail(); assert.equal(e.el('vwrap').hidden, false);
  Ct.load(prog()); Ct.load(null); await flush(); await flush(); assert.equal(e.el('vwrap').hidden, false); done();   // échec d'une ville déjà quittée : ignoré
});
test('réglages de la ville : transmis au moteur ; changés pendant la séance (Réglages ou panneau ⚙ du lecteur), la ville est refaite', async () => {
  const e = await init(); bindCity(); assert.equal(e.el('cvq').value, 'equilibre'); assert.equal(e.el('rcq').value, 'equilibre');
  e.el('cvw').onchange({target: {value: 'pluie'}}); assert.equal(opened.length, 0); assert.equal(e.el('rcw').value, 'pluie');   // aucune ville ouverte : rien à refaire
  Ct.load(prog()); await flush(); await flush(); assert.deepEqual(opened[0].opts, {quality: 'equilibre', light: 'reel', rain: true, view: 'drwil', sex: '', avatar: avatarWalk()});
  e.el('rcl').onchange({target: {value: 'nuit'}}); await flush(); await flush(); assert.equal(opened[0].stopped, 1); assert.equal(opened[1].opts.light, 'nuit'); assert.equal(e.el('cvl').value, 'nuit');
  assert.match(e.storage.getItem('tapis.settings.v1'), /"cityL":"nuit"/);
  // la vue (à hauteur d'yeux / avec un personnage) change sans recharger la ville, dans Réglages comme dans le panneau
  const n = opened.length; e.el('rcv').onchange({target: {value: 'auto'}}); assert.equal(opened.length, n); assert.deepEqual(opened.at(-1).views, [['auto', '']]); assert.equal(e.el('cvv').value, 'auto'); assert.match(e.storage.getItem('tapis.settings.v1'), /"cityV":"auto"/);
  e.el('cvv').onchange({target: {value: 'moi'}}); assert.deepEqual(opened.at(-1).views, [['auto', ''], ['moi', '']]); assert.equal(e.el('rcv').value, 'moi');
  // avec qui on marche : seul, un personnage selon le profil, drwil, Ley ou le chien, sans recharger la ville
  for (const who of ['ley', 'chien', 'drwil']) { e.el('rcv').onchange({target: {value: who}}); assert.deepEqual(opened.at(-1).views.at(-1), [who, '']); assert.equal(e.el('cvv').value, who); }
  assert.match(e.storage.getItem('tapis.settings.v1'), /"cityV":"drwil"/);
  e.el('cpanel').hidden = true; e.el('cset').onclick(); assert.equal(e.el('cpanel').hidden, false); assert.deepEqual(e.el('cpx').calls.at(-1), ['focus']); e.el('cset').onclick(); assert.equal(e.el('cpanel').hidden, true); assert.deepEqual(e.el('cset').calls.at(-1), ['focus']);
  e.el('cset').onclick(); e.el('cpx').onclick(); assert.equal(e.el('cpanel').hidden, true); Ct.load(null); done();
});
test('affichage de la séance : la ville suit la distance tirée de la vitesse, même quand le tapis envoie son compteur', async () => {
  const e = await init(); ctx.progs = [prog()]; e.el('psel').value = 'v1'; Ct.load(prog()); await flush(); await flush();
  run.dist = .3; ui(); assert.equal(opened[0].at.at(-1), 300);
  ctx.dev = FTMS; live.dist = 1.2; run.on = true; ui(); assert.equal(opened[0].at.at(-1), 300);   // compteur du tapis par paliers ou en retard : ignoré
  run.on = false; ctx.dev = null; live.dist = null; run.dist = 0; done();
});
test('le vrai moteur 3D (ville/js/walk.js) se charge à la demande et ouvre une ville', async () => {
  assert.equal(typeof (await realOpen()).startWalk, 'function');
});
test('vue de la ville : choisie sans ville ouverte, elle est gardée et transmise à la prochaine', async () => {
  const e = await init(); bindCity(); e.el('cvv').onchange({target: {value: 'chien'}}); assert.equal(opened.length, 0); Ct.load(prog()); await flush(); await flush(); assert.equal(opened[0].opts.view, 'chien'); Ct.load(null); done();
});
test('ancien choix « perso » : devient « un personnage selon le profil »', async () => {
  const e = await init(); set.cityV = 'perso'; bindCity(); assert.equal(set.cityV, 'auto'); assert.equal(e.el('cvv').value, 'auto'); set.cityV = 'moi'; done();
});
test('nom de la ville : dans la langue de l\'appli, ou le nom du parcours pour une ville absente du catalogue', () => {
  assert.equal(cityName(prog({city: 'manhattan'})), 'New York, Midtown');
  L.lang = 'en'; assert.equal(cityName(prog()), 'Doha, Souq Waqif'); L.lang = 'fr';
  assert.equal(cityName(prog({city: 'atlantide'})), 'Souk');
});
