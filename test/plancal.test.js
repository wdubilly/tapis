import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';
import { calClick, calHtml, calOf, defDays, firstDate, gcal, ics, rule, calDay } from '../src/plancal.js';
import { PLANS } from '../src/plans.js';
import { ctx, load } from '../src/store.js';

const MON = new Date(2027, 0, 4, 12, 0).getTime();   // lundi 4 janvier 2027, midi (heure locale)
const plan = (o = {}) => ({id: 'perte', start: new Date(2027, 0, 4).getTime(), done: [], ...o});
test('jours proposés selon le nombre de séances, choix gardé dans le plan', () => {
  assert.deepEqual(defDays(3), [0, 2, 4]); assert.deepEqual(defDays(4), [0, 1, 3, 5]); assert.deepEqual(defDays(5), [0, 1, 2, 3, 4]);
  assert.deepEqual(calOf(plan(), 4), {days: [0, 1, 3, 5], at: '18:00'}); assert.deepEqual(calOf(plan({cal: {days: [6], at: '07:30'}}), 4), {days: [6], at: '07:30'});
});
test('premier rendez-vous : le prochain jour choisi à l\'heure dite, pas dans le passé', () => {
  assert.equal(firstDate({days: [0], at: '18:00'}, MON).getTime(), new Date(2027, 0, 4, 18, 0).getTime());   // aujourd'hui, plus tard
  assert.equal(firstDate({days: [0], at: '07:00'}, MON).getTime(), new Date(2027, 0, 11, 7, 0).getTime());   // déjà passé : lundi prochain
  assert.equal(firstDate({days: [2, 4], at: '18:30'}, MON).getDate(), 6);
});
test('fichier .ics et lien Google : répétition chaque semaine jusqu\'à la fin du plan, alerte 10 min avant ; sans fin pour l\'Entretien', () => {
  const cal = {days: [0, 2, 4], at: '18:00'}, p = plan();
  assert.equal(rule(cal, p, PLANS.perte), 'FREQ=WEEKLY;BYDAY=MO,WE,FR;UNTIL=20270228T235959'); assert.equal(rule(cal, p, PLANS.entretien), 'FREQ=WEEKLY;BYDAY=MO,WE,FR');
  const f = ics(cal, p, PLANS.perte, MON); assert.match(f, /^BEGIN:VCALENDAR\r\n/); assert.match(f, /DTSTART:20270104T180000\r\n/); assert.match(f, /TRIGGER:-PT10M/); assert.match(f, /SUMMARY:Treadtrek : marche du plan « Perte de poids »/);
  const u = new URL(gcal(cal, p, PLANS.perte, MON)); assert.equal(u.searchParams.get('dates'), '20270104T180000/20270104T184500'); assert.equal(u.searchParams.get('recur'), 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR;UNTIL=20270228T235959');
});
test('sous le plan : jours en pastilles, heure ; Google ouvre le lien, .ics se télécharge ; sans jour, rien', async () => {
  const e = await setup(); ctx.plan = plan(); const h = calHtml(ctx.plan, 3); assert.match(h, /data-cd="0" aria-pressed="true"/); assert.match(h, /data-cd="1" aria-pressed="false"/); assert.match(h, /value="18:00"/);
  e.el('plcalat').value = '07:15'; for (const k of [0, 2, 4, 1, 3]) calDay(ctx.plan, 3, k); assert.deepEqual(ctx.plan.cal, {days: [1, 3], at: '07:15'}); const opened = [];
  assert.equal(calClick({dataset: {calg: '1'}}, ctx.plan, PLANS.perte, u => opened.push(u)), true); assert.deepEqual(ctx.plan.cal, {days: [1, 3], at: '07:15'});
  assert.match(opened[0], /^https:\/\/calendar\.google\.com\/calendar\/render\?/); assert.deepEqual(load('tapis.plan.v1').cal, {days: [1, 3], at: '07:15'});
  e.el('plcalat').value = ''; assert.equal(calClick({dataset: {calics: '1'}}, ctx.plan, PLANS.perte), true); assert.equal(ctx.plan.cal.at, '18:00');
  calDay(ctx.plan, 3, 1); calDay(ctx.plan, 3, 3); assert.equal(calClick({dataset: {calg: '1'}}, ctx.plan, PLANS.perte, u => opened.push(u)), false); assert.equal(opened.length, 1);
  globalThis.window.open = u => opened.push(u); e.el('plcalat').value = ''; calDay(ctx.plan, 3, 2); assert.equal(ctx.plan.cal.at, '18:00'); calClick({dataset: {calg: '1'}}, ctx.plan, PLANS.perte); assert.equal(opened.length, 2); done();
});
