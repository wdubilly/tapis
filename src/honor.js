// Tapis sans Bluetooth (connection.js, startSim(true)) : sans ceinture cardio pour prouver l'effort, la séance ne fait gagner ni XP ni
// ville (r.sim). Le bilan propose alors « J'ai bien marché sur mon tapis » : sur la parole de l'utilisateur, elle compte (r.honor), et
// une ville gagnée est annoncée.
import { $ } from './dom.js';
import { t } from './i18n.js';
import { ctx, saveHist } from './store.js';
import { ORDER, unlocked } from './unlock.js';
import { VILLES } from './villes.js';
import { V } from './voice.js';

/** Le bouton du bilan, pour la séance `r` d'un tapis sans Bluetooth qui ne compte pas encore. */
export const honorHtml = r => r?.manual && r.sim ? '<div class="note" id="honor">' + t('Tapis sans Bluetooth : cette séance ne compte pas encore pour ton niveau et tes villes.') +
  ' <button class="pri" id="bhonor">' + t('J\'ai bien marché sur mon tapis') + '</button></div>' : '';
export function bindHonor() {
  const b = $('bhonor'); if (!b) return;
  b.onclick = () => {
    const r = ctx.hist[0], had = unlocked(); delete r.sim; r.honor = true; saveHist();
    const won = ORDER().filter(id => !had.has(id) && unlocked().has(id)).map(id => VILLES().find(v => v[0] === id)[1]);
    $('honor').textContent = t('Merci ! Séance comptée pour ton niveau et tes villes.') + (won.length ? ' ' + t('Nouvelle ville gagnée : {v} !', {v: won.join(', ')}) : '');
    if (won.length) V.say(t('Nouvelle ville gagnée : {v} !', {v: won.join(', ')}));
  };
}
