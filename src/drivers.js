// Choix du pilote d'un tapis qui ne parle pas FTMS, d'après ses services et son nom Bluetooth (comme QZ).
// Ces pilotes ne sont pas encore validés sur un vrai tapis (exp) : rappel du bouton d'arrêt à la connexion, et le test de
// compatibilité au premier contact les vérifie. Le tapis ne démarre que sur « Démarrer ».
import { DOMYOS, UART } from './domyos.js';
import { LIFESPAN } from './lifespan.js';
import { PAFERS, PAFERS_DRV } from './pafers.js';
import { PROPRIO } from './proprio.js';
import { R2, R2_SVCS } from './walkingpad-r2.js';
import { SOLE } from './sole.js';
import { WALKINGPAD, WP_SVC } from './walkingpad.js';

const std = x => '0000' + x + '-0000-1000-8000-00805f9b34fb';
/** Noms des tapis Sole et apparentés (même service série que Domyos, autre protocole) : début du nom, ou nom exact. */
export const SOLE_START = ['F80', 'F85', 'F89', 'F65', 'F63', 'S77', 'TT8', 'ST90', 'TRX7.5'];
export const SOLE_EXACT = ['SOLE BT', 'SPIRIT BT', 'XTERRA BT', 'FUEL BT', 'TR3.0', 'TR6.45', 'TR6.65', 'CT900', 'F950L-PRO', 'FT500', 'FT520', 'T3'];
export const isSole = name => { const n = (name || '').toUpperCase(); return SOLE_EXACT.includes(n) || SOLE_START.some(p => n.startsWith(p)); };

/** Le pilote d'un tapis d'après ses services et son nom, ou null (tapis seulement reconnu). */
export function driverFor(ids, name) {
  const has = u => ids.includes(u);
  if (has(WP_SVC)) return WALKINGPAD;
  if (R2_SVCS.some(has)) return R2;
  if (has(PAFERS)) return PAFERS_DRV;
  // 0xFFF0 : FitShow le plus souvent, LifeSpan à son nom (autre protocole sur le même service)
  if (has(std('fff0'))) return /^lifespan/i.test(name || '') ? LIFESPAN : PROPRIO;
  if (has(std('ffe0')) || has(std('ae00'))) return PROPRIO;   // FitShow : même protocole, autres services
  if (has(UART)) return isSole(name) ? SOLE : /^domyos/i.test(name || '') ? DOMYOS : null;
  return null;
}
