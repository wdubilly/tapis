import { describe, expect, it } from './helpers/vitest.js';
import { bandOf, kindOf, tapOf, track } from '../src/usage.js';
describe('mesure anonyme de l\'usage (Umami)', () => {
  it('envoie un événement nommé ; sans Umami, ou si son script échoue, rien ne se passe', () => {
    const sent = [];
    globalThis.umami = {track: (n, d) => sent.push([n, d])};
    track('séance lancée', {type: 'plan'});
    expect(sent).toEqual([['séance lancée', {type: 'plan'}]]);
    globalThis.umami = {track: () => { throw new Error('bloqué'); }};
    expect(() => track('x')).not.toThrow();
    delete globalThis.umami;
    expect(() => track('x')).not.toThrow();
  });
  it('le type de séance, le genre de tapis (jamais son nom) et la durée arrondie', () => {
    expect([kindOf({city: 'rome'}), kindOf({planKey: 'p5'}), kindOf({route: []}), kindOf({})]).toEqual(['ville 3D', 'plan', 'parcours GPX', 'programme']);
    expect([tapOf(null), tapOf({manual: true}), tapOf({name: 'Simulateur'}), tapOf({name: 'FTMS (standard)'})]).toEqual(['aucun', 'sans Bluetooth', 'simulateur', 'vrai tapis']);
    expect([bandOf(300), bandOf(900), bandOf(2400), bandOf(4000)]).toEqual(['moins de 10 min', '10 à 30 min', '30 à 60 min', 'plus d\'une heure']);
  });
});
