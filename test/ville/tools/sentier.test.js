import test from 'node:test';
import assert from 'node:assert/strict';
import { climbOf, cutAt, gpxOf, main, placesAlong, queryOf, sampleLine, slugOf, stitch } from '../../../tools/sentier.ts';

// trois chemins d'un sentier vers l'est : le premier à l'envers, le deuxième dans le bon sens, le troisième à l'envers ; une variante
const W = (id, pts) => ({type: 'way', id, geometry: pts.map(([lon, lat]) => ({lon, lat}))});
const els = [
  {type: 'relation', id: 7, members: [{type: 'way', ref: 1, role: ''}, {type: 'way', ref: 2, role: ''}, {type: 'way', ref: 9, role: 'alternative'}, {type: 'node', ref: 5, role: ''}, {type: 'way', ref: 3, role: ''}, {type: 'way', ref: 404, role: ''}]},
  W(1, [[3.002, 45], [3.001, 45], [3, 45]]), W(2, [[3.002, 45], [3.003, 45]]), W(3, [[3.005, 45], [3.004, 45], [3.003, 45]]), W(9, [[9, 9], [9.1, 9]]),
  {type: 'node', lat: 45.0001, lon: 3.0041, tags: {name: 'Saint-Privat'}}, {type: 'node', lat: 45, lon: 3.0002, tags: {name: 'Le Puy'}}, {type: 'node', lat: 45, lon: 3, tags: {}}];

test('sentier : la demande à OpenStreetMap (relations, chemins, villages proches)', () => {
  assert.equal(queryOf([7, 8]), '[out:json][timeout:600];relation(id:7,8)->.t;(.t;rel(r.t););->.r;way(r.r)->.w;.r out body;.w out geom;node(around.w:300)[place~"^(village|town|city)$"];out;');
});
test('sentier : les chemins mis bout à bout dans l\'ordre de la relation, retournés au besoin, sans variante ni doublon', () => {
  assert.deepEqual(stitch(els, [7]), [[3, 45], [3.001, 45], [3.002, 45], [3.003, 45], [3.004, 45], [3.005, 45]]);
  assert.deepEqual(stitch([W(1, [[3, 45], [3.001, 45]]), W(2, [[3.001, 45], [3.002, 45]]), {type: 'relation', id: 1, members: [{type: 'way', ref: 1, role: ''}, {type: 'way', ref: 2, role: ''}]}], [1]),
    [[3, 45], [3.001, 45], [3.002, 45]], 'déjà dans le bon sens');
  assert.deepEqual(stitch(els, [123]), [], 'relation absente : rien');
  const top = {type: 'relation', id: 70, members: [{type: 'relation', ref: 7, role: ''}, {type: 'relation', ref: 71, role: 'alternative'}, {type: 'relation', ref: 7, role: ''}, {type: 'node', ref: 1, role: ''}]};
  assert.deepEqual(stitch([...els, top, {type: 'relation', id: 71, members: [{type: 'way', ref: 9, role: ''}]}], [70]), stitch(els, [7]), 'tronçons dépliés, une seule fois, sans variante');
});
test('sentier : les villages dans l\'ordre du tracé ; le dénivelé ; le fichier GPX ; le nom de fichier et la ligne des exemples', () => {
  const line = stitch(els, [7]);
  assert.deepEqual(placesAlong(els, line).map(p => [p.name, p.i]), [['Le Puy', 0], ['Saint-Privat', 4]]);
  assert.equal(climbOf([100, 110, 105, 120]), 25);
  assert.equal(cutAt(placesAlong(els, line), 'saint privat'), 5, 'coupé au village, sans accents ni majuscules'); assert.equal(cutAt(placesAlong(els, line), 'Conques'), 0);
  const g = gpxOf('GR 65 & co', [[3, 45], [3.001, 45.5]], [100, 120.25], [{name: 'Le "Puy"', at: [3, 45]}]);
  assert.match(g, /<license>https:\/\/opendatacommons.org\/licenses\/odbl\/<\/license>/); assert.match(g, /<wpt lat="45.000000" lon="3.000000"><name>Le &quot;Puy&quot;<\/name><\/wpt><trk><name>GR 65 &amp; co<\/name>/);
  assert.match(g, /<trkpt lat="45.500000" lon="3.001000"><ele>120.3<\/ele><\/trkpt><\/trkseg><\/trk><\/gpx>\n$/);
  assert.equal(slugOf('GR 65 : du Puy-en-Velay à Conques'), 'gr-65-du-puy-en-velay-a-conques');
  assert.equal(sampleLine('gr65.gpx', "Chemin d'Arles", 203.44, 4120), "['gr65.gpx', 'Chemin d\\'Arles', 203.4, 4120]");
});
test('sentier : sans numéro ou sans nom, le mode d\'emploi', async () => {
  assert.match(await main(['123']), /^Usage : npm run sentier/); assert.match(await main(['GR 65']), /^Usage/);
});
