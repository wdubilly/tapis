// Connexion Bluetooth, reconnexion automatique et simulateur.
import { APP_V } from './config.js';
import { ui } from './display.js';
import { $ } from './dom.js';
import { esc, sleep } from './format.js';
import { ask } from './dialog.js';
import { browserFault, browserHelp } from './browser-help.js';
import { diagnose, report } from './diag.js';
import { FAMILY_SVCS, familyOf } from './families.js';
import { driverFor } from './drivers.js';
import { sendDiag, showResult } from './bind-diag.js';
import { toast } from './toast.js';
import { FTMS } from './ftms.js';
import { t } from './i18n.js';
import { limitsNote, noInclineNote, tighten } from './limits.js';
import { live } from './live.js';
import { log } from './log.js';
import { run } from './runstate.js';
import { pauseRun } from './session.js';
import { SIM } from './sim.js';
import { track } from './usage.js';
import { ctx, load, save, set } from './store.js';
import { V } from './voice.js';

// La pastille d'état du bandeau est aussi un bouton : son infobulle dit ce qu'un appui fera (connecter, ou voir le tapis).
export const setConn = (state, txt) => { $('cdot').className = 'dot ' + state; $('cstat').textContent = txt;
  $('cstat').title = t(state ? 'Voir le tapis' : 'Connecter le tapis');
  $('bdisc').disabled = !state; $('bconn').disabled = !!state || !navigator.bluetooth; $('bsim').disabled = !!state; };
/** Les tapis déjà connectés (5 au plus, le plus récent d'abord) retrouvés parmi les appareils autorisés ; vide si le navigateur ne sait pas. */
export const knownList = () => [load('tapis.known', [])].flat().filter(k => k?.id);
export async function knownDevices() {
  if (!knownList().length || !navigator.bluetooth.getDevices) return [];
  try { const all = await navigator.bluetooth.getDevices(); return knownList().map(k => all.find(d => d.id === k.id)).filter(Boolean); } catch { return []; }
}
/** Délai laissé à un tapis retenu pour répondre : chez soi ou ailleurs, on n'attend jamais sans fin. */
export const KNOWN_WAIT_MS = 10000;
const within = (p, ms) => Promise.race([p, sleep(ms).then(() => { throw new Error('délai dépassé'); })]);
async function open(dev, ms) {
  ctx.btDevice = dev;
  log('Appareil :', dev.name || '(sans nom)', '· appli', APP_V, '·', navigator.userAgent);
  dev.addEventListener('gattserverdisconnected', onLost);
  setConn('', t('Connexion…'));
  await (ms ? within(attach(true), ms) : attach(true));
  // retenu s'il est reconnu, en tête de liste : la prochaine fois, proposé sans nouvelle recherche
  if (!ctx.dev) {   // pas encore piloté : son rapport, une seule fois par tapis, s'il est d'une famille connue
    const done = load('tapis.reported', []);
    if (familyOf(ctx.svcIds) && !done.includes(dev.id) && !(dev.name && done.includes('nom:' + dev.name))) { save('tapis.reported', [...done, dev.id, 'nom:' + dev.name]); firstCheck(dev); }
    return;
  }
  // un même tapis peut revenir sous un autre identifiant (le navigateur en donne un neuf quand l'autorisation n'est pas gardée) :
  // reconnu aussi à son nom, il n'a pas une nouvelle fois son test et son rapport
  const same = k => k.id === dev.id || !!dev.name && k.name === dev.name, first = !knownList().some(same);
  save('tapis.known', [{...knownList().find(same), id: dev.id, name: dev.name || ''}, ...knownList().filter(k => !same(k))].slice(0, 5));
  // premier contact avec ce tapis : son test de compatibilité (lecture seule, le tapis ne bouge pas), retenu avec lui
  if (first) firstCheck(dev);   // premier contact : prêt, bilan, sécurité, pour commencer
  else toast(t('« {n} » connecté, prêt.', {n: dev.name || t('Tapis')}));   // ensuite : un message bref, rien à fermer
}
/** Les règles de sécurité, dites à la première connexion d'un tapis (puis rappelées avant chaque séance). */
export const SAFETY = 'Sécurité :\n• clé de sécurité attachée à tes vêtements ;\n• démarre les pieds sur les bords, puis monte la vitesse peu à peu ;\n• personne autour du tapis (enfants, animaux) ;\n• l\'arrêt d\'urgence du tapis reste prioritaire sur l\'appli.';
/** Ce que dit tout de suite le test de compatibilité au premier contact, selon son bilan. */
export const FIRST_SAYS = {
  compatible: 'Bonne nouvelle : « {n} » est compatible. L\'appli lit ses mesures et règle sa vitesse et sa pente.',
  partiel: '« {n} » est partiellement compatible : certaines mesures ou commandes manquent (détail dans Réglages › Tapis et sécurité).',
  non: '« {n} » ne semble pas compatible : l\'appli ne peut pas encore le piloter.',
  incomplet: 'Le test de « {n} » n\'a reçu aucune donnée. Tapis allumé, relance-le depuis Réglages › Tapis et sécurité.'};
/** Premier contact avec un tapis : son test de compatibilité (lecture seule), bilan annoncé aussitôt et retenu avec lui. */
export async function firstCheck(dev, wait) {
  const c = await diagnose(wait);
  save('tapis.known', knownList().map(k => (k.id === dev.id ? {...k, bilan: c.verdict} : k)));
  showResult(c);
  if (ctx.diagRun) return;   // test déjà lancé à la main : son propre bilan suffit
  const n = dev.name || t('Tapis'), ready = c.verdict === 'compatible' || c.verdict === 'partiel';
  // tapis utilisable : prêt, puis les règles de sécurité et les façons de marcher, une fois pour toutes
  const says = (ready ? t('« {n} » est connecté et prêt à l\'emploi.', {n}) + '\n' : '') + t(FIRST_SAYS[c.verdict], {n}) + '\n\n' +
    (ready ? t(SAFETY) + '\n\n' + t('Pour commencer : onglet Marcher, puis une ville en 3D, une randonnée sur carte, un parcours illustré ou un plan d\'entraînement.') + '\n\n' : '');
  // rapport réduit (jour, navigateur, ce que sait faire le tapis) envoyé tout seul, sauf si décoché dans les réglages
  // rien de mesuré (aucune donnée, navigateur bloqué) : rien d'utile à envoyer, seulement quoi faire
  if (c.verdict === 'incomplet') { await ask(says.trim(), 'OK', ''); return; }
  if (set.diagauto !== false) {
    const ok = await sendDiag(undefined, report(c, new Date(), true));
    await ask(says + t(ok ? 'Son rapport technique (rien de ton profil) nous a été envoyé : merci, il aide à prendre en charge plus de tapis. (Désactivable dans Réglages › Tapis et sécurité.)' : 'Son rapport technique n\'a pas pu être envoyé (hors ligne ?).'), 'OK', '');
    return;
  }
  if (await ask(says + t('Nous envoyer son rapport technique nous aide à prendre en charge plus de tapis : version de l\'appli, navigateur et ce que sait faire le tapis, rien d\'autre.'), t('Envoyer le rapport'), t('Non merci'))) await sendDiag();
}
const pick = () => navigator.bluetooth.requestDevice({acceptAllDevices: true, optionalServices: [0x1826, 0xfff0, 0x180a, 0x180d, ...FAMILY_SVCS]});
export async function connect() {
  try {
    // un tapis déjà connu est proposé ; « Autre tapis » ouvre la liste (chez soi, à la salle : jamais bloqué sur le premier)
    const [known] = await knownDevices();
    const name = known?.name || t('Tapis');
    if (known && await ask(t('Se connecter à « {n} » ?', {n: name}), name, t('Autre tapis'))) {
      try { await open(known, KNOWN_WAIT_MS); return; }
      catch { setConn('', t('Connecter le tapis')); $('proto').innerHTML = ''; busyNote(t('« {n} » ne répond pas (éteint ou hors de portée ?). Appuie de nouveau sur « Connecter le tapis » et choisis « Autre tapis » pour en prendre un autre.', {n: name})); return; }
    }
    await open(await pick());
  } catch (e) { log('Échec :', e.message); setConn('', t('Connecter le tapis'));
    if (browserFault(e)) { browserHelp(); return; }   // le navigateur bloque le Bluetooth (navigateur intégré d'une appli) : pas la faute du tapis
    // Annuler le choix de l'appareil n'est pas un échec ; sinon, le tapis est souvent occupé ailleurs (un seul lien à la fois).
    if (e.name !== 'NotFoundError') { $('proto').innerHTML = ''; busyNote(t('Connexion refusée. Le tapis est peut-être déjà connecté à un autre téléphone ou à une autre appli : déconnecte-le là-bas, puis réessaie.')); } }
}
/** Un avertissement ajouté sous le protocole, dans la page du tapis. */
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
  // le pilote de la famille reconnue (FTMS d'abord) ; le test de compatibilité au premier contact le vérifie
  const d = ids.some(u => u.startsWith('00001826')) ? FTMS : driverFor(ids, ctx.btDevice.name);
  // tapis d'une famille connue mais pas encore pilotée : dit clairement, sans rien lui envoyer
  const fam = familyOf(ids);
  if (!d) { $('proto').innerHTML = '<div class="note">' + (fam ? t('Tapis reconnu : {f}. Treadtrek ne sait pas encore le piloter ; son rapport de compatibilité nous aide à l\'ajouter.', {f: fam}) : t('Aucun protocole connu trouvé. Envoie-moi le journal (bouton plus bas).')) + '</div>'; ctx.userDisc = true; ctx.btDevice.gatt.disconnect(); return; }
  // La réponse du tapis peut arriver avant l'affichage du protocole : le refus est retenu, puis affiché après lui.
  ctx.taken = false; d.onRefused = () => { ctx.taken = true; busyNote(t(TAKEN)); };
  await d.init(server, ctx.btDevice.name || ''); ctx.dev = d;
  track('tapis connecté', {protocole: d.name, pilote: d.exp ? 'expérimental' : 'validé'});
  $('proto').innerHTML = '<div class="note">' + t('Protocole détecté :') + ' <b>' + esc(t(ctx.dev.name)) + '</b></div>';
  if (d.exp) $('proto').innerHTML += '<div class="note">' + t('Pilote pas encore validé sur un vrai tapis : garde le bouton d\'arrêt ou la télécommande du tapis à portée de main.') + '</div>';
  if (ctx.taken) busyNote(t(TAKEN));
  $('proto').innerHTML += limitsNote(d.ranges, tighten(d.ranges)) + noInclineNote(d);   // limites du tapis : celles de Treadtrek resserrées si plus larges
  setConn('on', ctx.btDevice.name || t('Tapis'));
}
export function onLost() {
  log('Déconnecté'); ctx.dev?.close?.(); ctx.dev = null; live.speed = live.incline = live.dist = live.kcal = live.time = null;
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
    if (run.on) lostMsg(t('Impossible de se reconnecter. Rallume le Bluetooth du tapis puis appuie sur « Connecter le tapis », en haut : la séance reprendra où elle en était.'));
  } finally { ctx.reconnecting = false; ctx.userDisc = false; }
}
// manual : un vrai tapis sans Bluetooth, réglé à la main d'après l'appli ; il fait gagner XP et villes avec une ceinture cardio, ou sur
// la parole de l'utilisateur à la fin de la séance (honor.js)
export async function startSim(manual = false) { await SIM.init(); ctx.dev = SIM; SIM.manual = manual; track('tapis connecté', {protocole: manual ? 'sans Bluetooth' : 'simulateur'}); setConn('sim', t(manual ? 'Tapis sans Bluetooth' : 'Simulateur'));
  $('proto').innerHTML = '<div class="note">' + (manual ? t('Tapis sans Bluetooth : règle ton tapis à la main sur la vitesse et la pente affichées. Pour gagner XP et villes, connecte une ceinture cardio, ou confirme à la fin que tu as marché.') : t('Mode simulateur : aucune commande n\'est envoyée à un vrai tapis.')) + '</div>'; }
export function disconnect() { if (ctx.dev === SIM) { SIM.close(); SIM.manual = false; ctx.dev = null; live.speed = live.incline = null; setConn('', t('Connecter le tapis')); ui(); }
  else { ctx.userDisc = true; if (ctx.btDevice?.gatt?.connected) ctx.btDevice.gatt.disconnect(); else if (!ctx.reconnecting) { ctx.userDisc = false; setConn('', t('Connecter le tapis')); } } }
