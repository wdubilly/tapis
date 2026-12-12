// Ceinture cardio ou montre : service Bluetooth standard Heart Rate (0x180D).
import { $ } from './dom.js';
import { t } from './i18n.js';
import { heart, live, okHr } from './live.js';
import { log } from './log.js';
import { ctx } from './store.js';

export const hrStat = () => { const hb = heart();
  $('hstat').textContent = ctx.hrDev ? (ctx.hrDev.name || t('Capteur')) + (live.hrS ? ' · ' + live.hrS + ' bpm' : ' · ' + t('en attente…')) : (hb ? t('Pouls du tapis : {v} bpm', {v: hb.v}) : '');
  $('hconn').disabled = !!ctx.hrDev || !navigator.bluetooth; $('hdisc').disabled = !ctx.hrDev; };
export function bindHrSensor() {
  $('hconn').onclick = async () => {
    try {
      const d = await navigator.bluetooth.requestDevice({filters:[{services:['heart_rate']}]});
      d.addEventListener('gattserverdisconnected', () => { log('Capteur cardio déconnecté'); ctx.hrDev = null; live.hrS = null; hrStat(); });
      const c = await (await (await d.gatt.connect()).getPrimaryService('heart_rate')).getCharacteristic('heart_rate_measurement');
      await c.startNotifications();
      c.addEventListener('characteristicvaluechanged', e => { const v = e.target.value, x = v.getUint8(0) & 1 ? v.getUint16(1, true) : v.getUint8(1);
        if (okHr(x)) { live.hrS = x; live.hrSAt = Date.now(); } });
      ctx.hrDev = d; log('Capteur cardio :', d.name || '(sans nom)');
    } catch (e) { log('Capteur cardio, échec :', e.message); }
    hrStat();
  };
  $('hdisc').onclick = () => ctx.hrDev?.gatt?.disconnect();
  setInterval(hrStat, 1000);
}
