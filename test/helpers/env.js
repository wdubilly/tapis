// Installe un navigateur factice dans l'environnement global, à refaire avant chaque test.
import { makeDocument } from './dom.js';
import { AudioCtx, FakeAudio, Utter, makeSpeech, makeIdb } from './media.js';
import { parseXml } from './xml.js';

const def = (k, v) => Object.defineProperty(globalThis, k, {value: v, configurable: true, writable: true});
export function installEnv(o = {}) {
  const doc = makeDocument(), data = new Map(), win = {};
  const storage = {data, getItem: k => data.has(k) ? data.get(k) : null, removeItem: k => data.delete(k),
    setItem: (k, v) => { if (o.quota) throw new Error('quota'); data.set(k, String(v)); }};
  const nav = {userAgent: o.ua ?? 'Chrome', vibrations: [], vibrate(n) { this.vibrations.push(n); }, locks: [],
    storage: {persist: async () => true}, wakeLock: {request: async () => ({released: false, release: async function () { this.released = true; }})},
    clipboard: {text: '', writeText: async function (t) { if (o.clipFail) throw new Error('refusé'); nav.clipboard.text = t; }},
    canShare: () => true, share: async () => {}};
  if (o.bluetooth !== false) nav.bluetooth = o.bluetooth ?? {requestDevice: async () => { throw new Error('Aucun appareil'); }};
  const speech = makeSpeech(o.voices ?? []);
  const idb = makeIdb(o.idb);
  AudioCtx.fail = false; FakeAudio.rejectPlay = false;
  const loc = {protocol: 'https:', hash: o.hash ?? '', reloads: 0, reload() { this.reloads++; }};
  // historique simulé : pile des entrées précédentes ; back() revient à la précédente et prévient la page (popstate)
  const hist = {calls: [], state: null, stack: [], pushState(s, t, u) { hist.calls.push(['push', u]); hist.stack.push([hist.state, loc.hash]); hist.state = s; loc.hash = u; },
    replaceState(s, t, u) { hist.calls.push(['replace', u]); hist.state = s; loc.hash = u; },
    back() { hist.calls.push(['back']); [hist.state, loc.hash] = hist.stack.pop() ?? [null, '']; for (const f of win.popstate || []) f(); }};
  const session = new Map(), sess = {getItem: k => session.has(k) ? session.get(k) : null, removeItem: k => session.delete(k), setItem: (k, v) => { if (o.quota) throw new Error('quota'); session.set(k, String(v)); }};
  const orient = {locked: [], unlocked: 0, unlock() { orient.unlocked++; }, lock: async function (x) { orient.locked.push(x); }};
  def('window', globalThis); def('document', doc); def('localStorage', storage); def('navigator', nav); def('location', loc); def('history', hist); def('sessionStorage', sess);
  def('screen', {orientation: orient}); def('matchMedia', o.coarse ? q => ({matches: !q.includes('landscape') || !!o.land}) : undefined); def('AudioContext', AudioCtx); def('Audio', FakeAudio); def('SpeechSynthesisUtterance', Utter);
  if (o.speech !== false) def('speechSynthesis', speech); else delete globalThis.speechSynthesis;
  def('indexedDB', idb); def('scrollTo', () => {});
  def('addEventListener', (t, f) => (win[t] ||= []).push(f));
  def('DOMParser', class { parseFromString(t) { return parseXml(t); } });
  def('ResizeObserver', class { constructor(f) { this.f = f; ResizeObserver.last = this; } observe() {} });
  def('fetch', async u => ({ok: true, text: async () => '<p>' + u + '</p>'}));
  def('caches', undefined);
  return {doc, storage, sess, nav, speech, idb, loc, hist, orient, win, el: id => doc.getElementById(id)};
}
