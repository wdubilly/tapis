import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { BUILDS, HAIRS, NAME_MAX, SKINS, TOPS, avatarOf, avatarWalk, styleOf } from '../src/avatar.js';
import { AV, avatarPage, bindAvatar, change } from '../src/bind-avatar.js';
import { Ct } from '../src/cityview.js';
import { set } from '../src/store.js';

test('au départ, mon avatar ressemble au personnage du profil, avec le prénom du profil sur le sac', async () => {
  await setup(); delete set.avatar; set.sex = 'f'; set.name = 'Lou';
  assert.equal(avatarOf().cut, 'afro'); assert.equal(avatarOf().beard, false); assert.equal(avatarWalk().name, 'Lou');
  set.sex = ''; assert.equal(avatarOf().cut, 'court'); assert.equal(avatarOf().glasses, true);
  set.avatar = {name: '  Un nom beaucoup trop long  '}; assert.equal(avatarWalk().name.length, NAME_MAX); set.name = ''; delete set.avatar; assert.equal(avatarWalk().name, ''); done();
});
test('la silhouette 3D : nuanciers, col plus sombre, barbe de la couleur des cheveux, coupe et carrure ; une valeur inconnue revient au départ', async () => {
  await setup();
  const s = styleOf({skin: 0, hair: 3, top: 2, bottom: 1, pack: 1, cut: 'long', build: 'costaud', beard: true, glasses: false});
  assert.equal(s.skin, SKINS[0]); assert.equal(s.shirt, TOPS[2]); assert.ok(s.collar < s.shirt); assert.ok(s.beard < HAIRS[3] && s.beard > 0);
  assert.equal(s.cut, 'long'); assert.deepEqual([s.shoulder, s.hip, s.torso], BUILDS.h.costaud); assert.equal(s.glasses, false);
  const u = styleOf({skin: 99, cut: 'crête', build: 'géant'}); assert.equal(u.skin, SKINS[0]); assert.equal(u.cut, 'court'); assert.equal(u.torso, BUILDS.h.moyen[2]); assert.equal(u.beard, null);
  const f = styleOf({gender: 'f', build: 'moyen'}); assert.deepEqual([f.shoulder, f.hip, f.torso], BUILDS.f.moyen); assert.ok(f.shoulder < u.shoulder && f.hip > u.hip); done();
});
test('l\'atelier : chaque retouche est gardée, choisit « Avec mon avatar » et refait l\'aperçu et la ville ouverte', async () => {
  const e = await setup(); delete set.avatar; set.sex = 'h'; set.cityV = 'moi'; bindAvatar();
  assert.match(e.el('av-skin').innerHTML, /data-av="skin" data-i="2"[^>]*aria-pressed="true"/); assert.match(e.el('avcut').innerHTML, /data-v="court" aria-pressed="true">Courts</);
  const made = [], views = [], was = Ct.walk; AV.prev = {set: (st, nm) => made.push([st.cut, nm]), stop() {}}; Ct.walk = {view: (...a) => views.push(a)};
  e.el('avcard').onclick({target: {closest: () => ({dataset: {av: 'hair', i: '4'}})}}); assert.equal(set.avatar.hair, 4); assert.equal(set.cityV, 'avatar'); assert.equal(e.el('cvv').value, 'avatar');
  e.el('avcard').onclick({target: {closest: () => null}}); e.el('avcard').onclick({target: {}});
  e.el('avgen').onchange({target: {value: 'h'}}); e.el('avgen').onchange({target: {value: 'f'}}); assert.equal(set.avatar.gender, 'f'); assert.equal(set.avatar.beard, false); e.el('avcut').onchange({target: {value: 'chauve'}}); e.el('avbuild').onchange({target: {value: 'fin'}});
  e.el('avbeard').onchange({target: {checked: false}}); e.el('avglass').onchange({target: {checked: false}}); e.el('avname').oninput({target: {value: 'Wilfried-le-marcheur'}});
  assert.deepEqual(made.at(-1), ['chauve', 'Wilfried-le-']); assert.equal(views.at(-1)[0], 'avatar'); assert.equal(set.avatar.beard, false); assert.equal(set.avatar.build, 'fin');
  assert.match(e.storage.getItem('tapis.settings.v1'), /"avatar":\{/); Ct.walk = was; AV.prev = null; change('name', ''); done();
});
const REAL = AV.open;
test('l\'aperçu ne tourne que sur sa page ; sans 3D, il se cache', async () => {
  const e = await setup(); assert.equal(typeof (await REAL()).avatarPreview, 'function'); bindAvatar(); let stops = 0; const opened = [];
  AV.open = async () => ({avatarPreview: (cv, st, nm) => { opened.push([cv.id, st.cut, nm]); return {set() {}, stop: () => { stops++; }}; }});
  avatarPage(true); avatarPage(true); await flush(); assert.equal(opened.length, 1); assert.equal(opened[0][0], 'avprev');
  avatarPage(true); await flush(); assert.equal(opened.length, 1, 'déjà là : rien de plus');
  avatarPage(false); assert.equal(stops, 1); assert.equal(AV.prev, null); avatarPage(false);
  avatarPage(true); avatarPage(false); await flush(); assert.equal(opened.length, 1, 'page quittée avant le chargement : pas d\'aperçu');
  AV.open = async () => { throw new Error('pas de WebGL'); }; avatarPage(true); await flush(); await flush(); assert.equal(e.el('avprev').hidden, true);
  avatarPage(false); done();
});
