// Un mot sur chaque ville en 3D (villes.js, sous « Le parcours ») : ce qu'on y voit, le genre de terrain, et la façon d'y marcher que
// propose sa séance (fractionné sur le plat, allure qui varie quand ça vallonne, allure régulière en montée). Écrit en français, traduit par les dictionnaires (src/lang).
import { t } from './i18n.js';

export const ABOUT = {
  'doha-souq-waqif': 'Un petit tour dans les ruelles couvertes du souk : tout plat et court, idéal pour une première séance ou un fractionné tranquille.',
  'doha-corniche': 'Un aller-retour face à la mer le long de la baie : une longue ligne droite plate, faite pour enchaîner les accélérations.',
  'pune-vieille-ville': 'Les rues animées de la vieille ville, autour de ses temples et de ses marchés : un circuit court et plat, pour marcher sans forcer.',
  'pune-fc-road': 'FC Road puis Jangli Maharaj Road, deux grandes rues commerçantes : du plat d\'un bout à l\'autre, parfait pour un fractionné.',
  'rome': 'Places, fontaines et ruelles du centre historique : un terrain plat, pour une séance en fractionné au milieu des monuments.',
  'paris': 'De l\'île de la Cité au Louvre, par les quais et les ponts de la Seine : de petites montées aux ponts, une allure qui varie doucement.',
  'erevan': 'Les grandes avenues et les places de pierre rose du centre : presque plat, idéal pour un fractionné régulier.',
  'manhattan': 'Midtown, entre les gratte-ciel, en blocs bien droits : parfaitement plat, chaque carrefour rythme tes accélérations.',
  'venise': 'Du Rialto à Saint-Marc, par les ruelles et les ponts des canaux : plat, mais chaque pont fait une petite bosse.',
  'port-louis': 'Du front de mer à la citadelle, au pied des montagnes : un parcours vallonné, qui alterne allure tranquille et petites accélérations.',
  'porto': 'De la Ribeira à Gaia par le pont Dom-Luís : ça grimpe fort sur les rives du Douro, une allure régulière et la pente fait le travail.',
  'podgorica': 'La vieille ville puis la colline boisée de Gorica : une belle montée au milieu, une allure qui varie avec le relief.',
  'cisterna': 'Du palais Caetani aux places d\'une petite ville du Latium : un terrain plat et calme, pour un fractionné sans surprise.',
  'porto-san-giorgio': 'De la vieille ville au bord de l\'Adriatique : un parcours plat qui finit face à la mer, fait pour le fractionné.',
  'viana-do-castelo': 'Du centre historique au fort, le long du fleuve Lima : plat et aéré, idéal pour enchaîner les accélérations.',
  'vidauban-chateauneuf': 'Une vraie rando dans les collines du Var, sur les chemins de Châteauneuf : longue et en montée, une allure régulière de marcheur.',
  'londres-westminster': 'Big Ben, Westminster et Buckingham, par les parcs : tout plat, pour un fractionné au fil des monuments.',
  'tokyo-asakusa': 'Autour du temple Sensō-ji et le long de la Sumida : un quartier plat et vivant, parfait pour un fractionné.',
  'barcelone-gothique': 'Les Ramblas puis les ruelles du quartier gothique : de légères pentes vers la mer, une allure qui varie doucement.',
  'amsterdam-canaux': 'Du Dam aux canaux, de pont en pont : un terrain plat comme la Hollande, fait pour le fractionné.',
  'marrakech-medina': 'Jemaa el-Fna et les souks de la médina : un dédale tout plat, pour un fractionné au milieu des échoppes.',
  'florence-centre': 'Du Duomo au Ponte Vecchio, de part et d\'autre de l\'Arno : quelques montées, une allure qui varie avec les rues.',
  'marseille-vieux-port': 'Du Vieux-Port à Notre-Dame-de-la-Garde : une grosse montée vers la Bonne Mère, une allure régulière et la pente fait le travail.',
  'san-francisco-collines': 'Chinatown puis les rues raides de Russian Hill : ça monte sec, une allure régulière et souffle long.',
  'lisbonne-alfama': 'De la Baixa aux ruelles de l\'Alfama : on grimpe vers les belvédères, une allure régulière et la pente fait le travail.',
  'dubrovnik-remparts': 'Le Stradun et les ruelles en escaliers au pied des remparts : un terrain vallonné, une allure qui varie.',
  'miami-ocean-drive': 'Ocean Drive et les façades Art déco, au bord de la plage : parfaitement plat, idéal pour un fractionné au soleil.',
  'bruxelles-grand-place': 'De la Grand-Place au Sablon, entre ville basse et ville haute : quelques montées courtes, une allure qui varie.',
  'quebec-vieux-quebec': 'Du Château Frontenac au Petit-Champlain, entre haute et basse ville : ça monte, une allure régulière et la pente fait le travail.',
  'lyon-fourviere': 'Du Vieux-Lyon à la colline de Fourvière : une montée franche vers la basilique, une allure régulière de grimpeur.',
};
/** Le texte d'une ville dans la langue de l'appli ; rien pour une ville toute neuve. */
export const aboutOf = id => ABOUT[id] ? t(ABOUT[id]) : '';
