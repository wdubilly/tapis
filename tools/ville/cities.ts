// Les villes à extraire, décrites par des données dans `data/villes.json` (seule source) : ajouter une ville, c'est lancer
// la commande unique `npm run city` (scripts/create-city.ts), qui écrit son entrée, son extrait, sa boucle et ses matériaux.
// © contributeurs OpenStreetMap, licence ODbL.
import catalog from "../../ville/data/villes.json" with { type: "json" };
import { extract } from "./extract-souq.ts";

export type Retour = "aller-retour" | "boucle";

export interface CityDescription {
  /** L'identifiant de l'itinéraire dans l'application, aussi celui de sa bibliothèque de matériaux. */
  itinerary: string;
  /** Le titre de la carte d'accueil (par défaut le nom) et la ligne qui situe la balade sous ce titre. */
  label: string;
  /** Le titre en anglais (par défaut le même). */
  labelEn: string;
  /** La longueur de la boucle (km), écrite par la commande. */
  lengthKm?: number;
  /** Le dénivelé positif de la boucle (m), écrit avec son relief. */
  climbM?: number;
  /** Les montées soutenues seules (m) : le terrain affiché (plat, vallonné, montée) sans les ponts ni les rampes. */
  hillM?: number;
  place: string;
  name: string;
  bbox: { south: number; west: number; north: number; east: number };
  userAgent: string;
  /** Fichier de l'extrait, relatif à `app/` ; la boucle est à côté, suffixée `-boucle`. */
  file: string;
  /** Une autre boucle de la même ville (courte, longue…) : la ville de départ (sa clé dans le catalogue), le genre de boucle, et son
   *  fichier de boucle à elle, à côté de l'extrait qu'elle partage. */
  variantOf?: string;
  variant?: string;
  loop?: string;
  /** Départ, étapes et arrivée en [latitude, longitude], et le retour : par le même chemin ou par un chemin qui évite l'aller. */
  route: { points: number[][]; return: Retour };
}

export type CityId = keyof typeof catalog;

export const CITIES = catalog as Record<CityId, CityDescription>;

export const loopFileOf = (city: Pick<CityDescription, "file" | "loop">): string => city.loop ?? city.file.replace(/\.json$/, "-boucle.json");

/** Interroge Overpass pour la ville donnée et rend le texte de son fichier d'extrait. */
export const extractCity = (fetchFn: typeof fetch, city: CityDescription): Promise<string> => extract(fetchFn, city.bbox, city.userAgent);
