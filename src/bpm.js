// Détection du tempo d'un morceau.
import { log } from './log.js';

// tempo d'un morceau : enveloppe d'énergie (attaques) puis autocorrélation entre 60 et 180 BPM
export async function detectBpm(file) {
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  let tempo = 0;
  try {
    const buf = await ac.decodeAudioData(await file.arrayBuffer());
    const d = buf.getChannelData(0), sr = buf.sampleRate, hop = 512, fr = sr / hop;
    const a = Math.floor(Math.min(buf.duration * .25, 30) * sr), z = Math.min(d.length, a + 60 * sr), env = [];
    let prev = 0;
    for (let i = a; i + hop < z; i += hop) { let e = 0; for (let j = i; j < i + hop; j++) e += d[j] * d[j]; e = Math.sqrt(e / hop); env.push(Math.max(0, e - prev)); prev = e; }
    let best = 0, bpm = 0;
    for (let b = 60; b <= 180; b += .5) {
      const lag = fr * 60 / b, L = Math.floor(lag), f = lag - L; let s = 0;
      for (let i = 0; i + L + 1 < env.length; i++) s += env[i] * (env[i + L] * (1 - f) + env[i + L + 1] * f);
      s *= 1 - Math.abs(b - 115) / 400;
      if (s > best) { best = s; bpm = b; }
    }
    while (bpm && bpm < 80) bpm *= 2; while (bpm > 160) bpm /= 2;
    tempo = Math.round(bpm);
  } catch (e) { log('Tempo non détecté :', e.message); } finally { ac.close?.(); }
  return tempo;
}
