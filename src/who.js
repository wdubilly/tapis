// Prénom de la personne, pour s'adresser à elle dans les messages vocaux (« , Wilfried » ou rien).
import { set } from './store.js';

export const who = () => set.name ? ', ' + set.name : '';
