import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { NEWS, renderNews, unseen } from '../src/news.js';
import { APP_V } from '../src/config.js';
import { L } from '../src/i18n.js';
import { ctx, set } from '../src/store.js';

test('quoi de neuf : la version la plus récente de la liste est celle de l\'appli', () => {
  assert.equal(NEWS[0][0], APP_V); assert.ok(NEWS.every(([v, items]) => /^\d+\.\d+\.\d+$/.test(v) && items.length));
});
test('quoi de neuf : rien à la toute première ouverture, la version est retenue sans encadré', async () => {
  const e = await setup(); set.seenV = undefined; ctx.hist = []; assert.deepEqual(unseen(), []);
  renderNews(); assert.equal(e.el('news').hidden, true); assert.equal(set.seenV, APP_V); renderNews(); assert.equal(set.seenV, APP_V); done();
});
test('quoi de neuf : après une mise à jour, les nouveautés pas encore vues, jusqu\'à ce qu\'on ferme', async () => {
  const e = await setup(); set.seenV = NEWS[1][0]; renderNews(); const h = e.el('news').innerHTML; const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  assert.equal(e.el('news').hidden, false); assert.match(h, new RegExp('Quoi de neuf dans la version ' + APP_V.replaceAll('.', '\\.')));
  assert.match(h, new RegExp(esc(NEWS[0][1][0]))); assert.doesNotMatch(h, new RegExp(esc(NEWS[1][1][0])));   // seulement la version pas encore vue
  e.el('news').onclick({target: {id: 'autre'}}); assert.equal(e.el('news').hidden, false); assert.equal(set.seenV, NEWS[1][0]);
  e.el('news').onclick({target: {id: 'newsok'}}); assert.equal(e.el('news').hidden, true); assert.equal(set.seenV, APP_V);
  renderNews(); assert.equal(e.el('news').hidden, true); done();
});
test('quoi de neuf : ancienne appli (des séances mais aucune version vue), au plus 3 versions, en anglais', async () => {
  const e = await setup(); set.seenV = undefined; ctx.hist = [{at: 1}]; assert.equal(unseen().length, Math.min(3, NEWS.length));
  L.lang = 'en'; renderNews(); assert.match(e.el('news').innerHTML, /What's new in version/); assert.match(e.el('news').innerHTML, /OK, got it/);
  L.lang = 'fr'; ctx.hist = []; set.seenV = APP_V; done();
});
