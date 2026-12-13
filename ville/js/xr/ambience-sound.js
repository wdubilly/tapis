// Les sons d'ambiance (APP-011) : coupés par défaut, jamais joués sans un choix de l'utilisateur, et d'un volume
// plafonné pour ne jamais couvrir les bruits du réel (tapis, pièce, personne qui appelle) — risque de chute.
import { BEAT_S, VOICES, dueVoices } from "./ambience-voices.js";
/** Gain maximal du murmure de ville, même à 100 % : il reste derrière les bruits du réel. */
export const MAX_SOUND_GAIN = 0.2;
/** Longueur du murmure bouclé, en secondes. */
const LOOP_S = 4;
const SILENT = { stop: () => undefined };
/** Le gain appliqué : 0 coupe tout, 100 % reste sous le plafond, une valeur illisible coupe. */
export function soundGain(volumePct) {
    if (!Number.isFinite(volumePct))
        return 0;
    return Math.min(1, Math.max(0, volumePct / 100)) * MAX_SOUND_GAIN;
}
/** Un murmure de ville : un souffle grave de quelques secondes, bouclé (aucun fichier son embarqué). */
function murmur(context) {
    const length = Math.round(context.sampleRate * LOOP_S);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let value = 0;
    for (let i = 0; i < length; i += 1) {
        // Moyenne glissante d'un bruit : un souffle sourd, sans sifflement ni sursaut.
        value = value * 0.98 + (Math.random() * 2 - 1) * 0.02;
        data[i] = value * 4;
    }
    return buffer;
}
/** Démarre le son d'ambiance, murmure et sons du lieu (`sounds`, par minute) ; volume nul ou navigateur sans audio : aucun contexte n'est même ouvert. */
export function startAmbienceSound(win, volumePct, sounds = {}, random = Math.random) {
    const gain = soundGain(volumePct);
    if (gain <= 0 || !win?.AudioContext)
        return SILENT;
    const context = new win.AudioContext();
    const volume = context.createGain();
    volume.gain.value = gain;
    volume.connect(context.destination);
    const source = context.createBufferSource();
    source.buffer = murmur(context);
    source.loop = true;
    source.connect(volume);
    source.start();
    const beat = win.setInterval(() => { for (const name of dueVoices(sounds, random)) VOICES[name](context, volume, random); }, BEAT_S * 1000);
    // Un navigateur ne laisse sonner qu'après un geste : le premier toucher de la page réveille le son.
    const wake = () => { void context.resume(); };
    win.addEventListener("pointerdown", wake);
    return {
        stop: () => {
            win.clearInterval(beat);
            win.removeEventListener("pointerdown", wake);
            source.stop();
            void context.close();
        },
    };
}
