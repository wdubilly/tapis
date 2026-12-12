// Accès à un élément de la page par son identifiant, y compris dans les écrans pas encore ouverts,
// gardés hors de la page jusqu'à leur première ouverture (views.js) : la page reste légère.
export const parked = new Set();
const inParked = id => { for (const r of parked) { const e = r.id === id ? r : r.querySelector('[id="' + id + '"]'); if (e) return e; } return null; };
export const $ = id => document.getElementById(id) ?? inParked(id);
