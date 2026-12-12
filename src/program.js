// Calculs sur un parcours : durée, distance, dénivelé, bornes de sécurité.
import { t } from './i18n.js';
import { set } from './store.js';
import { fmt, n1 } from './format.js';
import { dU, dst } from './units.js';

export const clampS = v => Math.min(set.smax, Math.max(set.smin, +v || 0));
export const clampI = v => Math.min(set.imax, Math.max(0, +v || 0));
export const total = p => p.steps.reduce((a, s) => a + s.d, 0);
export const km = p => p.steps.reduce((a, s) => a + s.s * s.d / 3600, 0);
export const rise = s => s.s / 3.6 * s.d * s.i / 100;           // mètres gagnés sur une étape
export const dplus = p => p.steps.reduce((a, s) => a + rise(s), 0);
export const info = p => fmt(total(p)) + ' · ' + n1(dst(km(p))) + ' ' + dU() + ' · ' + t('D+ {m} m', {m: Math.round(dplus(p))});
