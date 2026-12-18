// La ville 3D ne se dessine que si son cadre est à l'écran : sur un autre écran de l'appli (cadre caché, ou écran rangé hors de la
// page), chaque image coûterait au téléphone sans rien montrer, et rendait les menus lents à répondre.
/** Vrai si l'élément est dans la page et affiché (un ancêtre caché ne lui laisse aucune boîte). */
export const onScreen = (el) => el.isConnected && el.getClientRects().length > 0;
