// Mesures en direct : vitesse, pente, distance du tapis, et fréquence cardiaque (tapis ou ceinture).
export const live = {speed:null, incline:null, dist:null, hrT:null, hrTAt:0, hrS:null, hrSAt:0};
export const okHr = v => v >= 35 && v <= 230;
// fréquence cardiaque actuelle : ceinture/montre d'abord, sinon tapis ; ignorée si plus vieille que 6 s
export const heart = () => { const n = Date.now();
  if (live.hrS && n - live.hrSAt < 6000) return {v:live.hrS, src:'ceinture'};
  if (live.hrT && n - live.hrTAt < 6000) return {v:live.hrT, src:'tapis'};
  return null; };
export const setHrT = v => { if (okHr(v)) { live.hrT = v; live.hrTAt = Date.now(); } };
