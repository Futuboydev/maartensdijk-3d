// Schade van een ander zien: eerst het rekenwerk met twee dorpen en een slechte lijn, dan twee bezoekers in een kamer.
//   node test/samenschade.mjs             beelden komen in werk/samen_stuk_*.png
//   MOB=1 node test/samenschade.mjs       de tweede bezoeker heeft een telefoon
//   BEELD=0 node test/samenschade.mjs     zonder beelden
import assert from 'node:assert/strict';
import { dorp } from './dorp.mjs';
import { maakStand } from '../src/samen.js';
import { Schade } from '../src/schade.js';
import { eigenSchade, keurSchade } from '../src/samenschade.js';
import { bezoeker, fouten, klaar, mob } from './bezoekers.mjs';

// ---- rekenen, zonder browser ----
{
  for (const raar of [null, 1, 'x', undefined]) assert.equal(keurSchade(raar), null);
  const leeg = keurSchade({ v: [99, 1], d: 'x', om: [[1, 2]], hek: [[NaN, 0, 0, 1, 1, 1]], blik: {}, wrak: [1, 2, 3] });
  assert.deepEqual(leeg, { v: null, d: [], om: [], hek: [], blik: [], wrak: null });
  const veel = keurSchade({
    v: [3, 7],
    d: Array(99).fill([1, 1, 1, 9]),
    om: Array(999).fill([1, 2, 3, 4, 1e9, -5]),
    hek: Array(99).fill([1e9, 0, 0, 1, 1, 1]),
    blik: Array(99).fill([1, 1, 1, 9]),
    wrak: { s: Array(14).fill(0), t: 1 },
  });
  assert.deepEqual([veel.v, veel.d.length, veel.om.length, veel.hek.length, veel.blik.length], [[3, 1], 6, 40, 0, 8]);
  assert.deepEqual(veel.om[0], [1, 2, 0.6, 0.8, 60, 0]);
  assert.ok(veel.d[0][3] <= 0.24 && veel.blik[0][3] <= 0.2 && !veel.wrak);

  // twee dorpen met dezelfde paal en dezelfde schutting
  const maak = () => {
    const M = dorp(),
      gebeurd = [],
      { terrein } = M,
      paal = [-500, 200, 0, 1, 0, 0],
      zet = (x, z) => {
        const [x0, y0, w, , r] = terrein.h || M.I.h,
          i = Math.floor((x - x0) / r),
          j = Math.floor((-z - y0) / r);
        terrein.bots[j * Math.ceil(w / 8) + (i >> 3)] |= 1 << (i & 7);
      };
    M.D = { L: [{ naam: 'bord', l: [paal], n: 0 }], ververs() {} };
    M.W = {
      hekBij: (x, z, ruim) => (Math.abs(z - 260) < ruim && Math.abs(x + 500) < 90 ? [x, 260, 1, 0, false] : null),
    };
    zet(paal[0], paal[1]);
    for (let x = -540; x <= -460; x += 0.2) zet(x, 260);
    const S = new Schade(M, {
      om: () => gebeurd.push('om'),
      op: () => gebeurd.push('op'),
      hek: (g) => g && gebeurd.push('hek'),
    });
    return { M, S, paal, gebeurd };
  };
  const A = maak(),
    B = maak(),
    wagen = {
      soort: 'auto',
      x: -500,
      z: 201,
      kijk: 0,
      v: 12,
      voet: [0.95, 2.2],
      schade: 0.3,
      deuken: [[0.5, 0.6, -2, 0.1]],
    };
  let wrak = null;
  const post = () => JSON.parse(JSON.stringify(eigenSchade(A.S, [[1, 0.5, 2, 0.1]], wagen, wrak))),
    // een op de drie berichten komt niet aan
    tellen = (n, hoor = true) => {
      for (let t = 0; t < n; t++) {
        A.S.tik(1, A.x ?? -500, 200);
        B.S.tik(1, B.x ?? -500, 200);
        if (hoor && t % 3) B.S.vanAnder(1, keurSchade(post()));
      }
    };
  A.S.gaatOm([...A.S.bij(-500, 200, 1)][0], wagen, 0, 1);
  const gat = (x) => {
    const g = { x, z: 260, dx: 0, dz: 1, lx: 1, lz: 0, vaart: 12, cellen: A.S.vrij(x, 260, 1.25, [1, 0]), t: 0 };
    A.S.gaten.push(g);
  };
  gat(-500);
  assert.ok(B.M.vast(-500, 200) && B.M.vast(-500, 260));
  tellen(3);
  assert.equal(B.paal[3], 0, 'de paal staat bij de ander nog');
  assert.ok(!B.M.vast(-500, 200) && !B.M.vast(-500, 260), 'je botst nog tegen iets dat om ligt');
  assert.ok(B.M.vast(-496, 260), 'het gat is te groot');
  assert.deepEqual(B.gebeurd, ['om', 'hek']);
  // wat van een ander is stuurt hij niet zelf ook nog rond
  const terug = keurSchade(eigenSchade(B.S, [], null, null));
  assert.deepEqual([terug.om, terug.hek, terug.v], [[], [], null]);
  // zolang het bij de een om ligt, ligt het ook bij de ander om, ook als die er ver vandaan is
  B.x = 3000;
  tellen(300);
  assert.equal(B.S.stuk.length + B.S.gaten.length, 2);
  assert.deepEqual(B.gebeurd, ['om', 'hek'], 'het valt nog een keer om');
  // de een gaat weg: bij hem komt het terug, en daarna bij de ander
  A.x = 3000;
  tellen(6);
  assert.deepEqual([A.S.stuk.length, B.S.stuk.length, B.S.gaten.length, B.paal[3]], [0, 0, 0, 1]);
  assert.ok(B.M.vast(-500, 200) && B.M.vast(-500, 260));
  // iemand die uit de kamer gaat, laat niets voor altijd liggen
  A.x = B.x = -500;
  A.S.gaatOm([...A.S.bij(-500, 200, 1)][0], wagen, 0, 1);
  tellen(3);
  assert.equal(B.paal[3], 0);
  B.x = 3000;
  tellen(100, false);
  assert.equal(B.paal[3], 1, 'de paal blijft voor altijd weg');
  // er passen maar zes gaten in beeld; die van jezelf gaan voor, en niets flappert
  B.x = -500;
  for (let i = 0; i < 6; i++) gat(-530 + i * 8);
  B.gebeurd.length = 0;
  tellen(9);
  assert.equal(B.S.gaten.length, 6);
  B.S.gaten.shift();
  B.S.gaten.push({ x: -465, z: 260, t: 0, cellen: [] });
  const voor = B.gebeurd.length;
  tellen(30);
  assert.equal(B.S.gaten.length, 6);
  assert.equal(B.gebeurd.length, voor, 'het hek vliegt steeds opnieuw in het rond');
  // een wrak: alleen iets waar je in kunt crashen, en met hooguit zes deuken
  wrak = { s: maakStand('heli', 0, { x: 1, y: 0, z: 2, kijk: 1 }), t: 1, d: [[1, 1, 1, 9]] };
  const goed = keurSchade(post()).wrak;
  assert.deepEqual([goed.s[2], goed.t, goed.d], [1, 1, [[1, 1, 1, 0.24]]]);
  for (const soort of ['loop', 'weg', 'parachute']) {
    wrak.s = maakStand(soort, 0, { x: 1, z: 2, kijk: 1 });
    assert.equal(keurSchade(post()).wrak, null);
  }
}
console.log('rekenen goed');

const A = await bezoeker('A'),
  B = await bezoeker('B', mob);
const samen = async (ms) => {
  for (const eind = Date.now() + ms; Date.now() < eind;) await Promise.all([A.stap(), B.stap()]);
};
/** lopen tot het zover is */
const tot = async (q, f, wat) => {
  for (let i = 0; i < 80; i++) {
    if (await q.p.evaluate(f)) return;
    await samen(300);
  }
  assert.fail(
    wat + ' ' + (await q.p.evaluate(() => JSON.stringify([__md.R.v?.soort, __md.R.v?.total, __md.R.v?.schade]))),
  );
};
for (const q of [A, B])
  await q.p.addInitScript(() => localStorage.setItem('md_progressie', JSON.stringify({ voertuigen: ['auto'] })));
await Promise.all([A.open(), B.open()]);
await A.p.click('#b_samen');
await A.p.click('#sm_maak');
await A.wacht(() => __md.SM.aan);
const code = await A.p.textContent('#sm_kamer');
await A.p.click('#samen .dicht');
await B.p.evaluate(() => document.querySelector('#b_samen').click());
await B.p.fill('#sm_code', code);
await B.p.press('#sm_code', 'Enter');
await B.wacht(() => __md.SM.aan);
await B.p.evaluate(() => document.querySelector('#samen .dicht').click());
for (const q of [A, B]) {
  await q.p.evaluate(() => document.querySelector('#loop')?.click());
  await q.p.evaluate(() => __md.M.laadDak());
}
await A.p.evaluate(() => document.querySelector('#b_auto').click());
await A.wacht(() => __md.R.v?.soort === 'auto' && __md.SD);
await B.wacht(() => __md.SD);

// A rijdt een bord omver, en B staat ernaast
const plek = await A.p.evaluate(() => {
  const { M, R } = __md,
    { v } = R;
  for (const [x, z] of M.D.alle('bord').filter((i) => i[3] && Math.hypot(i[0], i[1]) < 700))
    for (let n = 0; n < 16; n++) {
      const k = (n * Math.PI) / 8,
        op = (d) => [x + Math.sin(k) * d, z + Math.cos(k) * d];
      if (![-9, -5, 5, 7, 9, 11, 13].every((d) => v.past(...op(d), k))) continue;
      v.neerzetten(...op(12), k);
      return [x, z, k];
    }
  return null;
});
assert.ok(plek, 'geen bord gevonden');
await samen(1500);
const ver = await B.p.evaluate(([x, z, k]) => {
  // schuin achter het bord, met je gezicht naar waar hij aankomt
  const { S } = __md,
    X = x + Math.cos(k) * 5 - Math.sin(k) * 7,
    Z = z - Math.sin(k) * 5 - Math.cos(k) * 7;
  S.zet(X, Z, Math.atan2(X - x, Z - z));
  __frame(3);
  return Math.hypot(S.x - X, S.z - Z);
}, plek);
assert.ok(ver < 5, 'B staat niet bij het bord: ' + ver);
await tot(B, () => __md.SM.gasten.G.get(0)?.v?.soort === 'auto', 'B ziet de auto van A niet');
const heel = await B.p.evaluate(() => [__md.SD.S.stuk.length, __md.SM.gasten.G.get(0).v.U.uDeuken.value]);
assert.deepEqual(heel, [0, 0]);
await B.foto('stuk_voor');
await A.p.evaluate(() => {
  const { R, SD } = __md;
  R.v.motor = true;
  R.v.v = 12;
  for (let t = 0; t < 1.6; t += 1 / 60) {
    Object.assign(R.v.in, { gas: 0, rem: t > 1 ? 1 : 0, stuur: 0, hand: 0, turbo: 0, tempo: null });
    SD.S.voor(R.v, 1 / 60);
    R.v.tik(1 / 60);
  }
  R.v.v = 0;
  Object.assign(R.v.in, { gas: 0, rem: 0 });
});
assert.ok(await A.p.evaluate(() => __md.SD.S.stuk.length > 0));
await tot(B, () => __md.SD.S.stuk.length > 0, 'bij B staat het bord nog');
// Op een trage computer gaan er in 2,5 seconden soms maar een paar spelbeelden voorbij.
await tot(
  B,
  () => {
    const { SD, SM } = __md;
    return SD.om.get(SD.S.stuk[0])?.hoek > 1 && SM.gasten.G.get(0)?.v?.U.uDeuken.value > 0;
  },
  'bij B valt het bord niet om of ontbreken de deuken',
);
const om = await B.p.evaluate(() => {
  const { SD, SM, SX } = __md,
    [q] = SD.S.stuk;
  return {
    plek: q.i.slice(0, 2),
    van: q.om.van,
    hoek: SD.om.get(q)?.hoek,
    deuken: SM.gasten.G.get(0).v.U.uDeuken.value,
    eigen: SX.lees(),
  };
});
assert.ok(Math.hypot(om.plek[0] - plek[0], om.plek[1] - plek[1]) < 0.1 && om.van === 0, JSON.stringify(om));
assert.ok(om.hoek > 1 && om.deuken > 0, JSON.stringify(om));
await B.foto('stuk_bord');

// veel schade: B ziet hem roken; een geparkeerde auto krijgt bij B ook een deuk
await A.p.evaluate(() => {
  const { R, SD } = __md;
  R.v.schade = 0.95;
  R.v.motor = true;
  SD.S.deuk(R.v, [0.6, 0.6, -2], 0.9);
  SD.S.deuk(R.v, [-0.9, 0.7, 0.4], 0.9);
  const [x, z] = __md.M.D.alle('auto')[0];
  SD.auto(x, 0.55, z, 0.8);
});
await tot(
  B,
  () => {
    // onderweg kan A ook al een andere auto hebben geraakt
    const { M, SD } = __md,
      [x, z] = M.D.alle('auto')[0],
      { uDeuk, uDeuken } = M.D.mat.uniforms;
    return (
      SD.wolk.pufjes.length > 4 && uDeuk.value.slice(0, uDeuken.value).some((d) => Math.hypot(d.x - x, d.z - z) < 0.1)
    );
  },
  'B ziet geen rook of geen deuk',
);
await samen(1500);
await B.p.evaluate(() => {
  // de testcomputer tekent te traag: de rook krijgt hier even de tijd om op te stijgen
  const { SD, SX, S } = __md;
  for (let i = 0; i < 60; i++) {
    SX.tik(1 / 30, S.x, S.z);
    SD.tik(1 / 30, null, S.x, S.z);
  }
  __frame(1);
});
await B.foto('stuk_rook');
// gemaakt: ook bij B weer heel
await A.p.evaluate(() => __md.SD.S.heel(__md.R.v));
await tot(B, () => !__md.SM.gasten.G.get(0).v.U.uDeuken.value, 'bij B blijven de deuken staan');
// total loss: B ziet een wolk
await B.p.evaluate(() => (__md.SD.wolk.pufjes.length = 0));
await A.p.evaluate(() => (__md.R.v.total = true));
await tot(B, () => __md.SD.wolk.pufjes.length > 5, 'B ziet geen wolk van de total loss');
// en daarna staat het wrak er, op dezelfde plek en met de deuken; A staat ernaast
await tot(A, () => !!__md.CR.wrak, 'A heeft geen wrak: ');
const echt = await A.p.evaluate(() => [__md.CR.wrak.x, __md.CR.wrak.z, __md.CR.wrak.deuken.length]);
await tot(B, () => !!__md.SX.W.L.get(0)?.wie.v, 'B ziet het wrak van A niet');
await samen(1500);
const wrak = await B.p.evaluate(() => {
  const { SX, SM } = __md,
    { v } = SX.W.L.get(0).wie;
  return {
    x: v.x,
    z: v.z,
    zien: v.g.visible,
    deuken: v.U.uDeuken.value,
    soort: v.soort,
    hij: SM.gasten.G.get(0).soort,
  };
});
assert.ok(Math.hypot(wrak.x - echt[0], wrak.z - echt[1]) < 0.1, JSON.stringify([wrak, echt]));
assert.deepEqual([wrak.zien, wrak.deuken, wrak.soort, wrak.hij], [true, echt[2], 'auto', 'loop']);
await B.p.evaluate(() => {
  const { S, SX, SD } = __md,
    { v } = SX.W.L.get(0).wie,
    X = v.x + 6,
    Z = v.z + 6;
  S.zet(X, Z, Math.atan2(X - v.x, Z - v.z));
  for (let i = 0; i < 60; i++) {
    SX.tik(1 / 30, S.x, S.z);
    SD.tik(1 / 30, null, S.x, S.z);
  }
  __frame(3);
});
await B.foto('stuk_wrak');
// het is hard, maar niet als het bovenop jou verschijnt: dan moet je er eerst uit kunnen
const hard = await B.p.evaluate(() => {
  const { S, SX, M } = __md,
    q = SX.W.L.get(0),
    { v } = q.wie,
    zijn = __md.SM.gasten.G.get(0),
    raak = (x, z) => !!SX.W.raak(x, z, v.h ?? 0),
    uit = [raak(v.x, v.z), !!M.hinder(v.x, v.z, S), raak(v.x + 4, v.z + 4), SX.W.hindernissen().length];
  q.hard = false;
  SX.W.tik(0.01, v.x, v.z);
  uit.push(raak(v.x, v.z), !!zijn);
  SX.W.tik(0.01, v.x + 9, v.z);
  uit.push(raak(v.x, v.z));
  return uit;
});
assert.deepEqual(hard, [true, true, false, 1, false, true, true]);
// en echt ertegenaan lopen: je komt er niet doorheen
const loop = await B.p.evaluate(() => {
  const { S, SX } = __md,
    { v } = SX.W.L.get(0).wie;
  let dichtst = 9;
  S.zet(v.x + 6, v.z, Math.PI / 2);
  S.t.v = 1;
  for (let i = 0; i < 150; i++) {
    S.tik(1 / 30);
    dichtst = Math.min(dichtst, Math.hypot(S.x - v.x, S.z - v.z));
  }
  S.t.v = 0;
  return [dichtst, v.voet[0]];
});
assert.ok(loop[0] > loop[1] - 0.1, 'je loopt door het wrak: ' + loop);
// A gaat ver weg, dan is het opgeruimd, ook bij B
await A.p.evaluate(() => __md.S.zet(__md.S.x + 400, __md.S.z, 0));
await tot(A, () => !__md.CR.wrak, 'bij A blijft het wrak staan');
await tot(B, () => !__md.SX.W.L.size, 'bij B blijft het wrak staan');
// uit de kamer: niets blijft hangen
await B.p.evaluate(() => __md.SM.stop());
await B.stap(3);
assert.equal(await B.p.evaluate(() => __md.SX.van.size), 0);
assert.equal(fouten(), 0);
console.log('goed');
await klaar();
process.exit();
