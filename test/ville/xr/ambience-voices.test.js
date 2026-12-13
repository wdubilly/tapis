import { describe, expect, it } from "../../helpers/vitest.js";
import { RECIPE, styleOf } from "../../../ville/js/city/region-palette.js";
import { BEAT_S, MAX_PER_MINUTE, VOICES, dueVoices, readSounds } from "../../../ville/js/xr/ambience-voices.js";
import { startAmbienceSound } from "../../../ville/js/xr/ambience-sound.js";
/** Un contexte audio qui note ce qu'on lui demande : sources lancées et force maximale de chaque note. */
function fakeAudio() {
    const log = { notes: [], buffers: 0, stopped: 0, resumed: 0, closed: 0 };
    const param = (onPeak = () => undefined) => ({ value: 0, setValueAtTime: () => undefined, linearRampToValueAtTime: (v) => { onPeak(v); } });
    const context = {
        currentTime: 1, sampleRate: 100, destination: {},
        createGain: () => ({ gain: param((v) => { if (v > 0) log.notes[log.notes.length - 1].gain = v; }), connect: () => undefined }),
        createOscillator: () => { const o = { type: "", frequency: param(), connect: () => undefined, start: (at) => { o.at = at; }, stop: (at) => { o.end = at; } }; log.notes.push(o); return o; },
        createBuffer: (_c, length) => ({ getChannelData: () => (log.data = new Float32Array(length)) }),
        createBufferSource: () => ({ connect: () => undefined, start: () => { log.buffers += 1; }, stop: () => { log.stopped += 1; } }),
        resume: () => { log.resumed += 1; return Promise.resolve(); }, close: () => { log.closed += 1; return Promise.resolve(); },
    };
    const win = { AudioContext: function AudioContextDouble() { return context; }, listeners: {}, beats: [],
        setInterval: (f, ms) => { win.beats.push([f, ms]); return 7; }, clearInterval: (id) => { win.cleared = id; },
        addEventListener: (type, f) => { win.listeners[type] = f; }, removeEventListener: (type) => { delete win.listeners[type]; } };
    return { context, log, win };
}
describe("sons d'un lieu (gen-11)", () => {
    it("APP-011: chaque son est bref, doux et borné", () => {
        for (const [name, play] of Object.entries(VOICES)) for (const r of [0.1, 0.9]) {
            const { context, log } = fakeAudio();
            play(context, {}, () => r);
            expect(log.notes.length + log.buffers).toBeGreaterThan(0);
            expect(log.notes.every((n) => n.gain <= 0.25 && n.end > n.at && n.end - context.currentTime < 7)).toBe(true);
            if (name === "vague") expect(Math.max(...log.data.map(Math.abs))).toBeLessThanOrEqual(1.6);
        }
    });
    it("APP-011: la recette dit les sons de chaque région ; un son inconnu ou trop fréquent est refusé", () => {
        expect(styleOf([73.85, 18.51]).sons.klaxon).toBeGreaterThan(styleOf([51.53, 25.28]).sons.klaxon);
        expect(Object.values(RECIPE.regions).filter((r) => r.sons).length).toBeGreaterThan(3);
        expect([{ oiseau: 4 }, {}, { sirene: 1 }, { oiseau: -1 }, { oiseau: MAX_PER_MINUTE + 1 }, { oiseau: "x" }, null, [], 3].map(readSounds)).toEqual([{ oiseau: 4 }, {}, undefined, undefined, undefined, undefined, undefined, undefined, undefined]);
        expect(dueVoices({ klaxon: MAX_PER_MINUTE, cloche: 1 }, () => 0.5)).toEqual(["klaxon"]);
    });
    it("APP-011: les sons battent avec le murmure, se réveillent au premier geste et se taisent à l'arrêt", () => {
        const { log, win } = fakeAudio();
        const sound = startAmbienceSound(win, 50, { oiseau: MAX_PER_MINUTE }, () => 0.5);
        expect([log.buffers, log.notes.length, win.beats[0][1]]).toEqual([1, 0, BEAT_S * 1000]);
        win.beats[0][0]();
        expect(log.notes.length).toBeGreaterThan(2);
        win.listeners.pointerdown();
        expect(log.resumed).toBe(1);
        sound.stop();
        expect([win.cleared, log.stopped, log.closed, Object.keys(win.listeners)]).toEqual([7, 1, 1, []]);
    });
});
