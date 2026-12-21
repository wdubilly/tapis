import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { bindReminder, gcalOf, icsOf } from '../src/reminder.js';
import { set } from '../src/store.js';

const MON = new Date(2026, 11, 21, 7, 0).getTime();   // un lundi, 7 h
test('le rendez-vous : 30 min chaque semaine aux jours choisis, le premier au prochain jour choisi, avec une alerte 5 min avant', async () => {
  await setup();
  let ics = icsOf({days: [0, 3], at: '18:30'}, MON);
  assert.match(ics, /DTSTART:20261221T183000\r\n/); assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO,TH\r\n/); assert.match(ics, /DURATION:PT30M/);
  assert.match(ics, /TRIGGER:-PT5M/); assert.match(ics, /SUMMARY:Treadtrek : marche sur mon tapis/); assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.match(icsOf({days: [0, 3], at: '06:00'}, MON), /DTSTART:20261224T060000/, 'heure passée : le jeudi');
  const g = new URL(gcalOf({days: [6], at: '09:05'}, MON)).searchParams;
  assert.equal(g.get('dates'), '20261227T090500/20261227T093500'); assert.equal(g.get('recur'), 'RRULE:FREQ=WEEKLY;BYDAY=SU'); done();
});
test('l\'atelier : jours en pastilles (lundi, mercredi, vendredi d\'office), heure, Google Agenda ou fichier .ics', async () => {
  const e = await setup(); delete set.remDays; delete set.remTime; const opened = []; bindReminder(u => opened.push(u));
  assert.match(e.el('rdays').innerHTML, /data-day="0" aria-pressed="true"/); assert.match(e.el('rdays').innerHTML, /data-day="1" aria-pressed="false"/);
  assert.equal(e.el('rtime').value, '18:00');
  const tap = k => e.el('rdays').onclick({target: {closest: () => ({dataset: {day: String(k)}})}});
  tap(6); tap(0); assert.deepEqual(set.remDays, [2, 4, 6]); tap(1); assert.deepEqual(set.remDays, [1, 2, 4, 6]);
  e.el('rdays').onclick({target: {closest: () => null}}); e.el('rdays').onclick({target: {}});
  for (const k of [1, 2, 4, 6]) tap(k); assert.equal(e.el('rics').disabled, true, 'aucun jour : rien à ajouter'); assert.equal(e.el('rgcal').disabled, true); tap(5);
  e.el('rtime').onchange({target: {value: '07:15'}}); assert.equal(set.remTime, '07:15'); e.el('rtime').onchange({target: {value: ''}}); assert.equal(set.remTime, '18:00');
  e.el('rgcal').onclick(); assert.match(opened[0], /calendar\.google\.com.*BYDAY%3DSA/);
  const clicks = [], real = document.createElement;
  document.createElement = tag => { const el = real.call(document, tag); if (tag === 'a') el.click = () => clicks.push(el.download); return el; };
  e.el('rics').onclick(); document.createElement = real; assert.deepEqual(clicks, ['treadtrek-rappel.ics']);
  const wo = window.open, seen = []; window.open = (...a) => seen.push(a); bindReminder(); e.el('rgcal').onclick(); window.open = wo;
  assert.equal(seen[0][1], '_blank'); assert.equal(seen[0][2], 'noopener'); done();
});
