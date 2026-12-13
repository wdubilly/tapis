// Équivalent minimal de vitest (describe, it, expect, vi) sur node:test, pour les tests repris de drwil_walk (ville 3D).
// Seules les fonctions qu'ils utilisent existent ; un appel inconnu lève une erreur claire.
import * as node from 'node:test';
import { mock } from 'node:test';
import { afterEach, beforeEach, describe } from 'node:test';
import assert from 'node:assert/strict';

export { afterEach, beforeEach, describe };
// it.each(table)(nom, fn) : un test par ligne ; %s dans le nom reçoit les valeurs de la ligne, dans l'ordre
const each = table => (name, fn) => { for (const row of table) { const args = Array.isArray(row) ? row : [row]; let k = 0;
  it(name.replace(/%[sdi]/g, () => String(args[k++])), () => fn(...args)); } };
export const it = Object.assign((...a) => node.it(...a), {each, skip: (...a) => node.it.skip(...a), only: (...a) => node.it.only(...a)});
const ANY = Symbol('any'), CONTAINING = Symbol('arrayContaining'), TEXT = Symbol('texte');
const asym = v => v && typeof v === 'object' && (v[ANY] || v[CONTAINING] || v[TEXT]);
// égalité de vitest (toEqual) : récursive, sans regarder la classe, propriétés undefined ignorées
function eq(a, b) {
  if (asym(b)) return match(a, b);
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => eq(x, b[i]));
  // ensembles et tables : même taille, chaque élément de l'un trouvé dans l'autre (ordre indifférent, comme vitest)
  if (a instanceof Map || a instanceof Set) { const x = [...a], y = [...b]; return x.length === y.length && y.every(e => x.some(d => eq(d, e))); }
  const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined);
  return ka.length === kb.length && kb.every(k => eq(a[k], b[k]));
}
function match(a, m) {
  if (m[ANY]) { const C = m[ANY]; return C === Number ? typeof a === 'number' : C === String ? typeof a === 'string' : C === Boolean ? typeof a === 'boolean' : C === Function ? typeof a === 'function' : a instanceof C; }
  if (m[TEXT]) return typeof a === 'string' && m[TEXT](a);
  return Array.isArray(a) && m[CONTAINING].every(x => a.some(y => eq(y, x)));
}
// toMatchObject : les propriétés attendues seulement, récursivement (tableaux : même longueur)
function sub(a, b) {
  if (asym(b)) return match(a, b);
  if (typeof b !== 'object' || !b) return Object.is(a, b);
  if (typeof a !== 'object' || !a) return false;
  if (Array.isArray(b)) return Array.isArray(a) && a.length === b.length && b.every((x, i) => sub(a[i], x));
  return Object.keys(b).every(k => sub(a[k], b[k]));
}
const show = v => { try { return JSON.stringify(v, (k, x) => typeof x === 'bigint' ? String(x) : x)?.slice(0, 300); } catch { return String(v); } };
const thrown = (fn) => { try { fn(); } catch (e) { return {e}; } return null; };
function errOk(e, want) {
  if (want === undefined) return true;
  if (typeof want === 'string') return String(e?.message ?? e).includes(want);
  if (want instanceof RegExp) return want.test(String(e?.message ?? e));
  if (typeof want === 'function') return e instanceof want;
  return eq(e, want);
}
const calls = f => { if (!f?.mock) throw new Error('pas une fonction simulée (vi.fn ou vi.spyOn)'); return f.mock.calls; };
function matchers(v, not) {
  const ok = (cond, msg) => assert.ok(not ? !cond : cond, (not ? 'non attendu : ' : '') + msg);
  return {
    toBe: x => ok(Object.is(v, x), show(v) + ' devrait être ' + show(x)),
    toEqual: x => ok(eq(v, x), show(v) + ' devrait égaler ' + show(x)),
    toStrictEqual: x => ok(eq(v, x), show(v) + ' devrait égaler ' + show(x)),
    toMatchObject: x => ok(sub(v, x), show(v) + ' devrait contenir ' + show(x)),
    toBeCloseTo: (x, d = 2) => ok(Math.abs(v - x) < 10 ** -d / 2, v + ' devrait être proche de ' + x),
    toBeGreaterThan: x => ok(v > x, v + ' > ' + x), toBeGreaterThanOrEqual: x => ok(v >= x, v + ' >= ' + x),
    toBeLessThan: x => ok(v < x, v + ' < ' + x), toBeLessThanOrEqual: x => ok(v <= x, v + ' <= ' + x),
    toContain: x => ok(typeof v === 'string' ? v.includes(x) : [...v].some(y => y === x), show(v) + ' devrait contenir ' + show(x)),
    toHaveLength: n => ok(v?.length === n, 'longueur ' + v?.length + ' au lieu de ' + n),
    toBeUndefined: () => ok(v === undefined, show(v) + ' devrait être undefined'),
    toBeDefined: () => ok(v !== undefined, 'valeur indéfinie'),
    toBeNull: () => ok(v === null, show(v) + ' devrait être null'),
    toBeTruthy: () => ok(!!v, show(v) + ' devrait être vrai'), toBeFalsy: () => ok(!v, show(v) + ' devrait être faux'),
    toBeInstanceOf: C => ok(v instanceof C, 'pas une instance de ' + C?.name),
    toHaveProperty: (p, x) => { const parts = Array.isArray(p) ? p : String(p).split('.'); let o = v, has = true;
      for (const k of parts) { if (o == null || !(k in Object(o))) { has = false; break; } o = o[k]; }
      ok(has && (x === undefined || eq(o, x)), 'propriété ' + p); },
    toMatch: x => ok(typeof x === 'string' ? v.includes(x) : x.test(v), show(v) + ' devrait correspondre à ' + x),
    toThrow: want => { const t = thrown(v); ok(!!t && errOk(t.e, want), 'devrait lever ' + (want ?? 'une erreur') + (t ? ' (levé : ' + (t.e?.message ?? t.e) + ')' : '')); },
    toHaveBeenCalled: () => ok(calls(v).length > 0, 'jamais appelée'),
    toHaveBeenCalledOnce: () => ok(calls(v).length === 1, calls(v).length + ' appels au lieu de 1'),
    toHaveBeenCalledTimes: n => ok(calls(v).length === n, calls(v).length + ' appels au lieu de ' + n),
    toHaveBeenCalledWith: (...a) => ok(calls(v).some(c => eq(c, a)), 'aucun appel avec ' + show(a)),
    toHaveBeenLastCalledWith: (...a) => ok(eq(calls(v).at(-1), a), 'dernier appel ' + show(calls(v).at(-1))),
    toHaveBeenCalledExactlyOnceWith: (...a) => ok(calls(v).length === 1 && eq(calls(v)[0], a), show(calls(v))),
  };
}
export function expect(v) {
  const m = matchers(v, false);
  m.not = matchers(v, true);
  // promesses : expect(p).rejects.toThrow(…) / expect(p).resolves.toEqual(…)
  m.rejects = new Proxy({}, {get: (o, k) => async (...a) => { let e; try { await v; } catch (x) { e = x; } assert.ok(e !== undefined, 'la promesse devait échouer'); return matchers(() => { throw e; }, false)[k](...a); }});
  m.resolves = new Proxy({}, {get: (o, k) => async (...a) => matchers(await v, false)[k](...a)});
  return m;
}
expect.any = C => ({[ANY]: C});
expect.arrayContaining = a => ({[CONTAINING]: a});
expect.stringContaining = x => ({[TEXT]: a => a.includes(x)});
expect.stringMatching = r => ({[TEXT]: a => (typeof r === 'string' ? new RegExp(r) : r).test(a)});
// fonctions simulées
const spies = [];
function fn(impl = () => undefined) {
  let cur = impl;
  const f = function (...a) { f.mock.calls.push(a); f.mock.lastCall = a; const r = cur.apply(this, a); f.mock.results.push({type: 'return', value: r}); return r; };
  f.mock = {calls: [], results: [], lastCall: undefined};
  f.mockImplementation = g => { cur = g; return f; };
  f.mockReturnValue = x => { cur = () => x; return f; };
  f.mockReturnThis = () => { cur = function () { return this; }; return f; };
  f.mockResolvedValue = x => { cur = () => Promise.resolve(x); return f; };
  f.mockRejectedValue = x => { cur = () => Promise.reject(x); return f; };
  return f;
}
function spyOn(obj, key) {
  const orig = obj[key], f = fn(function (...a) { return orig.apply(this, a); });
  f.mockRestore = () => { obj[key] = orig; };
  obj[key] = f; spies.push(f); return f;
}
const globals = [];
export const vi = {
  fn, spyOn,
  restoreAllMocks: () => { while (spies.length) spies.pop().mockRestore(); },
  stubGlobal: (k, x) => { globals.push([k, Object.getOwnPropertyDescriptor(globalThis, k)]); Object.defineProperty(globalThis, k, {value: x, configurable: true, writable: true}); },
  // minuteries simulées (setTimeout, setInterval, Date) : celles de node:test
  useFakeTimers: () => { mock.timers.enable({apis: ['setTimeout', 'setInterval', 'Date']}); },
  useRealTimers: () => { mock.timers.reset(); },
  advanceTimersByTimeAsync: async ms => { mock.timers.tick(ms); for (let k = 0; k < 10; k++) await Promise.resolve(); },
  unstubAllGlobals: () => { while (globals.length) { const [k, d] = globals.pop(); if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; } },
};
