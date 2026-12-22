// Démarrage de l'appli.
import { applyUi, bindAppearance } from './appearance.js';
import { bindBackup, bkStat } from './backup.js';
import { bindCity } from './bind-city.js';
import { bindDiag } from './bind-diag.js';
import { bindModes } from './modes.js';
import { bindDevice, checkBluetooth } from './bind-device.js';
import { bindEditor } from './bind-editor.js';
import { bindMedia } from './bind-media.js';
import { bindProfile, fillZones, kcalNote } from './bind-profile.js';
import { bindRun } from './bind-run.js';
import { bindVoice } from './bind-voice.js';
import { setConn } from './connection.js';
import { fillSelect } from './display.js';
import { $ } from './dom.js';
import { bindHistory } from './histview.js';
import { bindHrSensor } from './hrsensor.js';
import { loadLang, pickLang, relang, t, trShell } from './i18n.js';
import { initLog, log } from './log.js';
import { fillMediaSelects } from './mediaview.js';
import { initMusic } from './music.js';
import { bindNav, showView } from './nav.js';
import { bindRegNav } from './regnav.js';
import { adaptPlatform } from './platform.js';
import { renderToday } from './plan.js';
import { bindShare } from './share.js';
import { bindSnapshot, recover } from './snapshot.js';
import { subOf, viewOf } from './router.js';
import { reloadOnUpdate, watchUpdate } from './update.js';
import { ctx, initStore, saveProgs } from './store.js';
import { paceAll } from './gait.js';
import { modernize } from './gpx.js';
import { refit } from './villes.js';
import { forgetPlace } from './resume.js';
import { pickUnits } from './units.js';
import { loadViews, parkViews } from './views.js';
import { initVoice } from './voice.js';
import { initDebug } from './debug.js';
import { bindAvatar } from './bind-avatar.js';
import { bindReminder } from './reminder.js';
import { initMove } from './move.js';
import { bindFeelShare } from './feelshare.js';

// randonnées d'avant : échauffement converti pour se faire sur le sentier ; villes d'avant : la durée de leur boucle (une seule fois, enregistré)
const upgrade = () => { const old = ctx.progs.filter(modernize), fit = ctx.progs.filter(refit); for (const p of [...old, ...fit]) forgetPlace(p.id); if (old.length || fit.length) saveProgs(); };
export async function boot() {
  initStore(); pickLang(); await loadLang(); relang(ctx.progs); upgrade(); paceAll(); pickUnits(); trShell(); applyUi(); await loadViews(); initLog(); initVoice(); initDebug(); initMusic();
  bindNav(); bindRegNav(); bindAppearance(); bindShare(); bindRun(); bindDevice(); bindProfile(); bindHrSensor(); bindVoice(); bindEditor(); bindMedia(); bindBackup(); bindHistory(); bindSnapshot(); bindCity(); bindAvatar(); bindReminder(); initMove(); bindDiag(); bindModes(); bindFeelShare();
  checkBluetooth(); adaptPlatform(); setConn('', t('Connecter le tapis'));
  fillZones(); kcalNote(); bkStat(); fillSelect(); fillMediaSelects(); renderToday(); parkViews(); showView(viewOf(location.hash), true, subOf(location.hash));   // l'onglet de l'adresse (actualisation), sinon Parcours
  navigator.storage?.persist?.();
  if ('serviceWorker' in navigator && location.protocol === 'https:') { navigator.serviceWorker.register('sw.js').then(watchUpdate).catch(e => log('Mode hors ligne indisponible :', e.message)); reloadOnUpdate(); }
  recover();
}
// démarre l'appli ; en cas d'échec de chargement, affiche l'erreur
export const start = () => boot().catch(e => { $('nobt').hidden = false; $('nobt').textContent = t('Chargement impossible :') + ' ' + e.message; });
