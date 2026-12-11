import test from 'node:test';
import assert from 'node:assert/strict';
import { tcx } from '../src/tcx.js';

const r = {at: Date.UTC(2023, 10, 15, 8), name: 'A & B', dur: 120, km: 0.2, kcal: 12.4, hrAvg: 110, hrMax: 120, load: 5,
  samples: [[0, 3.6, 0, 100], [10, 3.6, 10, 0], [20, 7.2, 5, 120]]};
test('export TCX : en-tête, totaux, points avec altitude, distance, vitesse et pouls', () => {
  const x = tcx(r);
  assert.match(x, /<Id>2023-11-15T08:00:00Z<\/Id>/); assert.match(x, /<TotalTimeSeconds>120</); assert.match(x, /<DistanceMeters>200</); assert.match(x, /<Calories>12</);
  assert.match(x, /<AverageHeartRateBpm><Value>110/); assert.match(x, /<MaximumHeartRateBpm><Value>120/); assert.match(x, /A &amp; B · tapis · lest 5 kg/);
  assert.equal((x.match(/<Trackpoint>/g) || []).length, 3); assert.equal((x.match(/<HeartRateBpm>/g) || []).length, 2); assert.match(x, /<ns3:Speed>2.00</);
  assert.match(x, /<Time>2023-11-15T08:00:20Z<\/Time><AltitudeMeters>101.0<\/AltitudeMeters><DistanceMeters>200.0</);
});
test('export TCX : sans point, sans pouls ni lest', () => {
  const x = tcx({at: 0, name: 'Simple', dur: 60, km: 0, kcal: 5, samples: undefined});
  assert.doesNotMatch(x, /HeartRate/); assert.doesNotMatch(x, /<Trackpoint>/); assert.match(x, /Simple · tapis</);
  const y = tcx({at: 0, name: 'Plat', dur: 60, km: 0, kcal: 5, samples: [[0, 0, 0, 0], [10, 0, 0, 0]]}); assert.match(y, /<DistanceMeters>0.0</);
});
