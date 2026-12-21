// Rappel de marche (Réglages › Coach et séance), pour qui ne suit pas de plan (le plan a ses propres rappels, plancal.js) :
// une séance de 30 min qui revient chaque semaine aux jours et à l'heure choisis, avec une alerte 5 min avant. Fermée, une appli web
// ne peut pas sonner d'elle-même : l'agenda du téléphone, si. Google Agenda (lien) ou fichier .ics (iPhone, Samsung, Outlook…).
import { $ } from './dom.js';
import { download, esc } from './format.js';
import { L, t } from './i18n.js';
import { APP, RR, firstDate, stamp } from './plancal.js';
import { saveSet, set } from './store.js';

const cal = () => ({days: set.remDays || [0, 2, 4], at: set.remTime || '18:00'});   // 0 = lundi
const title = () => t('Treadtrek : marche sur mon tapis');
const rule = c => 'FREQ=WEEKLY;BYDAY=' + c.days.map(d => RR[d]).join(',');
export function icsOf(c, now = Date.now()) {
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Treadtrek//Rappel//FR', 'BEGIN:VEVENT', 'UID:rappel-' + now + '@treadtrek', 'DTSTAMP:' + stamp(new Date(now)),
    'DTSTART:' + stamp(firstDate(c, now)), 'DURATION:PT30M', 'RRULE:' + rule(c), 'SUMMARY:' + title(), 'URL:' + APP,
    'BEGIN:VALARM', 'TRIGGER:-PT5M', 'ACTION:DISPLAY', 'DESCRIPTION:' + title(), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
export function gcalOf(c, now = Date.now()) {
  const d = firstDate(c, now);
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({action: 'TEMPLATE', text: title(), dates: stamp(d) + '/' + stamp(new Date(d.getTime() + 18e5)),
    recur: 'RRULE:' + rule(c), details: APP});
}
const render = () => {
  const c = cal(), day = k => new Date(2024, 0, 1 + k).toLocaleDateString(L.loc, {weekday: 'short'});
  $('rdays').innerHTML = RR.map((_, k) => '<button type="button" class="day" data-day="' + k + '" aria-pressed="' + c.days.includes(k) + '">' + esc(day(k)) + '</button>').join('');
  $('rtime').value = c.at; $('rgcal').disabled = $('rics').disabled = !c.days.length;
};
export function bindReminder(open = u => window.open(u, '_blank', 'noopener')) {
  render();
  $('rdays').onclick = e => { const b = e.target.closest?.('[data-day]'); if (!b) return; const k = +b.dataset.day, d = cal().days;
    set.remDays = d.includes(k) ? d.filter(x => x !== k) : [...d, k].sort(); saveSet(); render(); };
  $('rtime').onchange = e => { set.remTime = e.target.value || '18:00'; saveSet(); };
  $('rgcal').onclick = () => open(gcalOf(cal()));
  $('rics').onclick = () => download('treadtrek-rappel.ics', icsOf(cal()), 'text/calendar');
}
