// Coach vocal (synthèse vocale du navigateur).
import { L } from './i18n.js';
import { set } from './store.js';
import { M } from './music.js';
import { Vd } from './video.js';

export const V = {
  ok: false, onSay: null,
  voices() { return this.ok ? speechSynthesis.getVoices() : []; },
  // voix choisie, sinon une voix de la langue et du pays de l'appli, sinon de la langue
  pick() { const vs = this.voices(), loc = L.loc.replace('_', '-').toLowerCase(), norm = v => v.lang.replace('_', '-').toLowerCase();
    return vs.find(v => v.name === set.voiceName) || vs.find(v => norm(v) === loc) || vs.find(v => norm(v).startsWith(L.lang)); },
  // now : coupe ce qui se dit (un changement d'étape) ; info : une remarque (montée, cœur) qui se tait si le coach parle déjà, pour que la
  // voix ne prenne pas de retard sur le tapis
  say(txt, now, info) {
    if (!set.voice || !this.ok || !txt || info && (speechSynthesis.speaking || speechSynthesis.pending)) return;
    if (now) speechSynthesis.cancel();
    this.onSay?.(txt);   // le mode débogage (debug.js) le note au journal
    const u = new SpeechSynthesisUtterance(txt); u.lang = L.loc; u.rate = set.rate; u.pitch = set.pitch;   // plus grave ou plus aigu : le navigateur ne dit pas si une voix est d'homme ou de femme
    const v = this.pick(); if (v) u.voice = v;
    const duck = on => { M.duck(on); Vd.duck(on); };   // comme un DJ : musique et vidéo baissent pendant que le coach parle
    u.onstart = () => duck(true); u.onend = u.onerror = () => duck(false);
    speechSynthesis.speak(u);
  },
  // iOS n'autorise la voix qu'après un geste : on "réveille" la synthèse au premier appui
  prime() { if (this.ok && set.voice) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } },
};
export const initVoice = () => { V.ok = 'speechSynthesis' in window; };
