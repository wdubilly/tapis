// Réglages du coach vocal.
import { $ } from './dom.js';
import { esc, phrase } from './format.js';
import { saveSet, set } from './store.js';
import { V } from './voice.js';

export const fillVoices = () => {
  const vs = V.voices(), fr = vs.filter(v => /^fr/i.test(v.lang)), list = fr.length ? fr : vs;
  $('vname').innerHTML = '<option value="">Automatique (français)</option>' + list.map(v => '<option value="' + esc(v.name) + '">' + esc(v.name + ' · ' + v.lang) + '</option>').join('');
  $('vname').value = list.some(v => v.name === set.voiceName) ? set.voiceName : '';
};
export function bindVoice() {
  $('von').checked = set.voice; $('vrate').value = set.rate;
  if (V.ok) { fillVoices(); speechSynthesis.addEventListener?.('voiceschanged', fillVoices); }
  else { $('vnote').textContent = 'Ce navigateur ne propose pas de synthèse vocale.'; $('von').disabled = $('vtest').disabled = true; }
  $('von').onchange = e => { set.voice = e.target.checked; saveSet(); };
  $('vname').onchange = e => { set.voiceName = e.target.value; saveSet(); };
  $('vrate').onchange = e => { set.rate = +e.target.value; saveSet(); };
  $('vtest').onclick = () => { const was = set.voice; set.voice = true; V.say('Bonjour ! Prêt pour la montée au col ? ' + phrase(4.5, 8) + '.', true); set.voice = was; };
}
