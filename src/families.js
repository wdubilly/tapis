// Familles de tapis reconnues à leurs services Bluetooth (relevés dans les pilotes de QZ, docs/tapis-qz.md) : reconnaître
// un tapis que Treadtrek ne pilote pas encore, le dire clairement et classer son rapport de compatibilité.
// Reconnaître n'envoie aucune commande ; le pilote de chaque famille est choisi dans src/drivers.js. Le navigateur ne montre que les services déclarés d'avance
// (optionalServices) : sans cette liste, un tapis Domyos ou WalkingPad paraît n'avoir aucun service.
const std = x => '0000' + x + '-0000-1000-8000-00805f9b34fb';

/** Famille : son nom (marques) et les services qui la signalent. Ordre : de la plus précise à la plus générale. */
export const FAMILIES = [
  {name: 'Domyos (Decathlon), Sole, Spirit, Kettler', svcs: ['49535343-fe7d-4ae5-8fa9-9fafd205e455']},
  {name: 'Kingsmith WalkingPad (A1, C2, R1…)', svcs: [std('fe00')]},
  {name: 'Kingsmith WalkingPad R2', svcs: [std('1234'), '00021234-0000-1000-8000-00805f9b34fb', '00011234-0000-1000-8000-00805f9b34fb']},
  {name: 'FitShow', svcs: [std('ae00'), std('ffe0')]},
  {name: 'ProForm, NordicTrack (iFit)', svcs: ['00001533-1412-efde-1523-785feabcd123']},
  {name: 'Nautilus', svcs: ['89e14b5e-a841-48ad-b580-935f4545fffc']},
  {name: 'Bowflex', svcs: ['edff9e80-cad7-11e5-ab63-0002a5d5c51b', 'b1216c2e-464e-4c46-b2b4-0b5c8eb23dae', '15b7bf49-1693-481e-b877-69d33ce6bafa',
    'b5c78780-cad7-11e5-b9f8-0002a5d5c51b', 'ebbe6870-d00a-4bf4-bb79-63b35bf4c6b5']},
  {name: 'Octane', svcs: ['96dc867d-7a83-4c22-b6be-6381d727aeda']},
  {name: 'Pafers', svcs: ['72d70001-501f-46f7-95f9-23846ee1aba3']},
  {name: 'True', svcs: ['a026ee07-0a7d-4ab3-97fa-f1500f9feb8b']},
  {name: 'Activio', svcs: ['e54eaa50-371b-476c-99a3-74d267e3edae']},
];
/** Les services à déclarer au navigateur pour qu'il les montre (en plus de FTMS, 0xFFF0, informations et cœur). */
export const FAMILY_SVCS = FAMILIES.flatMap(f => f.svcs);
/** La famille d'un tapis d'après la liste de ses services, ou null. */
export const familyOf = ids => FAMILIES.find(f => f.svcs.some(s => (ids || []).includes(s)))?.name || null;
