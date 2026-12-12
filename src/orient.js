// Orientation de l'écran pendant une séance : paysage au démarrage, bouton pour revenir en portrait (et inversement).
// Verrouiller l'orientation exige le plein écran ; réservé aux écrans tactiles (téléphone, tablette).
import { $ } from './dom.js';

export const Orient = {
  mode: null,
  ok() { return !!screen.orientation?.lock && !!window.matchMedia?.('(pointer: coarse)').matches; },
  async lock(mode) {
    try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen(); await screen.orientation.lock(mode); } catch {}
  },
  async start() { if (!this.ok()) return; this.mode = 'landscape'; this.sync(); await this.lock('landscape'); },
  async toggle() { this.mode = this.mode === 'landscape' ? 'portrait' : 'landscape'; this.sync(); await this.lock(this.mode); },
  async stop() {
    if (!this.mode) return; this.mode = null; this.sync();
    try { screen.orientation.unlock(); if (document.fullscreenElement) await document.exitFullscreen(); } catch {}
  },
  sync() {
    for (const id of ['bori', 'vori']) { const b = $(id); b.hidden = !this.mode; b.textContent = this.mode === 'landscape' ? '↻ Portrait' : '↻ Paysage'; }
  },
};
