// Remet à zéro les objets partagés de l'appli entre deux tests.
import { initStore, ctx, set } from '../../src/store.js';
import { run } from '../../src/runstate.js';
import { live } from '../../src/live.js';
import { M } from '../../src/music.js';
import { Vd } from '../../src/video.js';
import { Mp } from '../../src/mapview.js';
import { V } from '../../src/voice.js';
import { SIM } from '../../src/sim.js';
import { FTMS } from '../../src/ftms.js';
import { PROPRIO } from '../../src/proprio.js';

export function resetAll() {
  initStore(); set.cd = 0; // pas de compte à rebours sauf test dédié
  Object.assign(ctx, {dev: null, btDevice: null, userDisc: false, reconnecting: false, hrDev: null, edit: null, gpxCur: null, lastStep: null});
  Object.assign(live, {speed: null, incline: null, dist: null, hrT: null, hrTAt: 0, hrS: null, hrSAt: 0});
  Object.assign(run, {on: false, paused: false, acc: 0, off: 0, t0: 0, idx: -1, prog: null, dist: 0, climb: 0, kcal: 0, lastT: 0, s: 0, i: 0, wake: null,
    timer: null, said: new Set(), samples: [], startAt: 0, nextSample: 0, steps: 0, hrSum: 0, hrT: 0, hrMax: 0, nextHrSay: 300, zr: null, zone: '',
    zs: 0, zi: 0, nextZ: 0, nextZSay: 0, planKey: null, snapAt: 0, load: 0});
  Object.assign(M, {ctx: null, gain: null, src: null, vol: .7, ducked: false, mode: 'off', playing: false, list: [], idx: 0, url: null, cur: null, timer: null, next: 0, beat: 0, nb: null});
  Object.assign(Vd, {cur: null, yt: null, url: null, held: false, over: false, free: false, snd: 'video', hush: false}); M.held = false;
  Object.assign(Mp, {p: null, map: null, pin: null, cum: null, ready: false, free: 0, at: null});
  Object.assign(V, {ok: false});
  Object.assign(SIM, {tgt: {s: 0, i: 0}, run: false});
  FTMS.q = Promise.resolve(); PROPRIO.q = Promise.resolve(); PROPRIO.target = {s: 1, i: 0};
}
export const flush = () => new Promise(r => setImmediate(r));
