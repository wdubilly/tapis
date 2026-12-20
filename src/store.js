// Données de l'appli : réglages, parcours, historique, plan, médias (localStorage) et état partagé.
import { THEMES } from './themes.js';
import { PARCOURS, BASIC } from './courses.js';
import { PLANS } from './plans.js';

export const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
export const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export const DEFAULTS = {name:'', ui:'energique', cd:3, smin:1, smax:12, imax:15, beep:true, voice:true, voiceName:'', rate:1, pitch:1.3, weight:70, load:0, sex:'', age:'', height:'',
  kcalM:'marche', diag:false, zone:'', hrmax:'', zlo:'', zhi:'', goalKm:'', goalDp:'', mtempo:false,
  cityQ:'equilibre', cityL:'reel', cityW:'sec', cityV:'drwil', hudShow:['etape','restant','vitesse','pente','coeur','coach','barre'], vctlShow:false, hudGauge:true, myList:[], audioFull:false, vdep:'', shareFeel:false, stepGoal:10000, welcomed:false};   // vdep : vitesse de départ préférée (km/h), vide : celle du parcours   // ville en 3D : image, lumière, temps
export const set = {};
// état partagé entre les modules (les objets ne sont jamais remplacés, seulement leurs champs)
export const ctx = {progs:[], hist:[], plan:null, media:[], dev:null, btDevice:null, userDisc:false, reconnecting:false,
  hrDev:null, edit:null, gpxCur:null, lastStep:null};

export const saveProgs = () => save('tapis.programs.v1', ctx.progs);
export const saveSet = () => save('tapis.settings.v1', set);
export const saveHist = () => save('tapis.history.v1', ctx.hist);
export const savePlan = () => save('tapis.plan.v1', ctx.plan);
export const saveMedia = () => save('tapis.media.v1', ctx.media);

export function initStore() {
  ctx.progs = load('tapis.programs.v1', null) || [...PARCOURS(), ...BASIC()];
  if (!load('tapis.parcours.v2', false)) { // ajoute une seule fois les parcours commentés aux programmes déjà enregistrés
    for (const p of PARCOURS().reverse()) if (!ctx.progs.some(x => x.id === p.id)) ctx.progs.unshift(p);
    save('tapis.parcours.v2', true);
  }
  for (const p of ctx.progs) { p.theme = THEMES[p.theme] ? p.theme : 'foret'; for (const s of p.steps) s.say ??= ''; }
  for (const k of Object.keys(set)) delete set[k];
  Object.assign(set, DEFAULTS, load('tapis.settings.v1', {}));
  saveProgs();
  ctx.hist = load('tapis.history.v1', []);
  ctx.plan = load('tapis.plan.v1', null);   // {id, start (lundi de la 1re semaine), load0, done:['semaine-séance']}
  if (ctx.plan && !PLANS[ctx.plan.id]) ctx.plan = null;
  ctx.media = load('tapis.media.v1', []);   // {id, type:'audio'|'video'|'yt', name, bpm, kmh, yt, lib (musique de Treadtrek)}
}
