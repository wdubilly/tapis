// Mon avatar (Moi › Profil) : le personnage qui marche devant moi dans la ville, fait à ma façon. Gardé dans les réglages
// (set.avatar : des numéros de couleur et des mots, pas de couleurs brutes) ; styleOf en tire la silhouette que dessine ville/js/pc/walker.js.
import { set } from './store.js';

/** Les nuanciers : peau, cheveux, haut, bas, sac. */
export const SKINS = [0xf3d2b4, 0xd9a585, 0xbf8c6c, 0x9a6a4b, 0x6e4a33, 0x45301f];
export const HAIRS = [0x2e1f17, 0x523a30, 0x8a5a32, 0xd2a55e, 0xa8432a, 0xa3a3a3];
export const TOPS = [0x2f6fba, 0xb0566a, 0x3f8f5a, 0xe08a2a, 0x6b4fa0, 0x2b2f36];
export const BOTTOMS = [0x424b4d, 0x3e4552, 0x6b5a45, 0x1f2a44, 0x8a8f96];
export const PACKS = [0x8c6847, 0x5f5478, 0x3a6b5a, 0xb7412e, 0x2b2f36];
export const SWATCHES = {skin: SKINS, hair: HAIRS, top: TOPS, bottom: BOTTOMS, pack: PACKS};
export const CUTS = {court: 'Courts', long: 'Queue de cheval', afro: 'Afro', chauve: 'Rasés'};
/** Épaules, hanches, largeur du buste, selon l'allure : masculine (épaules larges) ou féminine (épaules étroites, hanches plus larges). */
export const BUILDS = {h: {fin: [.22, .095, .96], moyen: [.24, .1, 1.05], costaud: [.26, .11, 1.18]}, f: {fin: [.2, .1, .88], moyen: [.21, .105, .95], costaud: [.23, .115, 1.06]}};
export const GENDERS = {h: 'Masculine', f: 'Féminine'};
export const BUILD_NAMES = {fin: 'Fine', moyen: 'Moyenne', costaud: 'Costaude'};
/** Le nom sur le sac : court, pour rester lisible. */
export const NAME_MAX = 12;
// au départ, l'avatar ressemble au personnage du profil : Ley pour une femme, drwil sinon
const START = {f: {gender: 'f', skin: 1, hair: 0, top: 1, bottom: 1, pack: 1, cut: 'afro', build: 'fin', beard: false, glasses: false},
  h: {gender: 'h', skin: 2, hair: 1, top: 0, bottom: 0, pack: 0, cut: 'court', build: 'moyen', beard: true, glasses: true}};
/** Mon avatar tel qu'il est : celui des réglages, complété par le départ ; le nom, celui du profil tant qu'on n'en a pas écrit. */
export const avatarOf = () => ({...START[set.sex === 'f' ? 'f' : 'h'], name: set.name || '', ...set.avatar});
const dark = c => [16, 8, 0].reduce((v, s) => v | Math.round((c >> s & 255) * .78) << s, 0);
const of = (list, i) => list[i] ?? list[0];
/** La silhouette (STYLES de ville/js/pc/walker.js) de l'avatar `a`. */
export function styleOf(a) {
  const body = BUILDS[a.gender] || BUILDS.h, [shoulder, hip, torso] = body[a.build] || body.moyen, shirt = of(TOPS, a.top), hair = of(HAIRS, a.hair);
  return {skin: of(SKINS, a.skin), shirt, collar: dark(shirt), pants: of(BOTTOMS, a.bottom), hair, pack: of(PACKS, a.pack), strap: 0x3d4941, shoes: 0x83735c,
    beard: a.beard ? dark(hair) : null, glasses: !!a.glasses, shoulder, hip, torso, cut: CUTS[a.cut] ? a.cut : 'court'};
}
/** Ce que la ville en 3D reçoit : la silhouette et le nom sur le sac. */
export const avatarWalk = () => { const a = avatarOf(); return {style: styleOf(a), name: String(a.name).trim().slice(0, NAME_MAX)}; };
