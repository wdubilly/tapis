// Export TCX (Strava, Garmin Connect…).
import { esc } from './format.js';

// export TCX (Strava, Garmin Connect…) : un point toutes les 10 s, distance et altitude cumulées depuis la vitesse et la pente
export function tcx(r) {
  const s = r.samples || [], iso = t => new Date(r.at + t * 1000).toISOString().replace(/\.\d+Z$/, 'Z');
  let d = 0, z = 0; const pts = s.map((x, k) => { if (k) { const dt = x[0] - s[k - 1][0], v = s[k - 1][1] / 3.6; d += v * dt; z += v * dt * Math.max(0, s[k - 1][2]) / 100; } return [x, d, z]; });
  const f = d > 0 && r.km > 0 ? r.km * 1000 / d : 1;
  return '<?xml version="1.0" encoding="UTF-8"?>\n<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2" xmlns:ns3="http://www.garmin.com/xmlschemas/ActivityExtension/v2">' +
    '<Activities><Activity Sport="Other"><Id>' + iso(0) + '</Id><Lap StartTime="' + iso(0) + '"><TotalTimeSeconds>' + r.dur + '</TotalTimeSeconds>' +
    '<DistanceMeters>' + Math.round(r.km * 1000) + '</DistanceMeters><Calories>' + Math.round(r.kcal) + '</Calories>' +
    (r.hrAvg ? '<AverageHeartRateBpm><Value>' + r.hrAvg + '</Value></AverageHeartRateBpm><MaximumHeartRateBpm><Value>' + r.hrMax + '</Value></MaximumHeartRateBpm>' : '') +
    '<Intensity>Active</Intensity><TriggerMethod>Manual</TriggerMethod><Track>' +
    pts.map(([x, dd, zz]) => '<Trackpoint><Time>' + iso(x[0]) + '</Time><AltitudeMeters>' + (100 + zz).toFixed(1) + '</AltitudeMeters><DistanceMeters>' + (dd * f).toFixed(1) + '</DistanceMeters>' +
      (x[3] > 0 ? '<HeartRateBpm><Value>' + x[3] + '</Value></HeartRateBpm>' : '') +
      '<Extensions><ns3:TPX><ns3:Speed>' + (x[1] / 3.6).toFixed(2) + '</ns3:Speed></ns3:TPX></Extensions></Trackpoint>').join('') +
    '</Track></Lap><Notes>' + esc(r.name + ' · tapis' + (r.load ? ' · lest ' + r.load + ' kg' : '')) + '</Notes></Activity></Activities></TrainingCenterDatabase>';
}
