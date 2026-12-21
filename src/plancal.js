// Rappels du plan dans le calendrier du téléphone : fermée, une appli web ne peut pas sonner d'elle-même, le calendrier si.
// Un rendez-vous répété aux jours et à l'heure choisis, jusqu'à la fin du plan, avec une alerte 10 min avant :
// Google Agenda (lien) ou fichier .ics (iPhone, Samsung, Outlook…). Rien n'est envoyé par l'appli.
import { $ } from './dom.js';
import { esc } from './format.js';
import { L, t } from './i18n.js';
import { savePlan } from './store.js';

export const RR = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'], WK = 6048e5, APP = 'https://treadtrek.club/app.html';
/** Jours proposés d'office (0 = lundi) selon le nombre de séances par semaine. */
export const defDays = n => ({4: [0, 1, 3, 5], 5: [0, 1, 2, 3, 4]})[n] || [0, 2, 4];
export const calOf = (plan, n) => plan.cal || {days: defDays(n), at: '18:00'};
const two = v => String(v).padStart(2, '0');
export const stamp = d => d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()) + 'T' + two(d.getHours()) + two(d.getMinutes()) + '00';
/** Premier rendez-vous : le prochain jour choisi, à l'heure choisie, pas avant maintenant. */
export function firstDate({days, at}, now) {
  const [h, m] = at.split(':').map(Number);
  const day = k => { const d = new Date(now); d.setDate(d.getDate() + k); d.setHours(h, m, 0, 0); return d; };
  return day([...Array(8).keys()].find(k => day(k).getTime() > now && days.includes((day(k).getDay() + 6) % 7)));   // au plus une semaine plus tard
}
/** Règle de répétition : chaque semaine aux jours choisis, jusqu'à la fin du plan (sans fin pour l'Entretien). */
export const rule = (cal, plan, P) => 'FREQ=WEEKLY;BYDAY=' + cal.days.map(d => RR[d]).join(',') +
  (P.w === Infinity ? '' : ';UNTIL=' + stamp(new Date(plan.start + P.w * WK - 1)).slice(0, 8) + 'T235959');
const title = P => t('Treadtrek : marche du plan « {p} »', {p: t(P.n)});
export function ics(cal, plan, P, now = Date.now()) {
  const d = firstDate(cal, now);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Treadtrek//Plan//FR', 'BEGIN:VEVENT', 'UID:plan-' + plan.start + '@treadtrek', 'DTSTAMP:' + new Date(now).toISOString().replace(/[-:]|\.\d+/g, ''),
    'DTSTART:' + stamp(d), 'DURATION:PT45M', 'RRULE:' + rule(cal, plan, P), 'SUMMARY:' + title(P), 'URL:' + APP,
    'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', 'DESCRIPTION:' + title(P), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
export function gcal(cal, plan, P, now = Date.now()) {
  const d = firstDate(cal, now), e = new Date(d.getTime() + 45 * 6e4);
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({action: 'TEMPLATE', text: title(P), dates: stamp(d) + '/' + stamp(e), recur: 'RRULE:' + rule(cal, plan, P), details: APP});
}
/** Le choix des jours et de l'heure, sous le plan en cours. */
export function calHtml(plan, n) {
  const c = calOf(plan, n), day = k => new Date(2024, 0, 1 + k).toLocaleDateString(L.loc, {weekday: 'short'});
  return '<div class="plcal"><b>' + esc(t('Rappels dans ton calendrier')) + '</b><div class="row">' +
    '</div><div class="days" role="group" aria-label="' + esc(t('Jours du rappel')) + '">' + RR.map((_, k) => '<button type="button" class="day" data-cd="' + k + '" aria-pressed="' + c.days.includes(k) + '">' + esc(day(k)) + '</button>').join('') +
    '</div><div class="row"><input type="time" id="plcalat" value="' + c.at + '" aria-label="' + esc(t('Heure')) + '"><button data-calg="1">' + esc(t('Google Agenda')) +
    '</button><button data-calics="1">' + esc(t('Autre calendrier (.ics)')) + '</button></div></div>';
}
/** Un jour touché : ajouté ou retiré, gardé dans le plan (l'heure aussi). */
export function calDay(plan, n, k) { const c = calOf(plan, n), d = c.days.includes(k) ? c.days.filter(x => x !== k) : [...c.days, k].sort();
  plan.cal = {days: d, at: $('plcalat').value || c.at}; savePlan(); }
/** Un appui sur l'un des deux boutons : jours et heure gardés dans le plan, puis le calendrier. */
export function calClick(b, plan, P, open = u => window.open(u, '_blank', 'noopener')) {
  const {days} = calOf(plan, P.s(0).length), at = $('plcalat').value || '18:00';
  if (!days.length) return false;
  plan.cal = {days, at}; savePlan();
  if (b.dataset.calg) { open(gcal(plan.cal, plan, P)); return true; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics(plan.cal, plan, P)], {type: 'text/calendar'})); a.download = 'treadtrek-plan.ics'; a.click();
  return true;
}
