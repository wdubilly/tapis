// Connexion Bluetooth, reconnexion automatique et simulateur.
import { APP_V } from './config.js';
import { ui } from './display.js';
import { $ } from './dom.js';
import { esc, sleep } from './format.js';
import { FTMS } from './ftms.js';
import { t } from './i18n.js';
import { limitsNote, tighten } from './limits.js';
import { live } from './live.js';
import { log } from './log.js';
import { PROPRIO } from './proprio.js';
import { run } from './runstate.js';
import { pauseRun } from './session.js';
import { SIM } from './sim.js';
import { ctx, load, save } from './store.js';
import { V } from './voice.js';

// La pastille d'état du bandeau est aussi un bouton : son infobulle dit ce qu'un appui fera (connecter, ou voir le tapis).
export const setConn = (state, txt) => { $('cdot').className = 'dot ' + state; $('cstat').textContent = txt;
  $('cstat').title = t(state ? 'Voir le tapis' : 'Connecter le tapis');
  $('bdisc').disabled = !state; $('bconn').disabled = !!state || !navigator.bluetooth; $('bsim').disabled = !!state; };
/** Le tapis connu (première connexion réussie), retrouvé parmi les appareils déjà autorisés ; null sinon ou si le navigateur ne sait pas. */
export async function knownDevice() {
  const k = load('tapis.known', null);
  if (!k || !navigator.bluetooth.getDevices) return null;
  try { return (await navigator.bluetooth.getDevices()).find(d => d.id === k.id) || null; } catch { return null; }
}
async function open(dev) {
  ctx.btDevice = dev;
  log('Appareil :', dev.name || '(sans nom)', '· appli', APP_V, '·', navigator.userAgent);
  dev.addEventListener('gattserverdisconnected', onLost);
  setConn('', t('Connexion…'));
  await attach(true);
  if (ctx.dev) save('tapis.known', {id: dev.id, name: dev.name || ''});   // retenu (s'il est reconnu) : la prochaine fois, pas de nouvelle recherche
}
export async function connect() {
  try {
    // le tapis déjà connu est rejoint sans repasser par la liste ; absent (éteint, hors de portée), on la rouvre
    const known = await knownDevice();
    try { if (!known) throw new Error('inconnu'); await open(known); }
    catch { await open(await navigator.bluetooth.requestDevice({acceptAllDevices: true, optionalServices: [0x1826, 0xfff0, 0x180a, 0x180d]})); }
  } catch (e) { log('Échec :', e.message); setConn('', t('Connecter le tapis'));
    // Annuler le choix de l'appareil n'est pas un échec ; sinon, le tapis est souvent occupé ailleurs (un seul lien à la fois).
    if (e.name !== 'NotFoundError') { $('proto').innerHTML = ''; busyNote(t('Connexion refusée. Le tapis est peut-être déjà connecté à un autre téléphone ou à une autre appli : déconnecte-le là-bas, puis réessaie.')); } }
}
/** Un avertissement ajouté sous le protocole, dans l'onglet Tapis. */
export const busyNote = (msg) => { $('proto').innerHTML += '<div class="note">' + esc(msg) + '</div>'; };
const TAKEN = 'Le tapis est déjà piloté par un autre appareil ou une autre appli (appli du fabricant, Kinomap, Zwift…). Ferme-la pour que Treadtrek puisse régler la vitesse et la pente.';
// (re)branche le pilote sur l'appareil déjà choisi
export async function attach(first) {
  const server = await ctx.btDevice.gatt.connect();
  const ids = (await server.getPrimaryServices()).map(s => s.uuid);
  ctx.svcIds = ids;   // gardés pour le diagnostic
  if (first) {
    ctx.devInfo = {};
    $('svcs').innerHTML = ids.map(u => '<li>' + esc(u) + (u.startsWith('00001826') ? ' : <b>FTMS ✓</b>' : u.startsWith('0000fff0') ? ' : ' + t('propriétaire') : '') + '</li>').join('');
    log('Services :', ids.join(', '));
    try { const di = await server.getPrimaryService(0x180a);   // fabricant, modèle, version : utile pour le diagnostic
      for (const [u, nm] of [[0x2a29, t('Fabricant')], [0x2a24, t('Modèle')], [0x2a26, 'Firmware'], [0x2a27, t('Matériel')]]) try {
        ctx.devInfo[nm] = new TextDecoder().decode(await (await di.getCharacteristic(u)).readValue()).replace(/\0/g, ''); log(nm + ' :', ctx.devInfo[nm]); } catch {}
    } catch {}
  }
  const d = ids.some(u => u.startsWith('00001826')) ? FTMS : ids.some(u => u.startsWith('0000fff0')) ? PROPRIO : null;
  if (!d) { $('proto').innerHTML = '<div class="note">' + t('Aucun protocole connu trouvé. Envoie-moi le journal (bouton plus bas).') + '</div>'; ctx.userDisc = true; ctx.btDevice.gatt.disconnect(); return; }
  // La réponse du tapis peut arriver avant l'affichage du protocole : le refus est retenu, puis affiché après lui.
  ctx.taken = false; d.onRefused = () => { ctx.taken = true; busyNote(t(TAKEN)); };
  await d.init(server); ctx.dev = d;
  $('proto').innerHTML = '<div class="note">' + t('Protocole détecté :') + ' <b>' + esc(t(ctx.dev.name)) + '</b></div>';
  if (ctx.taken) busyNote(t(TAKEN));
  $('proto').innerHTML += limitsNote(d.ranges, tighten(d.ranges));   // limites du tapis : celles de Treadtrek resserrées si plus larges
  setConn('on', ctx.btDevice.name || t('Tapis'));
}
export function onLost() {
  log('Déconnecté'); ctx.dev?.close?.(); ctx.dev = null; live.speed = live.incline = live.dist = null;
  const wasRunning = run.on && !run.paused;
  if (wasRunning) { pauseRun(true); lostMsg(t('Connexion au tapis perdue. La séance est en pause. Reconnexion automatique en cours…'));
    V.say(t('Attention, connexion au tapis perdue. Je tente de me reconnecter.'), true); }
  if (ctx.userDisc || !ctx.btDevice) { ctx.userDisc = false; setConn('', t('Connecter le tapis')); return; }
  reconnect();
}
export const lostMsg = t => { $('lost').textContent = t; $('lost').hidden = !t; };
// jusqu'à 8 essais espacés (1, 2, 4, 8, 10… s). Le tapis ne redémarre jamais seul : il faut appuyer sur Reprendre.
export async function reconnect() {
  if (ctx.reconnecting) return; ctx.reconnecting = true;
  try {
    for (let k = 0; k < 8 && !ctx.userDisc; k++) {
      setConn('wait', t('Reconnexion… {n}/8', {n: k + 1}));
      await sleep(Math.min(1000 * 2 ** k, 10000));
      if (ctx.userDisc) break;
      try { await attach(false); log('Reconnecté'); if (run.on) { lostMsg('Tapis reconnecté. Appuie sur Reprendre quand tu es prêt.'); V.say('Tapis reconnecté. Appuie sur Reprendre quand tu es prêt.', true); } return; }
      catch (e) { log('Reconnexion, essai ' + (k + 1) + ' :', e.message); }
    }
    setConn('', t('Connecter le tapis'));
    if (run.on) lostMsg(t('Impossible de se reconnecter. Rallume le Bluetooth du tapis puis reconnecte-toi depuis l\'onglet Tapis : la séance reprendra où elle en était.'));
  } finally { ctx.reconnecting = false; ctx.userDisc = false; }
}
export async function startSim() { await SIM.init(); ctx.dev = SIM; setConn('sim', t('Simulateur'));
  $('proto').innerHTML = '<div class="note">' + t('Mode simulateur : aucune commande n\'est envoyée à un vrai tapis.') + '</div>'; }
export function disconnect() { if (ctx.dev === SIM) { SIM.close(); ctx.dev = null; live.speed = live.incline = null; setConn('', t('Connecter le tapis')); ui(); }
  else { ctx.userDisc = true; if (ctx.btDevice?.gatt?.connected) ctx.btDevice.gatt.disconnect(); else if (!ctx.reconnecting) { ctx.userDisc = false; setConn('', t('Connecter le tapis')); } } }
