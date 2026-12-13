// Ville en 3D dans le cadre de la séance (#citybox), à la place de la carte : un parcours de ville (p.city) charge à la demande le
// moteur 3D (ville/js/walk.js, avec three.js), puis la ville avance de la distance marchée. Échec (WebGL absent, hors ligne) :
// retour à l'illustration du parcours.
import { $ } from './dom.js';
import { t } from './i18n.js';
import { set } from './store.js';

export const Ct = {
  p:null, walk:null, n:0,
  open: () => import('../ville/js/walk.js'),   // remplacé dans les tests
  load(p) {
    const c = p?.city ? p : null;
    if (c?.city === this.p?.city) return;
    this.walk?.stop(); Object.assign(this, {p:c, walk:null}); const n = ++this.n;
    $('citybox').hidden = !c;
    if (!c) return;
    $('citymsg').textContent = t('Chargement de la ville…'); $('citymsg').hidden = false;
    this.open().then(m => m.startWalk($('citybox'), c.city, {quality:set.cityQ, light:set.cityL, rain:set.cityW === 'pluie', sound:set.cityS})).then(w => {
      if (n !== this.n) return w.stop();
      this.walk = w; $('citymsg').hidden = true;
    }, () => { if (n === this.n) this.fail(); });
  },
  // réglages changés (Réglages › Ville en 3D) : la ville ouverte est refaite, la distance revient à la seconde suivante
  reload() { const p = this.p; if (p) { this.load(null); this.load(p); } },
  // pas de ville : retour à l'illustration, si rien d'autre n'occupe le cadre
  fail() {
    this.p = null; $('citybox').hidden = true;
    if ($('vid').hidden && $('ytbox').hidden && $('mapbox').hidden) { $('vwrap').hidden = true; $('scnWrap').hidden = false; }
  },
  // km parcourus depuis le début de la séance
  sync(km) { this.walk?.walk(km * 1000); },
};
