import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { NEWS, OLDNEWS, newsBadge, renderHistory, unseen } from '../src/news.js';
import { OLD } from '../src/news-old.js';
import { showReg } from '../src/regnav.js';
import { APP_V } from '../src/config.js';
import { L } from '../src/i18n.js';
import { ctx, set } from '../src/store.js';

test('nouveautés : la version la plus récente de la liste est celle de l\'appli', () => {
  assert.equal(NEWS[0][0], APP_V); assert.ok(NEWS.every(([v, items]) => /^\d+\.\d+\.\d+$/.test(v) && items.length));
});
test('nouveautés : rien à la toute première ouverture, la version est retenue sans pastille', async () => {
  const e = await setup(); set.seenV = undefined; ctx.hist = []; assert.deepEqual(unseen(), []);
  assert.equal(newsBadge(), false); assert.equal(e.el('bset').classList.contains('fresh'), false); assert.equal(set.seenV, APP_V); done();
});
test('nouveautés : après une mise à jour, pastille sur ⚙ et « Nouveautés » sur la ligne À propos, jusqu\'à ouvrir la page', async () => {
  const e = await setup(); set.seenV = NEWS[1][0];
  assert.equal(newsBadge(), true); assert.equal(e.el('bset').classList.contains('fresh'), true); assert.equal(set.seenV, NEWS[1][0]);
  showReg(''); assert.equal(e.el('rs-apropos').textContent, 'Nouveautés de la version ' + APP_V); assert.equal(e.el('rowapropos').classList.contains('fresh'), true);
  showReg('apropos'); assert.equal(set.seenV, APP_V); assert.equal(e.el('rowapropos').classList.contains('fresh'), false); assert.equal(e.el('bset').classList.contains('fresh'), false);
  showReg(''); assert.match(e.el('rs-apropos').textContent, /^Version .* · mentions légales$/); assert.equal(newsBadge(), false); done();
});
test('historique des versions : toutes, la dernière dépliée, en anglais aussi', async () => {
  const e = await setup(); ctx.hist = [{at: 1}]; set.seenV = undefined; assert.equal(unseen().length, Math.min(3, NEWS.length));
  await renderHistory(); const h = e.el('vhist').innerHTML;
  assert.equal((h.match(/<details/g) || []).length, NEWS.length + OLD.length, 'anciennes versions chargées à l\'ouverture'); assert.match(h, new RegExp('^<details open><summary>Version ' + APP_V.replaceAll('.', '\\.')));
  L.lang = 'en'; await renderHistory(); assert.match(e.el('vhist').innerHTML, /Version /); L.lang = 'fr'; const ld = OLDNEWS.load; OLDNEWS.load = () => Promise.reject(new Error('hors ligne')); await renderHistory();
  assert.equal((e.el('vhist').innerHTML.match(/<details/g) || []).length, NEWS.length, 'sans réseau : les récentes'); OLDNEWS.load = ld;
  ctx.hist = []; set.seenV = APP_V; done();
});
