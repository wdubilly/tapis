// Les sons d'un lieu (gen-11, APP-011), produits par code par-dessus le murmure : klaxon, cloche, oiseau, vague, sonnette. La recette
// de la région dit lesquels et à quelle fréquence (champ `sons`, en sons par minute) ; aucun enregistrement n'est embarqué.
/** Une note : fréquence (glissée de `from` à `to`), durée et force ; une attaque et une chute douces, jamais un claquement. */
function note(context, out, { from, to = from, at = 0, seconds, gain, type = "sine" }) {
    const start = context.currentTime + at;
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.linearRampToValueAtTime(to, start + seconds);
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(gain, start + Math.min(0.04, seconds / 4));
    volume.gain.linearRampToValueAtTime(0, start + seconds);
    oscillator.connect(volume);
    volume.connect(out);
    oscillator.start(start);
    oscillator.stop(start + seconds);
}
/** Une vague : un bruit filtré qui monte puis se retire. */
function wave(context, out, random) {
    const seconds = 5;
    const buffer = context.createBuffer(1, Math.round(context.sampleRate * seconds), context.sampleRate);
    const data = buffer.getChannelData(0);
    let value = 0;
    for (let i = 0; i < data.length; i += 1) {
        value = value * 0.9 + (random() * 2 - 1) * 0.1;
        data[i] = value * Math.sin((Math.PI * i) / data.length) ** 2 * 1.6;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(out);
    source.start();
}
export const VOICES = {
    klaxon: (c, out, r) => { const f = 380 + r() * 140; for (const at of r() < 0.5 ? [0] : [0, 0.22]) for (const k of [1, 1.26]) note(c, out, { from: f * k, at, seconds: 0.16, gain: 0.12, type: "square" }); },
    sonnette: (c, out, r) => { const f = 1900 + r() * 300; for (const at of [0, 0.12, 0.24]) note(c, out, { from: f, at, seconds: 0.3, gain: 0.12 }); },
    cloche: (c, out) => { for (const at of [0, 1.6, 3.2]) for (const [k, gain] of [[1, 0.25], [2.4, 0.1], [3.9, 0.05]]) note(c, out, { from: 310 * k, at, seconds: 2.4, gain }); },
    oiseau: (c, out, r) => { const f = 2600 + r() * 1200; for (let i = 0; i < 3 + Math.floor(r() * 3); i += 1) note(c, out, { from: f, to: f * 1.25, at: i * 0.17, seconds: 0.1, gain: 0.12 }); },
    vague: (c, out, r) => { wave(c, out, r); },
};
/** Au plus un son par battement et par sorte : même une recette exagérée reste une rumeur. */
export const BEAT_S = 2;
export const MAX_PER_MINUTE = 60 / BEAT_S;
/** La valeur `sons` d'une recette, ou undefined si elle est mal formée. */
export const readSounds = (v) => (typeof v === "object" && v !== null && !Array.isArray(v) && Object.entries(v).every(([k, n]) => k in VOICES && typeof n === "number" && n >= 0 && n <= MAX_PER_MINUTE) ? v : undefined);
/** Les sons à jouer à ce battement, tirés au hasard selon leur fréquence. */
export const dueVoices = (sounds, random) => Object.entries(sounds).filter(([, perMinute]) => random() < perMinute / MAX_PER_MINUTE).map(([name]) => name);
