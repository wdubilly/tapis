// Le terrain d'une ville, d'après son dénivelé par kilomètre : plate (moins de 8 m/km, faite pour le fractionné), vallonnée, ou en montée
// (15 m/km et plus : une allure régulière, la pente fait le travail). Sans relief calculé : vallonnée. Lu par la liste des villes
// (villes.js) et par les villes offertes au départ (unlock.js).
export const TERRAINS = {plat: 'Plat · fractionné', vallon: 'Vallonné', montee: 'Montée'};
export const terrainOf = (km, m) => m === undefined ? 'vallon' : m / km < 8 ? 'plat' : m / km < 15 ? 'vallon' : 'montee';
