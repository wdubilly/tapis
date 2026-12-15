// Faux éléments de page pour les tests : les éléments sont créés à la demande, par identifiant.
export class El {
  constructor(id = '', tag = 'div') {
    Object.assign(this, {id, tagName: tag.toUpperCase(), textContent: '', innerHTML: '', value: '', checked: false, hidden: false,
      disabled: false, className: '', style: {}, dataset: {}, attrs: {}, listeners: {}, files: [], clientWidth: 0, clientHeight: 0,
      scrollTop: 0, scrollHeight: 0, nextElementSibling: null, one: {}, all: {}, up: {}, calls: [], paused: true, currentTime: 0,
      playbackRate: 1, src: '', open: false});
    const set = new Set();
    this.classes = set;
    this.classList = {add: c => set.add(c), remove: c => set.delete(c), contains: c => set.has(c),
      toggle: (c, on) => { const v = on ?? !set.has(c); if (v) set.add(c); else set.delete(c); return v; }};
  }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  getTotalLength() { return 100; }   // longueur d'un tracé SVG
  addEventListener(t, f) { (this.listeners[t] ||= []).push(f); }
  emit(t, e = {}) { for (const f of this.listeners[t] || []) f(e); }
  querySelector(s) { return this.one[s] ?? null; }
  querySelectorAll(s) { return this.all[s] ?? []; }
  closest(s) { return this.up[s] ?? null; }
  append(x) { this.calls.push(['append', x]); }
  remove() { this.calls.push(['remove']); }
  click() { this.calls.push(['click']); }
  focus() { this.calls.push(['focus']); }
  showModal() { this.open = true; }
  close() { this.open = false; }
  scrollIntoView(o) { this.calls.push(['scrollIntoView', o]); }
  play() { this.paused = false; return this.playResult ?? Promise.resolve(); }
  pause() { this.paused = true; }
  requestFullscreen() { this.calls.push(['fs']); return this.fsResult ?? Promise.resolve(); }
}

export function makeDocument() {
  const els = new Map(), listeners = {};
  const doc = {els, listeners, one: {}, all: {}, body: new El('body', 'body'), documentElement: new El('html', 'html'), head: new El('head', 'head'),
    fullscreenElement: null, visibilityState: 'visible',
    getElementById: id => { if (!els.has(id)) els.set(id, new El(id)); return els.get(id); },
    createElement: tag => new El('', tag),
    querySelector: s => doc.one[s] ?? null, querySelectorAll: s => doc.all[s] ?? [],
    addEventListener: (t, f) => (listeners[t] ||= []).push(f),
    emit: (t, e = {}) => { for (const f of listeners[t] || []) f(e); },
    exitFullscreen: () => { doc.fullscreenElement = null; return doc.exitResult ?? Promise.resolve(); }};
  return doc;
}
