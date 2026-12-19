// Ville en 3D dans le cadre de la séance (#citybox), à la place de la carte : un parcours de ville (p.city) charge à la demande le
// moteur 3D (ville/js/walk.js, avec three.js), puis la ville avance de la distance marchée. Échec (WebGL absent, hors ligne) :
// retour à l'illustration du parcours.
import { avatarWalk } from './avatar.js';
import { $ } from './dom.js';
import catalog from '../ville/data/villes.json' with { type: 'json' };
import { L, t } from './i18n.js';
import { set } from './store.js';
import { walkedTo } from './mapview.js';

// le nom de la ville, dans la langue de l'appli (catalogue des villes) ; ville inconnue du catalogue : le nom du parcours
export const cityName = p => { const c = Object.values(catalog).find(e => e.itinerary === p.city); return c ? (L.lang === 'en' ? c.labelEn : c.label) : p.name; };
/** Le nom de la ville et de la rue reste NAME_MS à l'écran, puis s'efface (il revient à la rue suivante) : il cachait la ville. */
export const NAME_MS = 5000;
let nameTimer = 0;
export function showName() {
  $('cname').classList.add('fresh'); clearTimeout(nameTimer);
  nameTimer = setTimeout(() => $('cname').classList.remove('fresh'), NAME_MS);
}
// la distance prévue d'un parcours (km), au rythme de ses étapes
const plannedKm = p => p.steps.reduce((a, s) => a + s.s * s.d / 3600, 0);
export const Ct = {
  p:null, walk:null, n:0, tours:1,
  open: () => import('../ville/js/walk.js'),   // remplacé dans les tests
  load(p) {
    const c = p?.city ? p : null;
    if (c?.city === this.p?.city) return;
    this.walk?.stop(); Object.assign(this, {p:c, walk:null}); const n = ++this.n;
    $('citybox').hidden = !c; $('cmap').hidden = true; $('cname').hidden = !c; $('cmapn').textContent = c ? cityName(c) : ''; $('cmaps').textContent = ''; if (c) showName();   // on sait où l'on marche (ville et rue), le temps de le lire
    if (!c) return;
    $('citymsg').textContent = t('Chargement de la ville…'); $('citymsg').hidden = false;
    this.open().then(m => m.startWalk($('citybox'), c.city, {quality:set.cityQ, light:set.cityL, rain:set.cityW === 'pluie', view:set.cityV, sex:set.sex, avatar:avatarWalk()})).then(w => {
      if (n !== this.n) return w.stop();
      this.walk = w; $('citymsg').hidden = true;
      // la carte de la boucle : le tracé une fois, la position et le nom de la rue à chaque pas (sync)
      $('cmapr').setAttribute('d', w.map.streets); $('cmapp').setAttribute('d', w.map.path); $('cmapw').setAttribute('d', w.map.path); $('cmap').hidden = false; this.plan(); this.mark(0);
    }, () => { if (n === this.n) this.fail(); });
  },
  // réglages changés (Réglages › Ville en 3D) : la ville ouverte est refaite, la distance revient à la seconde suivante
  reload() { const p = this.p; if (p) { this.load(null); this.load(p); } },
  // pas de ville : retour à l'illustration, si rien d'autre n'occupe le cadre
  fail() {
    this.p = null; $('citybox').hidden = true; $('cname').hidden = true;
    if ($('vid').hidden && $('ytbox').hidden && $('mapbox').hidden) { $('vwrap').hidden = true; $('scnWrap').hidden = false; }
  },
  // km parcourus depuis le début de la séance, et vitesse du tapis : la ville avance à son allure, le point de la carte suit
  sync(km, kmh) {
    if (!this.walk) return;
    this.walk.walk(km * 1000, kmh); this.mark(km * 1000);
  },
  // la durée choisie et la boucle : plus courte, la carte ne montre que le morceau à marcher ; plus longue, elle compte les tours
  plan() {
    const L = this.walk.map.lengthM, r = L > 0 ? plannedKm(this.p) * 1000 / L : 1, path = $('cmapp'), len = path.getTotalLength();
    path.style.strokeDasharray = r < 1 ? (len * r).toFixed(1) + ' ' + (len + 1).toFixed(1) : '';
    this.tours = Math.ceil(r - 0.05);   // un dépassement de quelques mètres ne fait pas un tour de plus
  },
  // le point de la carte à `d` mètres du départ, le tour en cours et le nom de la rue
  mark(d) {
    const tt = $('cmapt'), L0 = this.walk.map.lengthM; tt.hidden = this.tours < 2;
    if (!tt.hidden) tt.textContent = t('tour {k}/{n}', {k: Math.min(this.tours, Math.floor(d / L0) + 1), n: this.tours});
    const at = this.walk.map.at(d), L = this.walk.map.lengthM; walkedTo(L > 0 ? d % L / L : 0);   // le tracé déjà parcouru (ce tour-ci)
    $('cmapd').setAttribute('cx', at.x.toFixed(1)); $('cmapd').setAttribute('cy', at.y.toFixed(1));
    if (at.street !== $('cmaps').textContent) { $('cmaps').textContent = at.street; showName(); }   // une nouvelle rue : le nom de la ville et celui de la rue quelques secondes
  },
};
