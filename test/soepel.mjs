// De automatische beeldkwaliteit op nagebootste apparaten: is het beeld snel vloeiend, en blijft het dat ook?
import assert from 'node:assert/strict';
import { Object3D, Scene } from 'three';
import { snoei } from '../src/snoei.js';
import { Regelaar } from '../src/soepel.js';

const TOP = { laag: 0.62, midden: 0.62, hoog: 0.76, ultra: 1 },
  ZWAAR = { laag: 0.45, midden: 1, hoog: 1.9, ultra: 4.5 };
/** drie minuten spelen; een beeld kost vast + punt x resolutie, en het scherm toont er hooguit zestig per seconde */
function speel({ vast, punt, vol = 0, stand = 'ultra', tik = false }) {
  const R = new Regelaar(),
    u = { traag: 0, laatTraag: 0, vloeiend: null };
  let schaal = TOP[stand],
    krimp = 1;
  for (let nu = 0, vorig = 0; nu < 180000;) {
    const werk = (vast + (punt * schaal * schaal + vol) * krimp * krimp) * ZWAAR[stand],
      dt = Math.max(1, Math.ceil(werk / 16.67 - 0.02)) * 16.67;
    nu += dt;
    if (dt > 20) {
      u.traag += dt;
      if (nu > 30000) u.laatTraag += dt;
      vorig = nu;
    } else if (u.vloeiend === null && nu - vorig > 3000) u.vloeiend = vorig;
    if (!R.voeg(dt, nu, stand)) continue;
    const q = R.oordeel(nu, { stand, schaal, top: TOP[stand], tik, krimp });
    if (q?.krimp) krimp = q.krimp;
    if (q?.schaal) schaal = q.schaal;
    if (q?.stand) (([stand, schaal, krimp] = [q.stand, TOP[q.stand], 1]), R.nieuw(nu));
  }
  return { ...u, stand, schaal: +schaal.toFixed(2), krimp: +krimp.toFixed(2) };
}
const APPARAAT = {
  snel: { vast: 1, punt: 2 },
  'laptop zonder videokaart': { vast: 7, punt: 34 },
  'gewone telefoon': { vast: 9, punt: 32, tik: true },
  'net te zwakke telefoon': { vast: 12, punt: 90, tik: true },
  // hier paste de op een na hoogste resolutie wel, en probeerde hij de hoogste steeds opnieuw
  'telefoon op het randje': { vast: 12, punt: 75, tik: true },
  // tien beelden per seconde op zeer hoog, en de nabewerking van het hele beeld weegt zwaar
  'laptop met tien beelden': { vast: 4, punt: 9, vol: 9 },
  'oude laptop': { vast: 5, punt: 40, vol: 32 },
  'oude telefoon': { vast: 22, punt: 26, tik: true },
};
for (const [naam, a] of Object.entries(APPARAAT)) {
  const u = speel(a);
  console.log(naam.padEnd(26), JSON.stringify(u));
  assert.ok(u.vloeiend !== null && u.vloeiend < 15000, `${naam}: het duurt te lang voor het beeld vloeiend is`);
  assert.ok(u.laatTraag < 150000 * 0.05, `${naam}: het blijft haperen`);
}
assert.equal(speel(APPARAAT.snel).stand, 'ultra', 'Een snel apparaat hoort op zeer hoog te blijven');

// wat verborgen is kost geen rekenwerk, en staat goed zodra je het weer ziet
const wereld = new Scene(),
  auto = new Object3D(),
  wiel = new Object3D();
wiel.matrixAutoUpdate = false;
wiel.matrix.makeTranslation(1, 0, 0);
wiel.matrixWorldNeedsUpdate = true;
wereld.add(auto.add(wiel));
snoei(wereld);
const plek = () => (wereld.updateMatrixWorld(), wiel.matrixWorld.elements[12]);
assert.equal(plek(), 1);
auto.visible = false;
auto.position.x = 5;
assert.equal(plek(), 1, 'Een verborgen auto hoort niet doorgerekend te worden');
auto.visible = true;
assert.equal(plek(), 6, 'Na het tonen staat het wiel verkeerd');
wereld.position.x = 10;
auto.visible = false;
plek();
auto.visible = true;
assert.equal(plek(), 16, 'De wereld verschoof terwijl de auto weg was');
console.log('goed');
