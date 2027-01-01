// Gras hakselen, zonder browser: jij wisselt de bek, rijdt zwaden van het hooiland op en een personeelslid rijdt de kipper ernaast.
// Hij brengt een volle vracht over de brug naar de kuilplaat en komt terug.
import assert from 'node:assert/strict';
import { dorp } from './dorp.mjs';
import { Bijrijder } from '../src/bijrijder.js';
import { plek } from '../src/erf.js';
import { Hakselaar } from '../src/hakselaar.js';
import { Kuilplaat, wand } from '../src/kuilplaat.js';
import { Land } from '../src/land.js';
import { Maiskipper } from '../src/maiskipper.js';
import { LAADPLEK } from '../src/maisplek.js';
import { Maiswerk } from '../src/maiswerk.js';
import { Oogster } from '../src/oogster.js';
import { Rit } from '../src/rit.js';
import { laadModel } from '../src/voertuig.js';

const DT = 1 / 30,
  hoek = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  hooiSom = (L) => L.vak.reduce((s, n, i) => s + (i % 2 ? n : 0), 0);

for (const vorm of ['klein', 'groot']) {
  const M = dorp(),
    land = new Land(),
    S = { x: 0, z: 0, kijk: 0, t: {}, joy: [0, 0], zet: (x, z, kijk) => Object.assign(S, { x, z, kijk }) },
    R = Object.assign(new Rit({ M, S, kaart: null, naam: () => '' }), { vorm }),
    t = await R.haal('trekker'),
    [k, tr, h] = await Promise.all(['gelekipper', 'trekker', 'hakselaar'].map((n) => laadModel(M.L, n))),
    W = new Maiskipper(M, k, tr, land, {}),
    H = new Hakselaar(M, h),
    A = new Maiswerk(H, W);
  land.halverwege();
  const plaat = (M.kuilplaat = new Kuilplaat());
  plaat.wagens = () => [t, W];
  M.muurBij = wand;
  M.leven = [W, H];
  M.vloot = [t];
  W.verzet(plek(5));
  W.toon(true);
  W.plaats();
  t.motor = true;
  t.toon(true);
  t.neerzetten(LAADPLEK.x, LAADPLEK.z, LAADPLEK.kijk);
  W.koppel(t);
  assert.ok(t.hang(W));
  const O = R.erbij(new Oogster(M, H)),
    B = new Bijrijder(M, W, H, A);
  O.motor = true;
  A.neemOver(O);
  // de bek wisselen: smaller, en zo blijft hij ook na een beeld
  const breed = H.breed;
  A.zetBek(true);
  assert.ok(H.gras && H.breed < breed - 1 && O.omtrek && A.soort === 'gras');
  // welke bek erbij hoort hangt af van het land waar je staat
  for (const [[x, z], wil] of [
    [[LAADPLEK.x, LAADPLEK.z], 'mais'],
    [land.uit(5, 20), 'gras'],
    [land.uit(5, land.lang + 4), 'gras'],
    [[100, 0], null],
  ]) {
    O.neerzetten(x, z, 0);
    O.tik(DT);
    A.tik(DT);
    assert.equal(A.hoort, wil, `bek bij ${x}, ${z}`);
  }
  // over de brug past hij
  for (let z = -178; z >= -204; z -= 0.5) assert.ok(O.past(7.5, z, 0), `de hakselaar past niet over de brug bij ${z}`);
  W.tik(DT);
  // een restje maïs gaat niet door het gras
  W.vol = 0.2;
  W.inhoud = 'mais';
  O.neerzetten(...land.uit(2.5, 14), Math.atan2(-land.langs[0], -land.langs[1]));
  t.neerzetten(...land.uit(7.2, 19.6), O.kijk);
  assert.ok(!A.past(W), 'er mag geen gras bij de maïs');
  W.vol = 0;
  assert.ok(A.past(W), 'een lege kipper is goed voor gras');

  let sprongen = 0,
    tijd = 0,
    p = 2.5,
    heen = 1;
  const zet = t.neerzetten.bind(t);
  t.neerzetten = (...a) => {
    sprongen++;
    zet(...a);
  };
  const som = hooiSom(land);
  /** over de drie zwaden heen en weer, met een ruime bocht erbuiten */
  const jij = () => {
    const [P, Q] = land.naar(O.x, O.z);
    if (heen > 0 ? Q > 146 : Q < 4) {
      heen = -heen;
      p += 5;
      const [x, z] = land.uit(p, heen > 0 ? 3 : 147);
      O.neerzetten(x, z, Math.atan2(-land.langs[0] * heen, -land.langs[1] * heen));
    }
    const [x, z] = land.uit(p, Q + heen * 7),
      mis = hoek(Math.atan2(O.x - x, O.z - z) - O.kijk);
    O.in.stuur = Math.max(-1, Math.min(1, -Math.atan((6.1 * Math.sin(mis)) / 7) / O.wat.uitslag));
    O.wil = true;
    O.in.gas = 1;
    return P;
  };
  const stap = () => {
    jij();
    B.tik(DT);
    t.tik(DT);
    O.tik(DT);
    W.tik(DT);
    A.tik(DT);
    plaat.tik(DT);
    tijd += DT;
  };
  while (B.wat === 'mee' && tijd < 400) stap();
  assert.ok(
    W.volGeladen && W.inhoud === 'gras',
    `de kipper raakt niet vol met gras: ${W.vol} na ${Math.round(tijd)} s`,
  );
  assert.ok(som - hooiSom(land) > 1e5, 'het gras ligt er nog');
  const vol = Math.round(tijd);
  while (W.vrachten < 1 && tijd < 700) stap();
  assert.equal(W.vrachten, 1, `de vracht komt niet op de kuilplaat: ${B.wat} ${t.x} ${t.z}`);
  const weg = Math.round(tijd);
  assert.ok(
    Math.abs(plaat.stand.gras.vrachten - 1) < 1e-6 && !plaat.stand.mais.vrachten,
    'het gras ligt in het verkeerde vak',
  );
  assert.equal(W.opslag, 0, 'gras telt niet bij de maïs van de kamer');
  while (!(B.wat === 'mee' && W.vol > 0) && tijd < 1000) stap();
  assert.ok(W.vol > 0, `hij komt niet terug: ${B.wat} ${t.x} ${t.z}`);
  assert.ok(sprongen <= 3, `je collega kwam er ${sprongen} keer niet door`);
  // stap je uit, dan blijft hij staan; ben je echt weg, dan staat hij weer klaar voor de maïs
  A.neemOver(null);
  O.motor = false;
  const stond = [H.x, H.z];
  for (let i = 0; i < 30; i++) A.tik(DT);
  assert.deepEqual([H.x, H.z, H.gras], [...stond, true]);
  W.verzet({ x: W.x + 400, z: W.z, kijk: W.kijk });
  A.tik(DT);
  assert.ok(!H.gras && !A.gras && H.breed === breed && Math.hypot(H.x - LAADPLEK.x, H.z - LAADPLEK.z) < 20);
  console.log(
    vorm,
    `vol na ${vol} s, gelost na ${weg} s, weer aan het laden na ${Math.round(tijd)} s, ${sprongen} sprongen`,
  );
}
