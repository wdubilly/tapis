// Accès à un élément de la page par son identifiant, y compris dans les écrans pas encore ouverts,
// gardés hors de la page jusqu'à leur première ouverture (views.js) : la page reste légère.
export const parked = new Set();
const inParked = id => { for (const r of parked) { const e = r.id === id ? r : r.querySelector('[id="' + id + '"]'); if (e) return e; } return null; };
export const $ = id => document.getElementById(id) ?? inParked(id);
// pause dessinée : les caractères ⏸ ⏭ manquent dans bien des polices (carré vide)
const svg = d => '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="' + d + '"/></svg>';
export const PAUSE = svg('M3 2h3.5v12H3zM9.5 2H13v12H9.5z');   // « suivant » est dessiné directement dans views/run.html
