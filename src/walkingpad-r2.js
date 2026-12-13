// Pilote des Kingsmith WalkingPad R2 (services 0x1234), pas encore validé sur un vrai tapis (exp). D'après la description du
// protocole dans QZ ; aucun code repris. Messages texte (« props runState 1 »…) : base64, puis chaque caractère remplacé
// par sa place dans une table propre au modèle, terminé par 0x0D, envoyé par paquets de 16 octets. La bonne table est
// reconnue à la première réponse du tapis (celle qui donne « props »).
import { log, dlog } from './log.js';
import { live } from './live.js';

const u = p => p + '-0000-1000-8000-00805f9b34fb';
export const R2_SVCS = [u('00001234'), u('00021234'), u('00011234')];
export const PLAIN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
/** Tables de substitution relevées dans QZ (données du protocole), la première par défaut, la dernière pour les « KS-NACH-MXG ». */
export const TABLES = ['SaCw4FGHIJqLhN+P9RVTU/WcY6ObDdefgEijklmnopQrsBuvMxXz1yA2t5078KZ3=',
  'ZaCw4FGHIJqLhN+P9RMTU/WcY6ObDdefgEijklmnopQrsBuvVxXz1yA2t5078KS3=', '0aCw4FGHIJqLhN+P9RVTU/WcY6ObDdefgEijklmnopQrsBuvMxXz1yA2t5Z78KS3=',
  'ZaCw4FGHIJqLhN9P+RVTU/WcY6ObDdefgEijklmnopQrsBuvMxXz1yA2t5078KS3=', 'iaCw4FGHIJqLhN+P9RVTU/WcY6ObDdefgEZjklmnopQrsBuvMxXz1yA2t5078KS3=',
  'ZaCw4FGHIJqLhN+P8RVTU/WcY6ObDdefgEijklmnopQrsBuvMxXz1yA2t5079KS3=', 'baCw4FGHIJqLhN+P9RVTU/WcY6OZDdefgEijklmnopQrsBuvMxXz1yA2t5078KS3='];
const map = (s, from, to) => [...s].map(c => to[from.indexOf(c)] ?? c).join('');
export const encode = (text, table) => new TextEncoder().encode(map(btoa(text), PLAIN, table) + '\r');
export function decode(bytes, table) { try { return atob(map(new TextDecoder().decode(bytes).replace(/\r$/, ''), table, PLAIN)); } catch { return ''; } }
/** Un message d'état bien décodé : « props » puis des paires clé valeur lisibles (une mauvaise table donne des signes parasites). */
export const readable = text => /^props( [A-Za-z_]+ [-\w."]+)+$/.test(text);
/** Les champs d'un message d'état « props clé valeur clé valeur… ». */
export const props = text => { const w = text.split(' '), o = {}; for (let k = 1; k + 1 < w.length; k += 2) o[w[k]] = Number(w[k + 1]); return o; };
export const OPEN = () => ['', 'shake', 'net', 'get_dn', 'get_pk', 'time_posix ' + Math.floor(Date.now() / 1000), 'version', 'servers getProp 1 2 7 12 23 24 31'];
export const GAP_MS = 300;
const wait = ms => new Promise(r => setTimeout(r, ms));

export const R2 = {
  name: 'WalkingPad R2', exp: true, q: Promise.resolve(), table: TABLES[0], buf: [],
  async init(server, name = '') {
    let svc; for (const s of R2_SVCS) { svc = await server.getPrimaryService(s).catch(() => null); if (svc) break; }
    if (!svc) throw new Error('service WalkingPad R2 introuvable');
    const pre = svc.uuid.slice(0, 4);   // 0000, 0002 ou 0001 : même préfixe pour les caractéristiques
    this.tx = await svc.getCharacteristic(u(pre + 'fed7')); this.rx = await svc.getCharacteristic(u(pre + 'fed8'));
    this.table = /^KS-NACH-MXG/i.test(name) ? TABLES[6] : TABLES[0]; this.buf = []; this.q = Promise.resolve();
    await this.rx.startNotifications();
    this.rx.addEventListener('characteristicvaluechanged', e => this.parse(e.target.value));
    for (const m of OPEN()) this.send(m);
    await this.q;
  },
  send(text) {
    this.q = this.q.then(async () => { log('→', JSON.stringify(text)); const b = encode(text, this.table);
      for (let k = 0; k < b.length; k += 16) await this.tx.writeValueWithoutResponse(b.slice(k, k + 16)); await wait(GAP_MS); })
      .catch(e => log('Erreur écriture :', e.message));
    return this.q;
  },
  // paquets recollés jusqu'à 0x0D ; table du modèle reconnue au premier message lisible
  parse(v) {
    this.buf.push(...new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
    if (this.buf.at(-1) !== 13) return;
    const raw = new Uint8Array(this.buf); this.buf = [];
    let text = decode(raw, this.table);
    if (!readable(text)) { const t2 = TABLES.find(t => readable(decode(raw, t))); if (t2) { this.table = t2; text = decode(raw, t2); } }
    if (!readable(text)) { log('←', JSON.stringify(text)); return; }
    dlog('←', text); const p = props(text);
    if ('CurrentSpeed' in p) { live.speed = p.CurrentSpeed; live.incline = 0; }
  },
  async start() { await this.send('props ControlMode 1'); return this.send('props runState 1'); },
  stop() { return this.send('props runState 0'); },
  pause() { return this.send('props runState 0'); },
  setSpeed(k) { return this.send('props CurrentSpeed ' + Math.round(Math.min(22, Math.max(0, k)) * 10) / 10); },
  setIncline() { return Promise.resolve(); },   // pas de pente
  close() {},
};
