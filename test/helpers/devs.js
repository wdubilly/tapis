// Appareils Bluetooth prêts à l'emploi pour les tests de connexion.
import { Chr, Dev, svc } from './bt.js';

export const U = {ftms: '00001826-0000-1000-8000-00805f9b34fb', prop: '0000fff0-0000-1000-8000-00805f9b34fb', info: '0000180a-0000-1000-8000-00805f9b34fb'};
export const named = (u, id, chars) => Object.assign(svc(id, chars), {uuid: u});
export const ftmsSvc = () => named(U.ftms, 0x1826, {0x2ad9: new Chr(0x2ad9)});
export const propSvc = () => named(U.prop, 0xfff0, {a: new Chr('tx', {write: true}), b: new Chr('rx', {notify: true})});
export const infoSvc = () => { const t = s => { const c = new Chr(0); c.val = new TextEncoder().encode(s + '\0'); return c; };
  return named(U.info, 0x180a, {0x2a29: t('ACME'), 0x2a24: t('T1'), 0x2a26: t('v2')}); };   // 0x2a27 absent : lecture ignorée
export const device = (name, ...svcs) => new Dev(name, svcs);
export const withBt = (e, dev) => { e.nav.bluetooth = {requestDevice: async () => dev}; return dev; };
