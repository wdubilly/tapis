// Séance en cours sauvegardée (reprise après fermeture ou plantage).
import { ask } from './dialog.js';
import { ui } from './display.js';
import { $ } from './dom.js';
import { fmt } from './format.js';
import { t } from './i18n.js';
import { showView } from './nav.js';
import { elapsed, run, stepAt } from './runstate.js';
import { stopRun } from './session.js';
import { ctx, load, save } from './store.js';
import { tick } from './tick.js';

export const SNAP = ['prog', 'dist', 'climb', 'kcal', 'steps', 'samples', 'hrSum', 'hrT', 'hrMax', 'load', 'startAt', 'nextSample', 'nextHrSay', 'zr', 'zone', 'zs', 'zi', 'nextZ', 'nextZSay', 'planKey', 's', 'i', 'off', 'real', 'd0'];
export const snap = () => { if (!run.on) return; run.snapAt = Date.now();
  save('tapis.cur', Object.assign(Object.fromEntries(SNAP.map(k => [k, run[k]])), {acc:elapsed(), said:[...run.said], at:Date.now()})); };
export async function recover() {
  const c = load('tapis.cur', null); if (!c?.prog?.steps?.length) return;
  if (Date.now() - c.at > 12 * 3600e3 || c.acc < 5 || stepAt(c.prog, c.acc) < 0) { localStorage.removeItem('tapis.cur'); return; }
  showView('run');
  Object.assign(run, Object.fromEntries(SNAP.map(k => [k, c[k]])), {on:true, paused:true, acc:c.acc, t0:Date.now(), lastT:Date.now(), said:new Set(c.said || []), idx:stepAt(c.prog, c.acc)}); run.off ||= 0; run.real ||= 0; run.d0 ||= 0;   // sauvegarde d'avant la reprise des parcours
  ui();
  const go = await ask(t('Une séance interrompue a été retrouvée : « {nom} », {d} de marche. La reprendre ?', {nom: c.prog.name, d: fmt(c.acc)}), t('Reprendre'), t('Enregistrer et terminer'));
  if (!go) { stopRun(false); return; }
  ctx.lastStep = null; tick();
  $('stepnow').innerHTML = '<b>' + t('Séance retrouvée, en pause.') + '</b> ' + t('Connecte le tapis (« Connecter le tapis », en haut) si besoin, puis appuie sur Reprendre.');
}
/** Pendant une séance, quitter la page (autre adresse, actualisation) demande confirmation au navigateur. */
export const guard = e => { if (!run.on) return; e.preventDefault(); e.returnValue = ''; };
export function bindSnapshot() {
  addEventListener('pagehide', snap);
  addEventListener('beforeunload', guard);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') snap(); });
}
