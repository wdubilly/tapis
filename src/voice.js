// Coach vocal (synthèse vocale du navigateur).
import { set } from './store.js';
import { M } from './music.js';

export const V = {
  ok: false,
  voices() { return this.ok ? speechSynthesis.getVoices() : []; },
  pick() { const vs = this.voices(); return vs.find(v => v.name === set.voiceName) || vs.find(v => /^fr[-_]FR/i.test(v.lang)) || vs.find(v => /^fr/i.test(v.lang)); },
  say(txt, now) {
    if (!set.voice || !this.ok || !txt) return;
    if (now) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(txt); u.lang = 'fr-FR'; u.rate = set.rate;
    const v = this.pick(); if (v) u.voice = v;
    u.onstart = () => M.duck(true); u.onend = u.onerror = () => M.duck(false);   // baisse la musique pendant que le coach parle
    speechSynthesis.speak(u);
  },
  // iOS n'autorise la voix qu'après un geste : on "réveille" la synthèse au premier appui
  prime() { if (this.ok && set.voice) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } },
};
export const initVoice = () => { V.ok = 'speechSynthesis' in window; };
