// À importer en premier : les modules de l'appli créent un lecteur audio dès leur chargement.
import { FakeAudio } from './media.js';

globalThis.Audio = FakeAudio;
