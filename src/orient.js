// Orientation de l'écran pendant une séance : on démarre comme on tient le téléphone (portrait), un bouton propose le paysage (et
// inversement) ; la fin de séance ne fait rien basculer : l'orientation choisie reste jusqu'à ce qu'on quitte l'écran Séance (nav.js).
// Verrouiller l'orientation exige le plein écran ; réservé aux écrans tactiles (téléphone, tablette).
import { $ } from './dom.js';

const land = () => !!window.matchMedia?.('(orientation: landscape)').matches;
export const Orient = {
  mode: null,
  ok() { return !!screen.orientation?.lock && !!window.matchMedia?.('(pointer: coarse)').matches; },
  async lock(mode) {
    try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen(); await screen.orientation.lock(mode); } catch {}
  },
  start() { if (!this.ok()) return; this.mode ||= 'portrait'; screen.orientation.onchange = () => this.sync(); this.sync(); },   // rien de verrouillé : le bouton propose le paysage
  async toggle() { this.mode = land() ? 'portrait' : 'landscape'; this.sync(); await this.lock(this.mode); },
  async stop() {
    if (!this.mode) return; this.mode = null; this.sync();
    try { screen.orientation.unlock(); if (document.fullscreenElement) await document.exitFullscreen(); } catch {}
  },
  sync() {
    for (const id of ['bori', 'vori']) { const b = $(id); b.hidden = !this.mode; b.textContent = land() ? '↻ Portrait' : '↻ Paysage'; }
  },
};
