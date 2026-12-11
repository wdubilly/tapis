// Faux audio, voix et base IndexedDB pour les tests.
const node = () => { const n = {calls: [], frequency: {value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}}, gain: {value: 0, setValueAtTime() {},
  exponentialRampToValueAtTime() {}, setTargetAtTime(v) { n.target = v; }}, connect: x => x, start() {}, stop() {}};
  return n; };
export class AudioCtx {
  constructor() { this.currentTime = 10; this.sampleRate = 1000; this.destination = {}; this.closed = false; }
  createOscillator() { return node(); }
  createGain() { return node(); }
  createBiquadFilter() { return node(); }
  createBuffer(_c, len) { const d = new Float32Array(len); return {getChannelData: () => d}; }
  createBufferSource() { return node(); }
  createMediaElementSource() { return node(); }
  resume() { this.resumed = true; }
  close() { this.closed = true; }
  async decodeAudioData(buf) { if (AudioCtx.fail) throw new Error('décodage impossible'); return AudioCtx.decoded ?? {duration: 4, sampleRate: 1000, getChannelData: () => new Float32Array(4000)}; }
}
export class FakeAudio {
  constructor() { this.paused = true; this.playbackRate = 1; this.src = ''; this.plays = 0; }
  play() { this.paused = false; this.plays++; return FakeAudio.rejectPlay ? Promise.reject(new Error('lecture bloquée')) : Promise.resolve(); }
  pause() { this.paused = true; }
}
export class Utter { constructor(text) { this.text = text; } }
export const makeSpeech = voices => ({spoken: [], cancels: 0, voices, getVoices() { return this.voices; }, speak(u) { this.spoken.push(u); },
  cancel() { this.cancels++; }, l: {}, addEventListener(t, f) { this.l[t] = f; }});
// IndexedDB minimal : une seule base, un seul magasin 'blobs', réponses asynchrones.
export function makeIdb(opts = {}) {
  const data = new Map();
  const store = (t) => ({put: (b, id) => { data.set(id, b); }, delete: id => { data.delete(id); }, get: id => { const q = {result: data.get(id)}; return q; }});
  const db = {transaction: () => { const t = {}; queueMicrotask(() => opts.txError ? (t.error = new Error('transaction'), t.onerror()) : t.oncomplete()); t.objectStore = () => store(t); return t; },
    createObjectStore: () => { db.created = true; }};
  return {data, db, open() { const r = {result: db};
    queueMicrotask(() => { if (opts.openError) { r.error = new Error('ouverture'); r.onerror(); return; } r.onupgradeneeded?.(); r.onsuccess(); });
    return r; }};
}
