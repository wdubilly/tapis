// Ville en 3D dans le cadre de la séance (#citybox), à la place de la carte : un parcours de ville (p.city) charge à la demande le
// moteur 3D (ville/js/walk.js, avec three.js), puis la ville avance de la distance marchée. Échec (WebGL absent, hors ligne) :
// retour à l'illustration du parcours.
import { $ } from './dom.js';
import catalog from '../ville/data/villes.json' with { type: 'json' };
import { L, t } from './i18n.js';
import { set } from './store.js';
import { flash } from './flash.js';
import { walkedTo } from './mapview.js';

// le nom de la ville, dans la langue de l'appli (catalogue des villes) ; ville inconnue du catalogue : le nom du parcours
export const cityName = p => { const c = Object.values(catalog).find(e => e.itinerary === p.city); return c ? (L.lang === 'en' ? c.labelEn : c.label) : p.name; };
export const Ct = {
  p:null, walk:null, n:0,
  open: () => import('../ville/js/walk.js'),   // remplacé dans les tests
  load(p) {
    const c = p?.city ? p : null;
    if (c?.city === this.p?.city) return;
    this.walk?.stop(); Object.assign(this, {p:c, walk:null}); const n = ++this.n;
    $('citybox').hidden = !c; $('cmap').hidden = true; $('cmapn').textContent = c ? cityName(c) : '';   // on sait toujours où l'on marche, même en plein écran
    if (!c) return;
    $('citymsg').textContent = t('Chargement de la ville…'); $('citymsg').hidden = false;
    this.open().then(m => m.startWalk($('citybox'), c.city, {quality:set.cityQ, light:set.cityL, rain:set.cityW === 'pluie', view:set.cityV, sex:set.sex})).then(w => {
      if (n !== this.n) return w.stop();
      this.walk = w; $('citymsg').hidden = true;
      // la carte de la boucle : le tracé une fois, la position et le nom de la rue à chaque pas (sync)
      $('cmapr').setAttribute('d', w.map.streets); $('cmapp').setAttribute('d', w.map.path); $('cmapw').setAttribute('d', w.map.path); $('cmap').hidden = false; this.mark(0);
    }, () => { if (n === this.n) this.fail(); });
  },
  // réglages changés (Réglages › Ville en 3D) : la ville ouverte est refaite, la distance revient à la seconde suivante
  reload() { const p = this.p; if (p) { this.load(null); this.load(p); } },
  // pas de ville : retour à l'illustration, si rien d'autre n'occupe le cadre
  fail() {
    this.p = null; $('citybox').hidden = true; $('cmapn').textContent = '';
    if ($('vid').hidden && $('ytbox').hidden && $('mapbox').hidden) { $('vwrap').hidden = true; $('scnWrap').hidden = false; }
  },
  // km parcourus depuis le début de la séance, et vitesse du tapis : la ville avance à son allure, le point de la carte suit
  sync(km, kmh) {
    if (!this.walk) return;
    this.walk.walk(km * 1000, kmh); this.mark(km * 1000);
  },
  // le point de la carte à `d` mètres du départ, et le nom de la rue
  mark(d) {
    const at = this.walk.map.at(d), L = this.walk.map.lengthM; walkedTo(L > 0 ? d % L / L : 0);   // le tracé déjà parcouru (ce tour-ci)
    $('cmapd').setAttribute('cx', at.x.toFixed(1)); $('cmapd').setAttribute('cy', at.y.toFixed(1)); if ($('cmaps').textContent !== at.street) { $('cmaps').textContent = at.street; flash($('cmap')); }   // plein écran : la rue s'affiche quand elle change
  },
};
