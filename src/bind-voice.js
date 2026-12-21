// Réglages du coach vocal.
import { $ } from './dom.js';
import { esc, phrase } from './format.js';
import { L, t } from './i18n.js';
import { saveSet, set } from './store.js';
import { V } from './voice.js';

export const fillVoices = () => {
  const vs = V.voices(), mine = vs.filter(v => v.lang.toLowerCase().startsWith(L.lang)), list = mine.length ? mine : vs;   // voix de la langue de l'appli
  $('vname').innerHTML = '<option value="">' + t('Automatique (français)') + '</option>' + list.map(v => '<option value="' + esc(v.name) + '">' + esc(v.name + ' · ' + v.lang) + '</option>').join('');
  $('vname').value = list.some(v => v.name === set.voiceName) ? set.voiceName : '';
};
/** Une phrase d'essai, même si la voix est coupée. */
export const testVoice = () => { const was = set.voice; set.voice = true; V.say(t('Bonjour ! Prêt pour la montée au col ? {etape}.', {etape: phrase(4.5, 8)}), true); set.voice = was; };
/** Timbre de la voix (naturel / plus aigu) : le même réglage dans Réglages et dans le panneau du lecteur. Le « plus grave » (0,7), retiré en 2.4.13,
 * sonnait faux : qui l'avait choisi revient au naturel. */
export const bindPitch = (...ids) => { if (set.pitch < 1) { set.pitch = 1; saveSet(); } const show = () => ids.forEach(i => { $(i).value = String(set.pitch); });
  ids.forEach(i => { $(i).onchange = e => { set.pitch = +e.target.value; saveSet(); show(); }; }); show(); };
export function bindVoice() {
  $('von').checked = set.voice; $('vrate').value = set.rate;
  if (V.ok) { fillVoices(); speechSynthesis.addEventListener?.('voiceschanged', fillVoices); }
  else { $('vnote').textContent = t('Ce navigateur ne propose pas de synthèse vocale.'); $('von').disabled = $('vtest').disabled = $('rtest').disabled = true; }
  $('von').onchange = e => { set.voice = e.target.checked; saveSet(); };
  $('vname').onchange = e => { set.voiceName = e.target.value; saveSet(); };
  $('vrate').onchange = e => { set.rate = +e.target.value; saveSet(); };
  $('vtest').onclick = testVoice; bindPitch('vpitch', 'rpitch'); $('rtest').onclick = testVoice;
}
