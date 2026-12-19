import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done, flush } from './helpers/setup.js';
import { device, named, withBt } from './helpers/devs.js';
import { connect } from '../src/connection.js';
import { FAMILIES, FAMILY_SVCS, familyOf } from '../src/families.js';
import { checks, diagnose, report } from '../src/diag.js';
import { ctx } from '../src/store.js';

const DOMYOS = '49535343-fe7d-4ae5-8fa9-9fafd205e455';
test('familles : reconnues à leurs services, déclarées au navigateur, identifiants en minuscules et complets', () => {
  assert.equal(familyOf([DOMYOS]), 'Domyos (Decathlon), Sole, Spirit, Kettler');
  assert.equal(familyOf(['0000fe00-0000-1000-8000-00805f9b34fb']), 'Kingsmith WalkingPad (A1, C2, R1…)'); assert.equal(familyOf(['00001234-0000-1000-8000-00805f9b34fb']), 'Kingsmith WalkingPad R2');
  assert.equal(familyOf(['0000aaaa-0000-1000-8000-00805f9b34fb']), null); assert.equal(familyOf(undefined), null);
  for (const s of FAMILY_SVCS) assert.match(s, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.equal(new Set(FAMILIES.map(f => f.name)).size, FAMILIES.length);
});
test('tapis d\'une famille connue sans pilote pour ce modèle : demandé au navigateur, reconnu, dit clairement ; rien ne lui est envoyé ; rapport parti une seule fois', async () => {
  const e = await setup(); const d = withBt(e, device('UART-INCONNU', named(DOMYOS, 0xaaaa, {}))); d.id = 'dom'; let asked;
  e.nav.bluetooth.requestDevice = async o => { asked = o; return d; };
  let sent = 0; globalThis.fetch = async () => { sent++; return {ok: true}; };
  const p = connect(); await flush(); await flush();
  assert.ok(asked.optionalServices.includes(DOMYOS)); assert.equal(ctx.dev, null);
  assert.match(e.el('proto').innerHTML, /Tapis reconnu : Domyos \(Decathlon\)[^<]*pas encore le piloter/);
  e.el('dlgok').onclick?.(); await p; await flush(); assert.equal(sent, 1); assert.match(e.el('dlgt').textContent, /ne semble pas compatible/); e.el('dlgok').onclick();
  assert.deepEqual(JSON.parse(e.storage.getItem('tapis.reported')), ['dom', 'nom:UART-INCONNU']); assert.equal(JSON.parse(e.storage.getItem('tapis.known') || '[]').length, 0);   // jamais proposé comme tapis connu
  await connect(); await flush(); assert.equal(sent, 1);   // second essai : pas de second rapport
  d.id = 'autre-id'; await connect(); await flush(); assert.equal(sent, 1); done();   // revenu sous un autre identifiant : reconnu à son nom
});
test('test de compatibilité d\'un tapis reconnu mais non piloté : « Non compatible », famille nommée dans le bilan et le rapport', async () => {
  await setup(); ctx.dev = null; ctx.btDevice = {name: 'UART-INCONNU'}; ctx.svcIds = [DOMYOS];
  const c = await diagnose(async () => {}); assert.equal(c.verdict, 'non'); assert.equal(c.family, 'Domyos (Decathlon), Sole, Spirit, Kettler');
  assert.ok(checks(c).some(([m, l]) => m === '✗' && /Tapis reconnu : Domyos/.test(l))); assert.match(report(c), /Famille : Domyos/);
  ctx.svcIds = []; const u = await diagnose(async () => {}); assert.equal(u.family, null); assert.match(report(u), /Famille : –/); done();
});
