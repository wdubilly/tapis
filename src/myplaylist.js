// Ma playlist : des morceaux pris dans les playlists de Treadtrek et dans Mes musiques, dans l'ordre voulu (set.myList, identifiants
// des morceaux). On ajoute un morceau (+) ou toute une playlist, on monte, descend ou retire un morceau. En cours de lecture,
// l'ordre suit tout de suite, et le morceau en cours continue.
import { M } from './music.js';
import { saveSet, set } from './store.js';

export const inMy = id => set.myList.includes(id);
// la liste est toujours remplacée, jamais modifiée sur place (la liste vide des réglages par défaut reste vide)
function keep(list) {
  set.myList = list; saveSet();
  if (M.mode === 'my' && M.playing) { M.list = [...list]; M.idx = Math.max(0, list.indexOf(M.cur?.id)); }
}
/** Ajoute le morceau à la fin de Ma playlist, ou l'en retire. */
export const toggle = id => keep(inMy(id) ? set.myList.filter(x => x !== id) : [...set.myList, id]);
/** Ajoute à la fin les morceaux `ids` qui n'y sont pas encore (partir d'une playlist existante). */
export const addAll = ids => keep([...set.myList, ...ids.filter(id => !inMy(id))]);
/** Monte (d = -1) ou descend (d = 1) le morceau d'une place ; rien au bord. */
export function move(id, d) {
  const l = [...set.myList], i = l.indexOf(id), j = i + d;
  if (i < 0 || j < 0 || j >= l.length) return;
  [l[i], l[j]] = [l[j], l[i]]; keep(l);
}
