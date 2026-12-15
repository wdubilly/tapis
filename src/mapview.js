// Mode carte : le parcours sur une vraie carte en relief (photos satellite, terrain 3D, ciel), la caméra suit la séance.
// La bibliothèque MapLibre est chargée à la demande ; sans internet, l'illustration du parcours reste affichée.
import { $ } from './dom.js';
import { along, cumul } from './geo.js';
import { t } from './i18n.js';
import { DEM } from './terrain.js';
import { saveSet, set } from './store.js';

// version exacte + empreintes (SRI) : le navigateur refuse un fichier modifié. Pour changer de version, recalculer :
// curl -sL <url> | openssl dgst -sha384 -binary | base64
const LIB = 'https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl';
const SRI = {js:'sha384-nXMl9YiLoSG5KBPTFgvxVuIqQQcqIvo0bFrvoEaGJC6r7IibIzF1S36Zbf/sKBtL', css:'sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK'};
export const SAT = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const dem = {type:'raster-dem', tiles:[DEM], tileSize:256, maxzoom:14, encoding:'terrarium'};
// nom accessible de la carte pour les lecteurs d'écran (MapLibre l'écrit en anglais : « Map »)
export const MAP_LOCALE = () => ({'Map.Title': t('Carte')});
export const mapStyle = () => ({version:8,
  sources:{sat:{type:'raster', tiles:[SAT], tileSize:256, maxzoom:18, attribution:'Imagerie © Esri, Maxar, Earthstar Geographics'},
    dem:{...dem, attribution:'Relief © Mapzen, AWS Terrain Tiles'}, hs:{...dem}},
  layers:[{id:'sat', type:'raster', source:'sat', paint:{'raster-saturation':.15, 'raster-contrast':.08}},
    {id:'hs', type:'hillshade', source:'hs', paint:{'hillshade-exaggeration':.3, 'hillshade-shadow-color':'#1c2b3a'}}],
  terrain:{source:'dem', exaggeration:1.4},
  sky:{'sky-color':'#6fa8dc', 'horizon-color':'#f3e7d3', 'fog-color':'#dfe8f0', 'sky-horizon-blend':.5, 'horizon-fog-blend':.7, 'fog-ground-blend':.3}});

let lib = null;
// une fois chargée, la bibliothèque est réutilisée ; en cas d'échec, un nouvel essai est possible
export const loadLib = () => window.maplibregl ? Promise.resolve(window.maplibregl) : lib ||= new Promise((ok, ko) => {
  const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = LIB + '.css'; c.integrity = SRI.css; c.crossOrigin = 'anonymous'; document.head.append(c);
  const s = document.createElement('script'); s.src = LIB + '.js'; s.integrity = SRI.js; s.crossOrigin = 'anonymous';
  s.onload = () => ok(window.maplibregl); s.onerror = () => ko(new Error(t('carte indisponible')));
  document.head.append(s);
}).finally(() => { lib = null; });

// part du tracé parcourue au temps t : le retour au calme (dernière étape) se fait sur place, l'échauffement aussi pour les
// randonnées d'avant (sans p.wu : 1re étape sur place) ; sinon il se fait sur le sentier,
// chaque étape couvre une distance proportionnelle à sa durée × sa vitesse (comme à l'import)
export function progress(p, t) {
  const ends = p.steps.length > 2, a0 = ends && !p.wu ? 1 : 0, st = ends ? p.steps.slice(a0, -1) : p.steps;
  let a = a0 ? p.steps[0].d : 0, done = 0, all = 0;
  for (const s of st) { const w = s.d * s.s; all += w; done += w * Math.min(1, Math.max(0, (t - a) / s.d)); a += s.d; }
  return all ? done / all : 0;
}
const line = c => ({type:'Feature', properties:{}, geometry:{type:'LineString', coordinates:c}});
const ll = q => [q[1], q[0]];
// tracé sur la carte : halo blanc, chemin jaune, partie déjà parcourue en rouge
function drawRoute(m, route) {
  const lay = (id, src, paint) => m.addLayer({id, type:'line', source:src, layout:{'line-cap':'round', 'line-join':'round'}, paint});
  m.addSource('trk', {type:'geojson', data:line(route.map(ll))});
  m.addSource('done', {type:'geojson', data:line([ll(route[0]), ll(route[0])])});
  lay('glow', 'trk', {'line-color':'#fff', 'line-width':10, 'line-opacity':.35, 'line-blur':4});
  lay('trk', 'trk', {'line-color':'#ffd23f', 'line-width':4});
  lay('done', 'done', {'line-color':'#e8251a', 'line-width':5});
}
const fit = (m, route) => { const la = route.map(q => q[0]), lo = route.map(q => q[1]);
  m.fitBounds([[Math.min(...lo), Math.min(...la)], [Math.max(...lo), Math.max(...la)]], {padding:40, duration:0}); };

/** Vue de marche : recul derrière le marcheur et hauteur au-dessus du relief (mètres), inclinaison (degrés). */
/** Petite carte du tracé (carré 100 × 100, nord en haut, comme celle de la ville) : le chemin SVG et la place d'un point. */
/** Petite carte : la part `f` (0 à 1) du tracé déjà parcourue, d'une autre couleur. Longueur mesurée sur le tracé lui-même :
 *  pathLength n'est pas appliqué aux pointillés par tous les navigateurs. */
export function walkedTo(f) {
  const w = $('cmapw'), L = w.getTotalLength(), k = Math.min(1, Math.max(0, f));
  w.style.strokeDasharray = (L * k).toFixed(1) + ' ' + (L + 1).toFixed(1); w.style.strokeDashoffset = '0';
}
export function miniMap(route) {
  const k = Math.cos(route[0][0] * Math.PI / 180), xs = route.map(q => q[1] * k), ys = route.map(q => -q[0]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, sc = 84 / (Math.max(w, h) || 1);
  const at = (lat, lon) => ({x: (100 - w * sc) / 2 + (lon * k - x0) * sc, y: (100 - h * sc) / 2 + (-lat - y0) * sc});
  return {at, d: route.map((q, i) => { const pt = at(q[0], q[1]); return (i ? 'L' : 'M') + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1); }).join('')};
}
export const WALK_BACK_M = 150, WALK_UP_M = 40, WALK_PITCH = 81;   // horizon vers le haut de l'écran, marcheur au-dessus des mesures
export const Mp = {
  p:null, map:null, pin:null, cum:null, ready:false, free:0, at:null,
  load(p) {
    const r = p?.route?.length > 1 ? p : null;
    if (r === this.p) return;
    this.map?.remove(); this.btn?.remove(); Object.assign(this, {p:r, map:null, pin:null, ready:false, at:null, btn:null, mini:r && miniMap(r.route)});
    $('mapbox').hidden = !r; this.mark();
    if (!r) return;
    this.cum = cumul(r.route);
    loadLib().then(gl => { if (this.p === r) this.make(gl, r); }, () => { if (this.p === r) this.fail(); });
  },
  // pas de carte (hors ligne) : retour à l'illustration
  fail() { this.p = null; $('mapbox').hidden = true; if ($('vid').hidden && $('ytbox').hidden) { $('vwrap').hidden = true; $('scnWrap').hidden = false; } },
  make(gl, p) {
    const m = this.map = new gl.Map({container:$('mapbox'), style:mapStyle(), center:ll(p.route[0]), zoom:14, pitch:60, maxPitch:85, attributionControl:false, locale:MAP_LOCALE()});
    this.viewBtn();
    m.addControl(new gl.AttributionControl({compact:true}), 'top-right');
    const el = document.createElement('div'); el.className = 'mpin';
    this.pin = new gl.Marker({element:el}).setLngLat(ll(p.route[0])).addTo(m);
    m.on('dragstart', () => { this.free = Date.now(); });   // on regarde ailleurs : la caméra reprend le suivi 8 s plus tard
    m.on('load', () => {
      $('mapbox').querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show');   // mention des sources repliée : elle cachait le haut de la carte
      drawRoute(m, p.route);
      this.ready = true; this.overview();
    });
  },
  // vue d'ensemble du parcours, avant le départ
  overview() { fit(this.map, this.p.route); },
  // t : secondes écoulées dans la séance, ou null avant le départ (la séance travaille sur une copie du parcours : même id)
  sync(p, t) {
    if (!this.ready || p.id !== this.p.id) return;
    if (t == null) { if (this.at != null) { this.at = null; this.overview(); } return; }
    const g = along(p.route, this.cum, progress(p, t) * this.cum.at(-1)), here = [g.lon, g.lat];
    this.at = t; this.pin.setLngLat(here);
    this.map.getSource('done').setData(line([...p.route.slice(0, g.k).map(ll), here]));
    if (Date.now() - this.free < 8000) return;
    if (set.mapWalk) { const dot = this.mini.at(g.lat, g.lon); $('cmapd').setAttribute('cx', dot.x.toFixed(1)); $('cmapd').setAttribute('cy', dot.y.toFixed(1)); walkedTo(progress(p, t)); }
    if (set.mapWalk) { this.walkCam(p, progress(p, t) * this.cum.at(-1), g.brg); return; }
    this.map.easeTo({center:here, bearing:g.brg, pitch:62, zoom:16, duration:1000, easing:x => x});
  },
  // vue de marche : la caméra derrière le marcheur, au-dessus du relief, presque à l'horizontale vers le chemin (plus bas, la photo satellite est floue)
  walkCam(p, d, brg) {
    // recul à l'opposé du sens de marche (au départ aussi, quand le tracé n'a pas encore de « derrière »)
    const m = this.map, g = along(p.route, this.cum, d), a = (brg + 180) * Math.PI / 180, k = WALK_BACK_M / 111320;
    const cam = [g.lon + Math.sin(a) * k / Math.cos(g.lat * Math.PI / 180), g.lat + Math.cos(a) * k];
    const opts = m.calculateCameraOptionsFromCameraLngLatAltRotation(cam, (m.queryTerrainElevation(cam) ?? 0) + WALK_UP_M, brg, WALK_PITCH);
    // sans l'altitude du centre : MapLibre la tire du relief (la lui passer fait échouer son calcul de matrices pendant l'animation)
    m.easeTo({center:opts.center, zoom:opts.zoom, bearing:opts.bearing, pitch:opts.pitch, duration:1000, easing:x => x});
  },
  // vue de marche : boutons du lecteur sans pâlir (media.css), petite carte du tracé (l'encart de la ville, sans son ⚙),
  // et le bouton de vue rangé dessous ; hors vue de marche, l'encart n'est touché que pour le rendre
  mark() {
    const on = !!(this.p && set.mapWalk); $('vwrap').classList.toggle('walkview', on);
    if (on) { $('cmapr').setAttribute('d', ''); $('cmapp').setAttribute('d', this.mini.d); $('cmapw').setAttribute('d', this.mini.d); $('cmaps').textContent = ''; }
    if (on || this.miniOn) { $('cmap').hidden = !on; $('cset').hidden = on; }
    this.miniOn = on;
    if (this.btn) (on ? $('cmap') : $('mapbox')).append(this.btn);
  },
  // bouton de la carte : vue du dessus ou vue de marche (retenue)
  viewBtn() {
    const b = document.createElement('button'); b.className = 'mview'; b.type = 'button';
    const say = () => { b.textContent = t(set.mapWalk ? 'Vue du dessus' : 'Vue de marche'); };
    b.onclick = () => { set.mapWalk = !set.mapWalk; saveSet(); say(); this.mark(); this.free = 0; };
    say(); this.btn = b; this.mark();
  },
};

// Aperçu du tracé dans la fiche d'import GPX, avant de créer le parcours (n : ignore une carte arrivée trop tard)
export const Pv = {
  map:null, n:0,
  show(route) {
    this.hide(); const n = this.n; $('gpxmap').hidden = false;
    loadLib().then(gl => { if (n !== this.n) return;
      const m = this.map = new gl.Map({container:$('gpxmap'), style:mapStyle(), center:ll(route[0]), zoom:12, pitch:50, maxPitch:80, locale:MAP_LOCALE(), attributionControl:{compact:true}});
      m.on('load', () => { drawRoute(m, route); fit(m, route); });
    }, () => { if (n === this.n) $('gpxmap').hidden = true; });
  },
  hide() { this.n++; this.map?.remove(); this.map = null; $('gpxmap').hidden = true; },
};
