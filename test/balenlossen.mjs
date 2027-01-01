// Balen lossen in de groene schuur zonder beeld: rijd je naar binnen, en rollen ze dan van de wagen naar hun plek?
//   node test/balenlossen.mjs
import assert from 'node:assert/strict';
import { dorp, langs } from './dorp.mjs';
import { Balen } from '../src/balen.js';
import { LOSZONE, opslagvak, volgorde } from '../src/baalopslag.js';
import { KIJK, MAAT, naarDorp, naarSchuur } from '../src/schuur.js';
import { knipGevel } from '../src/schuurgevel.js';
import { Hallen, Schuurhal, erbijHal } from '../src/schuurhal.js';
import { Rit } from '../src/rit.js';
import { laadModel } from '../src/voertuig.js';

const DT = 1 / 60,
  M = dorp(),
  hal = new Schuurhal();
{
  const [x, z] = naarDorp(8, 0);
  assert.ok(M.vast(x, z), 'de schuur was al open');
}
hal.maakOpen(M.terrein);
erbijHal(M.terrein, hal);
const model = await laadModel(M.L, 'balen'),
  wiel = await laadModel(M.L, 'trekker');

let BL, t, gezegd;
/** een volle wagen achter de trekker op (l, r) in maten van de schuur; graden = 0 recht naar binnen */
async function begin(l, r, graden, { vorm = 'klein', aantal = 8, ik = 0 } = {}) {
  M.leven = [];
  M.vloot = [];
  gezegd = [];
  const S = { t: {}, joy: [0, 0], zet() {} };
  t = await Object.assign(new Rit({ M, S, kaart: null, naam: () => '' }), { vorm }).haal('trekker');
  BL = new Balen(M, { zeg: (...a) => gezegd.push(a) }).begin(model, wiel, { schaduw() {}, bij() {} });
  BL.kring.ik = ik;
  t.motor = true;
  t.toon(true);
  t.zetKar(null);
  t.neerzetten(...naarDorp(l, r), KIJK + (graden * Math.PI) / 180);
  BL.koppel(t);
  const past = t.hang(BL.wagen);
  BL.L.filter((b) => b.groep === 'land' && !b.draagt)
    .slice(0, aantal)
    .forEach((b, i) => BL.opVak(b, i));
  BL.tik(0);
  return past;
}
const stap = (dt = DT) => {
  t.tik(dt);
  BL.tik(dt);
};
/** lossen en wachten tot alles stil ligt; kijkt onderweg of er niets door elkaar of door de wagen gaat */
function los(dt = DT) {
  const lading = [...BL.vakken].filter((b) => b);
  let n = 0,
    kruist = 0,
    dicht = 9,
    beelden = 0;
  BL.lossen();
  for (; n < 60; n += dt) {
    stap(dt);
    const rolt = lading.filter((b) => b.waar === 'rolt');
    for (const b of rolt) {
      const [v, l] = BL.wagen.in(b.p.x, b.p.z);
      beelden++;
      if (v > -2.2 && v < 3.5 && Math.abs(l) < 1.45) kruist++;
      for (const o of rolt) if (o.i > b.i) dicht = Math.min(dicht, Math.hypot(o.p.x - b.p.x, o.p.z - b.p.z));
    }
    if (BL.wagen.rustig && lading.every((b) => b.waar === 'ligt')) break;
  }
  return { n, kruist: kruist / Math.max(1, beelden), dicht, lading };
}

// ---- de opening en de binnenkant ----
assert.ok(MAAT.deur * 2 > 5.5 && MAAT.deurhoog > 3.6, 'de deuropening is niet ruim');
assert.deepEqual(
  [...volgorde()].sort((a, b) => a - b),
  Array.from({ length: 24 }, (_, i) => i),
);
assert.notEqual(volgorde(0)[0], volgorde(1)[0], 'twee spelers beginnen op dezelfde plek');
{
  const [x, z] = naarDorp(8, 0),
    [a, b] = naarDorp(-6, 0);
  assert.ok(hal.binnen(x, z) && !hal.binnen(a, b));
  assert.ok(hal.plafond(x, z) < MAAT.nok && hal.plafond(a, b) === undefined);
  const H = new Hallen([{ binnen: () => false, dak() {}, plafond() {}, balk() {}, naast: (...p) => p }, hal]);
  assert.ok(H.binnen(x, z) && H.plafond(x, z) === hal.plafond(x, z) && H.dak(x, z, 2) === 0);
  assert.notDeepEqual(H.naast(x, z), [x, z]);
}

// ---- rijden: erin en er weer uit, met de grote en de kleine trekker ----
for (const vorm of ['klein', 'groot']) {
  assert.ok(await begin(-16, 0.3, 0, { vorm }), 'de trekker past niet voor de deur');
  const geraakt = langs(
    t,
    stap,
    [
      [-4, 0.3],
      [4, 0.3],
      [15, 0.3],
    ].map((p) => (([x, z]) => [x, -z])(naarDorp(...p))),
    2.6,
  );
  const [l] = naarSchuur(t.x, t.z),
    [w] = naarSchuur(BL.wagen.x, BL.wagen.z);
  console.log(vorm, 'naar binnen: trekker op', l.toFixed(1), 'm, wagen op', w.toFixed(1), 'm, geraakt', geraakt);
  assert.ok(geraakt !== null && l > 12 && w > 4, 'met de wagen kom je niet binnen');
  for (const k in t.in) t.in[k] = 0;
  for (let i = 0; i < 180; i++) ((t.in.rem = t.v > 0.35 ? 1 : 0), stap());
  t.in.rem = 0;
  const { n, kruist, lading } = los();
  console.log('  gelost in', n.toFixed(0), 's, door de wagen', (kruist * 100).toFixed(0) + '%', gezegd.at(-1));
  assert.equal(BL.binnen, 8);
  assert.equal(BL.gebracht, 8);
  assert.ok(kruist < 0.03, 'de balen rollen door de wagen');
  assert.equal(new Set(lading.map((b) => opslagvak(b.p.x, b.p.z))).size, 8);
  // achteruit er weer uit, recht naar achteren
  for (let i = 0; i < 20 / DT && naarSchuur(t.x, t.z)[0] > -3; i++) {
    t.in.rem = 1;
    const scheef = Math.atan2(Math.sin(t.kijk - BL.wagen.kijk), Math.cos(t.kijk - BL.wagen.kijk));
    t.in.stuur = Math.max(-1, Math.min(1, scheef * 2));
    stap();
  }
  t.in.rem = t.in.stuur = 0;
  assert.ok(naarSchuur(t.x, t.z)[0] < -2, 'achteruit kom je er niet meer uit');
}

// ---- overal in de zone: binnen, buiten, achteruit, schuin en dwars ----
for (const [l, r, graden] of [
  [18, 0.3, 0],
  [8, 0.3, 0],
  [3, -0.5, 0],
  [-4, 0, 0],
  [-10, 3, 20],
  [-9, -3, -25],
  [0, 0.3, 180],
  [-14, 0.5, 180],
  [-10, 1, 90],
  [-12, -2, -90],
]) {
  const past = await begin(l, r, graden);
  if (!past) {
    console.log('past niet', l, r, graden);
    continue;
  }
  assert.ok(BL.losKlaar, `op ${l}, ${r} mag je niet lossen`);
  const { n, kruist, dicht } = los();
  console.log(
    `${l}, ${r}, ${graden}°: ${n.toFixed(0)} s, door de wagen ${(kruist * 100).toFixed(0)}%, tussen twee balen ${dicht.toFixed(2)} m`,
  );
  assert.equal(BL.binnen, 8, `op ${l}, ${r} komt niet alles binnen`);
  assert.equal(BL.aantal, 0);
  assert.equal(gezegd.filter((z) => z[0] === 'binnen').length, 1, 'er wordt meer dan een keer afgerekend');
  assert.ok(n < 45, 'het duurt te lang');
  // niets telt nog een keer als je doorrijdt of nog eens op de knop drukt
  BL.lossen();
  for (let i = 0; i < 120; i++) stap();
  assert.equal(BL.gebracht, 8);
}

// ---- buiten de zone telt het niet, en een lading die er niet bij past blijft op de wagen ----
await begin(LOSZONE.van - 14, 0, 0);
assert.ok(!BL.losKlaar);
await begin(-4, 0, 0);
for (let i = 0; i < 2; i++) {
  los();
  BL.L.filter((b) => !BL.thuis(b) && !b.draagt)
    .slice(0, 8)
    .forEach((b, k) => BL.opVak(b, k));
}
los();
console.log('na drie ladingen liggen er', BL.L.filter((b) => BL.thuis(b)).length);
assert.equal(BL.vrijeVakken().length, 0);

// ---- een trage computer doet er even lang over ----
{
  const duur = [];
  for (const dt of [1 / 60, 1 / 5]) {
    await begin(8, 0.3, 0);
    duur.push(los(dt).n);
    assert.equal(BL.binnen, 8);
  }
  console.log('lossen bij 60 en 5 beelden per seconde', duur.map((d) => d.toFixed(0)).join(' en '), 's');
  assert.ok(Math.abs(duur[0] - duur[1]) < 3);
}

// ---- de gevel: alleen de deur is weg, de rest van de muur staat er nog ----
{
  const punten = [],
    zet = (l, r, y) => {
      const [x, z] = naarDorp(l, r);
      punten.push([x, y, z]);
      return punten.length - 1;
    },
    // een wand van twee driehoeken met een deur ervoor
    w = [zet(0, 7, 0), zet(0, -7, 0), zet(0, -7, 5), zet(0, 7, 5)],
    d = [zet(-0.05, 2, 0), zet(-0.05, -2, 0), zet(-0.05, -2, 3.5), zet(-0.05, 2, 3.5)],
    k = Array.from({ length: 6 }, (_, i) => [zet(-0.1, -2.2 + i * 0.01, 0), zet(-0.1, -2, 0), zet(-0.1, -2, 3.5)]),
    I = [w[0], w[1], w[2], w[0], w[2], w[3], d[0], d[1], d[2], d[0], d[2], d[3], ...k.flat()],
    [cx, cz] = naarDorp(0, 0),
    b = {
      cx,
      cy: -cz,
      p: new Int16Array(punten.flatMap(([x, y, z]) => [(x - cx) * 100, y * 100, (z - cz) * 100, 0].map(Math.round)))
        .buffer,
      n: new Int8Array(punten.length * 4).buffer,
      u: new Int16Array(punten.length * 2).buffer,
      k: new Uint8Array(punten.flatMap((_, i) => [9, 9, 9, i < 4 ? 0 : 82])).buffer,
      i: new Uint16Array(I).buffer,
    },
    nieuw = knipGevel(b, ['damwand', 'beton']);
  const P = new Int16Array(b.p),
    J = new Uint16Array(b.i);
  let vlak = 0;
  for (let q = 0; q < J.length; q += 3) {
    const [a, c, e] = [0, 1, 2].map((j) => {
      const v = J[q + j];
      return [naarSchuur(cx + P[v * 4] / 100, cz + P[v * 4 + 2] / 100)[1], P[v * 4 + 1] / 100];
    });
    const groot = Math.abs((c[0] - a[0]) * (e[1] - a[1]) - (e[0] - a[0]) * (c[1] - a[1])) / 2;
    if (groot < 0.01) continue;
    vlak += groot;
    const m = [0, 1].map((j) => (a[j] + c[j] + e[j]) / 3);
    assert.ok(Math.abs(m[0]) > MAAT.deur || m[1] > MAAT.deurhoog, 'er staat nog wand in de opening');
  }
  console.log('gevel:', nieuw, 'nieuwe vlakken,', vlak.toFixed(1), 'm²');
  assert.ok(Math.abs(vlak - (14 * 5 - (MAAT.deur * 2 + 0.04) * (MAAT.deurhoog + 0.02))) < 0.6);
}
console.log('balen lossen klopt');
