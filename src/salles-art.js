// Les dessins des quatre salles de l'onglet Marcher (salles.js) : un petit décor animé par ambiance, en SVG dans le code (rien à charger).
// Les animations (css/app.css, .sa-…) s'arrêtent si le téléphone demande moins de mouvement.
const svg = (body, ratio = 'xMidYMax slice') => '<svg class="sart" viewBox="0 0 354 112" preserveAspectRatio="' + ratio + '" aria-hidden="true">' + body + '</svg>';
const win = (x, y, k) => '<rect class="sa-win sa-w' + k + '" x="' + x + '" y="' + y + '" width="6" height="8"/>';
export const ART = {
  // salle 1 : une ville la nuit, des fenêtres qui s'allument
  ville: svg('<path d="M0 112V70h30V40h26v72h10V56h34V24h30v88h12V60h28V36h40v76h14V52h30V30h30v82h10V64h30v48z" fill="#2b2357"/>' +
    win(36, 50, 1) + win(108, 34, 2) + win(118, 58, 3) + win(210, 46, 1) + win(282, 40, 2) + win(296, 70, 3) + '<circle cx="160" cy="98" r="6" fill="#a78bfa"/>'),
  // salle 2 : des collines, un sentier, le soleil qui monte
  nature: svg('<circle class="sa-sun" cx="270" cy="34" r="14" fill="#fcd34d"/><path d="M0 112L70 46l40 30 60-52 70 58 40-24 74 54z" fill="#14532d"/>' +
    '<path d="M0 112l90-40 60 20 70-30 134 50z" fill="#1f7a4a"/><path d="M40 112c40-20 90-6 120-24s70-6 100 4" stroke="#fef3c7" stroke-width="2" stroke-dasharray="4 5" fill="none"/>'),
  // salle 3 : une ligne de cœur et un cœur qui bat
  fitness: svg('<path d="M0 70h90l12-26 16 52 14-40 10 14h212" stroke="#fb923c" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>' +
    '<g class="sa-heart"><path d="M284 40c-8-10-24-4-22 9 2 10 22 22 22 22s20-12 22-22c2-13-14-19-22-9z" fill="#fb7185"/></g>', 'xMidYMid slice'),
  // salle 4 : un calendrier qui se coche, jour après jour
  training: svg('<g transform="translate(60 0)"><g fill="none" stroke="#93c5fd" stroke-width="2"><rect x="90" y="22" width="174" height="74" rx="10"/><path d="M90 42h174M124 14v16M230 14v16"/></g>' +
    '<g fill="#1e3a8a">' + [102, 134, 166, 198, 230].map(x => '<rect x="' + x + '" y="52" width="26" height="16" rx="4"/>').join('') + '<rect x="102" y="74" width="26" height="16" rx="4"/><rect x="134" y="74" width="26" height="16" rx="4"/></g>' +
    '<path d="M108 60l5 5 9-9M140 60l5 5 9-9M172 60l5 5 9-9" stroke="#60a5fa" stroke-width="2.5" fill="none" stroke-linecap="round"/><path class="sa-chk" d="M204 60l5 5 9-9" stroke="#60a5fa" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>', 'xMidYMid slice'),
};
