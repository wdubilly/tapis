// Dessin du relief d'un parcours (SVG) et de sa légende.
import { t } from './i18n.js';
import { THEMES } from './themes.js';
import { total, rise, info } from './program.js';
import { esc } from './format.js';

let sid = 0;
export function scene(svg, p, t) {
  const w = svg.clientWidth || 360, h = svg.clientHeight || 200, th = THEMES[p.theme] || THEMES.foret;
  const id = svg.dataset.sid ||= 'g' + (++sid);
  const tot = total(p) || 1, X = a => a / tot * w;
  const pts = [[0, 0]]; let a = 0, z = 0;
  for (const s of p.steps) { a += s.d; z += rise(s); pts.push([a, z]); }
  const small = h < 150, zmax = Math.max(z, 25), Y = v => h - (small ? 8 : 14) - v / zmax * h * (small ? .3 : .52);
  const line = pts.map(([a, v], k) => (k ? 'L' : 'M') + X(a).toFixed(1) + ',' + Y(v).toFixed(1)).join('');
  const base = h * (small ? .62 : .5);
  let far = '';
  if (p.theme === 'foret') {
    for (let x = 4; x < w; x += 13) { const t2 = 16 + (x * 37 % 13); far += `<path d="M${x - 7},${base + 24}L${x},${base + 24 - t2}L${x + 7},${base + 24}Z"/>`; }
    far = `<g fill="${th.far}">${far}<rect y="${base + 23}" width="${w}" height="${h}"/></g>`;
  } else if (p.theme === 'montagne') {
    let d = `M0,${h}L0,${base + 10}`; const n = Math.max(3, Math.round(w / 110));
    for (let k = 0; k <= n * 2; k++) d += `L${k / (n * 2) * w},${k % 2 ? base - 30 - (k * 29 % 25) : base + 12}`;
    far = `<path d="${d}L${w},${h}Z" fill="${th.far}"/>`;
  } else if (p.theme === 'cote') {
    far = `<circle cx="${w * .78}" cy="${base - 14}" r="20" fill="#ffb054"/><rect y="${base + 8}" width="${w}" height="${h}" fill="${th.far}"/>` +
      `<path d="M0,${base + 8}h${w}" stroke="#ffffff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="18 10"/>`;
  } else {
    for (let x = 0; x < w; x += 19) { const bh = 18 + (x * 53 % 38); far += `<rect x="${x}" y="${base + 24 - bh}" width="15" height="${h}"/>`; }
    far = `<g fill="${th.far}">${far}</g>`;
  }
  let labels = '';
  a = 0; z = 0;
  for (const s of p.steps) {
    const x0 = X(a), x1 = X(a + s.d), zm = z + rise(s) / 2;
    if (!small && x1 - x0 > 30 && s.i > 0) labels += `<text x="${(x0 + x1) / 2}" y="${Y(zm) - 9}" text-anchor="middle" font-size="11" font-weight="600" fill="${th.ink}">${s.i} %</text>`;
    a += s.d; z += rise(s);
  }
  let walker = '', px = 0;
  if (t != null) {
    const tt = Math.min(t, tot); px = X(tt); let acc = 0, zz = 0;
    for (const s of p.steps) { if (tt <= acc + s.d) { zz += rise(s) * (tt - acc) / s.d; break; } acc += s.d; zz += rise(s); }
    walker = `<circle cx="${px}" cy="${Y(zz)}" r="7" fill="#e8251a" stroke="#fff" stroke-width="3"/>`;
  }
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${th.sky[0]}"/><stop offset="1" stop-color="${th.sky[1]}"/></linearGradient>` +
    `<clipPath id="${id}c"><rect width="${px}" height="${h}"/></clipPath></defs>` +
    `<rect width="${w}" height="${h}" fill="url(#${id}s)"/>${far}` +
    `<path d="${line}L${w},${h}L0,${h}Z" fill="${th.ground}"/>` +
    `<path d="${line}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/>` +
    `<path d="${line}" fill="none" stroke="#e8251a" stroke-width="4" stroke-linecap="round" clip-path="url(#${id}c)"/>${labels}${walker}`;
}
export const caption = (el, p) => { const th = THEMES[p.theme] || THEMES.foret; el.style.color = th.ink;
  el.innerHTML = '<b>' + esc(p.name) + '</b><span>' + esc(t(th.n) + ' · ' + info(p)) + '</span>'; };
