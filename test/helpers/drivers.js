// Outils des tests de pilotes : avancer l'horloge simulée jusqu'à la fin d'une opération, faux tapis à service série.
import { tick, flush } from './setup.js';
import { Chr, Server } from './bt.js';
import { named } from './devs.js';
import { UART } from '../../src/domyos.js';

export const until = async p => { let ok = false; p.then(() => { ok = true; }); for (let i = 0; i < 400 && !ok; i++) { tick(100); await flush(); } return p; };
const TX = '49535343-8841-43f4-a8d4-ecbe34729bb3', RX = '49535343-1e4d-4bd9-ba61-23c647249616';
export const uart = (tx = new Chr('tx', {write: true}), rx = new Chr('rx', {notify: true})) => ({tx, rx, srv: new Server([named(UART, 1, {[TX]: tx, [RX]: rx})])});
