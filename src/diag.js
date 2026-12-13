// Diagnostic de compatibilité du tapis (Réglages › Tapis et sécurité › Test de compatibilité de mon tapis) : lecture seule. Il ne démarre jamais le tapis et ne
// change ni sa vitesse ni sa pente : il regarde le navigateur, le service FTMS, les fonctions annoncées et les données reçues.
import { familyOf } from './families.js';
import { APP_V } from './config.js';
import { FTMS } from './ftms.js';
import { t } from './i18n.js';
import { platform } from './platform.js';
import { PROPRIO } from './proprio.js';
import { SIM } from './sim.js';
import { ctx } from './store.js';

/** Durée d'écoute des données du tapis, en millisecondes. */
export const LISTEN_MS = 5000;
/** Les caractéristiques FTMS regardées : données du tapis, commande, état, plages de vitesse et de pente, fonctions annoncées. */
export const CHARS = [[0x2acd, 'Données du tapis'], [0x2ad9, 'Point de commande'], [0x2ada, 'État de la machine'], [0x2ad4, 'Plage de vitesse'], [0x2ad5, 'Plage de pente'], [0x2acc, 'Fonctions annoncées']];
/** Fonctions annoncées (caractéristique 0x2ACC) : bits des mesures, puis bits des consignes. */
export const FEATURES = [[2, 'distance'], [3, 'pente'], [4, 'dénivelé'], [6, 'pas'], [9, 'énergie'], [10, 'cœur'], [12, 'temps']];
export const TARGETS = [[0, 'vitesse'], [1, 'pente']];
export const MEASURES = ['vitesse', 'distance', 'pente', 'dénivelé', 'énergie', 'cœur', 'temps'];
const OK = '✓', NO = '✗', UNK = '?';

/** Les fonctions lues dans 0x2ACC (deux entiers de 32 bits), ou undefined si elles ne se lisent pas. */
export async function readFeatures(svc) {
  try { const v = await (await svc.getCharacteristic(0x2acc)).readValue(); const [m, s] = [v.getUint32(0, true), v.getUint32(4, true)];
    return {mesures: FEATURES.filter(([b]) => m >> b & 1).map(([, n]) => n), consignes: TARGETS.filter(([b]) => s >> b & 1).map(([, n]) => n)}; }
  catch { return undefined; }
}
/** Le bilan à partir des constats : compatible, partiellement compatible, non compatible ou diagnostic incomplet. */
export function verdict(c) {
  if (c.family && !c.connected) return 'non';   // famille reconnue, pas encore pilotée
  if (!c.bluetooth || !c.connected || c.frames === 0) return 'incomplet';
  if (!c.ftms) return c.proprio || c.exp ? 'partiel' : 'non';
  const full = c.seen.includes('vitesse') && c.chars['Point de commande'] && c.control !== 'refusé' && (!c.features || c.features.consignes.includes('vitesse'));
  return full ? 'compatible' : 'partiel';
}
export const VERDICTS = {compatible: 'Compatible', partiel: 'Partiellement compatible', non: 'Non compatible', incomplet: 'Diagnostic incomplet'};

/** Les constats, en lecture seule ; `wait` (injecté par les tests) laisse passer le temps d'écoute. */
export async function diagnose(wait = ms => new Promise(r => setTimeout(r, ms))) {
  const c = {bluetooth: !!navigator.bluetooth, ios: platform().ios, connected: !!ctx.dev && ctx.dev !== SIM, ftms: ctx.dev === FTMS, proprio: ctx.dev === PROPRIO, exp: !!ctx.dev?.exp, driver: ctx.dev?.name || '',
    device: ctx.btDevice?.name || '', info: ctx.devInfo || {}, services: ctx.svcIds || [], family: ctx.dev ? null : familyOf(ctx.svcIds), chars: {}, seen: [], frames: null, control: '', ranges: {}};
  if (c.ftms) {
    for (const [u, nm] of CHARS) c.chars[nm] = await FTMS.svc.getCharacteristic(u).then(() => true, () => false);
    c.features = await readFeatures(FTMS.svc);
    FTMS.seen.clear(); const before = FTMS.frames; await wait(LISTEN_MS);
    Object.assign(c, {frames: FTMS.frames - before, seen: [...FTMS.seen], control: FTMS.control, ranges: FTMS.ranges});
  } else if (c.connected) c.frames = undefined;   // protocole propriétaire : données non comptées, impossible à vérifier ici
  return {...c, verdict: verdict(c)};
}

/** Les lignes du bilan : chaque point pris en charge (✓), non pris en charge (✗) ou impossible à vérifier (?). */
export function checks(c) {
  const out = [[c.bluetooth ? OK : NO, t('Bluetooth web du navigateur')], [c.connected ? OK : UNK, c.connected ? t('Tapis connecté : {n}', {n: c.device || t('sans nom')}) : t('Aucun tapis connecté')]];
  // Sur iPhone, Safari n'a pas le Bluetooth web : l'appli gratuite Bluefy, si.
  if (!c.bluetooth && c.ios) out.push(['→', t('Sur iPhone, ouvre Treadtrek dans l\'appli gratuite Bluefy, puis relance le test.')]);
  if (c.family) out.push([NO, t('Tapis reconnu : {f}, pas encore piloté par Treadtrek', {f: c.family})]);
  if (!c.connected) return out;
  out.push([c.ftms ? OK : NO, t('Service standard FTMS')]);
  const other = c.proprio ? t('Protocole propriétaire 0xFFF0 (expérimental)') : c.exp ? t('Pilote non encore validé : {n}', {n: t(c.driver)}) : t('Aucun protocole connu');
  if (!c.ftms) return [...out, [c.proprio || c.exp ? UNK : NO, other]];
  for (const [, nm] of CHARS) out.push([c.chars[nm] ? OK : NO, t(nm)]);
  const refused = c.control === 'refusé', ctl = refused ? 'Contrôle refusé : un autre appareil pilote le tapis' : 'Contrôle du tapis par Treadtrek';
  out.push([c.control === 'ok' ? OK : refused ? NO : UNK, t(ctl)]);
  out.push([c.frames > 0 ? OK : UNK, c.frames > 0 ? t('{n} trames de données en {s} s', {n: c.frames, s: LISTEN_MS / 1000}) : t('Aucune donnée reçue en {s} s', {s: LISTEN_MS / 1000})]);
  for (const m of MEASURES) out.push([c.seen.includes(m) ? OK : c.frames > 0 && !c.features?.mesures.includes(m) && m !== 'vitesse' ? NO : UNK, t('Mesure : {m}', {m: t(m)})]);
  for (const [, m] of TARGETS) out.push([!c.features ? UNK : c.features.consignes.includes(m) ? OK : NO, t('Consigne de {m}', {m: t(m)})]);
  return out;
}
/** Le navigateur et le système seuls (« Chrome 120 · Android ») : ce que garde le rapport réduit (envoi automatique), sans l'identification complète du navigateur. */
export function browserOf(ua) {
  const b = ua.match(/(Bluefy|Edg|CriOS|Chrome|FxiOS|Firefox|Version)\/(\d+)/);
  const o = ['Android', 'iPhone', 'iPad', 'Windows', 'Mac OS', 'CrOS', 'Linux'].find(x => ua.includes(x));   // Android avant Linux, qu'il contient
  return [b ? b.slice(1).join(' ') : '?', o || '?'].join(' · ');
}
/** Le rapport du test (bilan et détails techniques), sans nom ni adresse de l'utilisateur ; réduit (envoi automatique), il ne garde que le jour, le navigateur et le système. */
export function report(c, date = new Date(), anon = false) {
  const when = anon ? date.toISOString().slice(0, 10) + ' · ' + browserOf(navigator.userAgent) : date.toISOString() + ' · ' + navigator.userAgent;
  return ['Treadtrek ' + APP_V + ' · ' + when, t('Bilan : {v}', {v: t(VERDICTS[c.verdict])}), '',
    ...checks(c).map(([m, l]) => m + ' ' + l), '',
    ['Appareil : ' + (c.device || '–'), ...Object.entries(c.info).map(([k, v]) => k + ' ' + v)].join(' · '),
    'Famille : ' + (c.family || '–'), 'Services : ' + (c.services.join(', ') || '–'), 'Fonctions : ' + JSON.stringify(c.features ?? null), 'Plages : ' + JSON.stringify(c.ranges)].join('\n');
}
