// Parcours commentés fournis avec l'appli, et séances de base.
import { t } from './i18n.js';
// commentaires et noms écrits en français, traduits à la création (le parcours est gardé dans la langue du moment)
export const mkStep = n => ({d:n[0]*60, s:n[1], i:n[2], say:n[3] ? t(n[3]) : ''});
export const PARCOURS = () => [
  {id:'c1', theme:'foret', name:t('Sentier forestier'), steps:[
    [4,3.8,0,'On entre dans la forêt. Échauffement tranquille, respire profondément.'],
    [6,4.6,2,'Le sentier monte doucement entre les chênes. Allonge un peu le pas.'],
    [4,4.8,5,'Une petite côte vers la clairière. Garde le buste droit et les bras actifs.'],
    [5,5,1,'Voici la clairière. Le terrain s\'aplanit, profites-en pour accélérer.'],
    [4,4.5,6,'Dernière montée jusqu\'au belvédère. Courage, la vue en vaut la peine.'],
    [4,4.6,0,'On redescend vers le ruisseau. Garde un bon rythme.'],
    [3,3.6,0,'Retour au parking. Ralentis et laisse ton souffle revenir.']].map(mkStep)},
  {id:'c2', theme:'montagne', name:t('Montée au col'), steps:[
    [5,3.8,1,'Départ du village, au pied du col. On s\'échauffe sans forcer.'],
    [6,4.2,5,'Premiers lacets. La route s\'élève au-dessus des toits.'],
    [6,4,8,'Les sapins laissent place aux alpages. Petits pas, rythme régulier.'],
    [3,4.5,3,'Replat près du chalet d\'alpage. Récupère un peu.'],
    [6,3.8,11,'Le passage le plus raide. Ne t\'accroche pas aux barres, laisse tes jambes travailler.'],
    [5,3.8,13,'Les derniers virages. On aperçoit le panneau du col !'],
    [2,4,6,'Sommet atteint ! Savoure le paysage en marchant.'],
    [7,4,0,'Descente tranquille vers la vallée. Relâche les épaules et récupère.']].map(mkStep)},
  {id:'c3', theme:'cote', name:t('Balade sur la côte'), steps:[
    [3,4,0,'Départ du port. Les bateaux tanguent, on s\'échauffe.'],
    [5,5.2,0,'Promenade le long de la plage, sur le sable dur. Marche rapide !'],
    [2,4.5,4,'On grimpe sur la dune. Pousse bien sur les talons.'],
    [5,5.5,1,'Sentier des douaniers, face au large. Tiens ce rythme.'],
    [2,4.5,5,'Petite montée vers le phare.'],
    [5,5.2,0,'Retour par la plage, le vent dans le dos.'],
    [3,3.8,0,'Arrivée au port. Ralentis doucement.']].map(mkStep)},
  {id:'c4', theme:'ville', name:t('Escaliers de la ville'), steps:[
    [4,4.2,0,'Départ de la gare. Échauffement dans les rues calmes.'],
    [2,4.3,9,'Premier escalier vers la vieille ville.'],
    [3,5.2,1,'Les quais. Marche rapide, on dépasse les passants.'],
    [2,4.2,10,'Deuxième escalier, plus long. Reste régulier.'],
    [3,5.3,1,'Grande avenue, à plat. Relance l\'allure.'],
    [2,4,12,'Le grand escalier de la basilique. C\'est le plus dur !'],
    [3,4.6,0,'Vue sur toute la ville. Récupère en marchant.'],
    [2,4.3,8,'Les petites ruelles qui montent.'],
    [4,5.2,0,'Retour le long du fleuve.'],
    [5,3.8,0,'Retour à la gare. Retour au calme.']].map(mkStep)},
];
export const BASIC = () => [
  {id:'p1', theme:'foret', name:t('Marche douce · 30 min'), steps:[[5,3.5,0],[20,4.5,2],[5,3.5,0]].map(mkStep)},
  {id:'p3', theme:'montagne', name:t('Pente 12 % · 30 min'), steps:[[3,4,3],[24,4.8,12],[3,4,0]].map(mkStep)},
];
