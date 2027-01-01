// Samen drones onderscheppen: eerst twee vliegers en een toeschouwer op een slechte lijn, dan twee bezoekers in een kamer.
//   node test/samendrones.mjs      MOB=1 = de tweede bezoeker heeft een telefoon      BEELD=0 = zonder beelden      REKEN=1
import assert from 'node:assert/strict';
import { Drones, GOLVEN, PLEKKEN } from '../src/drones.js';
import { keurDrones, Samendrones } from '../src/samendrones.js';

const DT = 1 / 30,
  ALLE = GOLVEN.reduce((n, g) => n + g.drones, 0),
  hoekje = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---- rekenen, zonder browser ----
{
  for (const raar of [null, 1, {}, { spel: 1, nr: 9, golf: 0 }, { spel: 1, nr: 0, golf: 3 }])
    assert.equal(keurDrones(raar), null);
  const q = keurDrones({
    ...{ spel: 5, nr: 1, golf: 0, tijd: 1e9, neer: [1, 99, 'x'], d: [[1, 2], Array(11).fill(1e6)] },
    r: [[1, 7, 0, 0, 0, 0, 0, 0, 0, 0]],
  });
  assert.deepEqual([q.tijd, q.neer, q.d, q.r, q.baas], [600, [1], [], [], false]);

  let tel = 7;
  const kans = () => (tel = (tel * 16807) % 2147483647) / 2147483647,
    maak = (id, vliegt) => {
      const W = new Drones(kans, () => 5),
        q = { id, W, vliegt, er: {}, klaar: [], post: [], kijk: id ? 2 : 0, h: 0, v: 150 };
      q.j = { x: 0, y: 260, z: 0, nx: 0, ny: 0, nz: -1, vx: 0, vy: 0, vz: 0 };
      q.BL = {
        W,
        get v() {
          return q.vliegt ? q.j : null;
        },
        op: { bezig: () => false, eigen: () => vliegt, melding: () => (q.gemeld = (q.gemeld || 0) + 1) },
        maakBeeld() {},
        gebeurt: ([wat]) => (q.er[wat] = (q.er[wat] || 0) + 1),
        klaar: (n) => q.klaar.push(n),
        weg: () => W.rust(),
      };
      q.SM = { id, aan: true, gasten: { G: new Map() }, lijn: { stuurDrones: (b) => q.post.push(JSON.stringify(b)) } };
      q.V = new Samendrones(q.SM, q.BL);
      return q;
    },
    /** de neus naar het doel draaien en schieten, net als in drones.mjs */
    vlieg = (q) => {
      const { W, j } = q,
        d = W.doel,
        wil = d ? Math.atan2(-(d.x - j.x), -(d.z - j.z)) : q.kijk,
        op = d ? Math.atan2(d.y - j.y, Math.hypot(d.x - j.x, d.z - j.z)) : 0;
      q.v += ((Math.abs(hoekje(wil - q.kijk)) > 0.6 ? 90 : 150) - q.v) * DT;
      q.kijk += Math.max(-64 / q.v, Math.min(64 / q.v, hoekje(wil - q.kijk) * 1.5)) * DT;
      q.h += Math.max(-0.5, Math.min(0.5, op - q.h)) * DT * 2;
      const n = [-Math.sin(q.kijk) * Math.cos(q.h), Math.sin(q.h), -Math.cos(q.kijk) * Math.cos(q.h)];
      Object.assign(j, { nx: n[0], ny: n[1], nz: n[2], vx: n[0] * q.v, vy: n[1] * q.v, vz: n[2] * q.v });
      for (const a of 'xyz') j[a] += j['v' + a] * DT;
      return d && (W.wapen === 'kanon' ? W.afstand < 700 && Math.abs(W.naast(j, d)[0]) < 0.14 : W.vast && !W.was);
    },
    lijn = [];
  let nu = 0;
  /** een op de vier berichten raakt kwijt, de rest is een tot twee tiende onderweg */
  const stap = (L) => {
    nu += DT;
    for (const q of L) {
      const vuur = q.vliegt && q.W.aan && vlieg(q);
      for (const [wat, w] of q.W.tik(DT, q.vliegt ? q.j : null, !!vuur)) {
        if (wat === 'klaar') q.BL.klaar(w);
        else q.BL.gebeurt([wat]);
      }
      q.V.tik(DT);
      for (const b of q.post.splice(0))
        for (const r of L) if (r !== q && kans() > 0.25) lijn.push({ op: nu + 0.1 + kans() * 0.1, van: q.id, r, b });
    }
    for (const m of lijn.filter((m) => m.op <= nu)) m.r.V.hoor(m.van, keurDrones(JSON.parse(m.b)));
    for (let i = lijn.length; i--;) if (lijn[i].op <= nu) lijn.splice(i, 1);
  };
  const begin = (q) => {
    const p = q.W.start(1);
    Object.assign(q.j, { x: p.x, z: p.z + 1700 });
    return p;
  };
  {
    const A = maak(0, true),
      B = maak(1, true),
      C = maak(2, false),
      L = [A, B, C],
      p = begin(A);
    Object.assign(B.j, { x: p.x - 300, z: p.z - 1700 });
    for (let i = 0; i < 2 / DT; i++) stap(L);
    assert.ok(B.W.gast && C.W.gast && B.W.drones.length === 4, 'de drones van A zijn er niet bij iedereen');
    assert.deepEqual([B.gemeld, C.gemeld], [1, undefined], 'alleen wie een F-35 heeft hoort ervan');
    let ergst = 0,
      raket = 0;
    for (let i = 0; i < 600 / DT && !(A.W.klaar && B.W.klaar && C.W.klaar); i++) {
      stap(L);
      for (const d of B.W.drones) {
        const e = A.W.drones.find((o) => o.i === d.i);
        if (e) ergst = Math.max(ergst, Math.hypot(d.x - e.x, d.y - e.y, d.z - e.z));
      }
      raket = Math.max(raket, C.W.raketten.length);
    }
    assert.ok(ergst < 60, 'een drone vliegt bij B heel ergens anders: ' + ergst);
    assert.ok(raket > 0, 'een toeschouwer ziet geen raketten');
    for (const q of L) assert.ok(q.W.klaar && q.W.neer === ALLE, `${q.id}: ${q.W.neer} neer`);
    // samen alles, en niets dubbel
    assert.ok(A.W.mijn.size > 2 && B.W.mijn.size > 2, [A.W.mijn.size, B.W.mijn.size].join());
    assert.ok(A.W.mijn.size + B.W.mijn.size <= ALLE + 2);
    assert.deepEqual([A.klaar, B.klaar, C.klaar], [[3], [3], []]);
    console.log(`samen: ${A.W.mijn.size} en ${B.W.mijn.size} neer, hooguit ${ergst.toFixed(0)} m verschil`);
    for (let i = 0; i < 9 / DT; i++) stap(L);
    assert.ok(!B.W.aan && !C.W.aan, 'het blijft bij de anderen staan');
  }
  // A stapt uit: B vliegt en neemt het over, bij C loopt het gewoon door
  for (const stil of [false, true]) {
    lijn.length = 0;
    const A = maak(0, true),
      B = maak(1, true),
      C = maak(2, false);
    begin(A);
    A.vliegt = false;
    for (let i = 0; i < 3 / DT; i++) stap([A, B, C]);
    if (stil) for (const q of [B, C]) q.V.eraf(0);
    else A.BL.weg();
    const L = stil ? [B, C] : [A, B, C];
    for (let i = 0; i < 4 / DT; i++) stap(L);
    assert.ok(B.W.aan && !B.W.gast, 'B neemt het niet over');
    assert.ok(C.W.aan === false || C.W.gast);
    for (let i = 0; i < 600 / DT && !B.W.klaar; i++) stap(L);
    assert.equal(B.W.sterren, 3);
    assert.deepEqual(B.klaar, [3]);
  }
  // twee missies tegelijk: ieder houdt die van zichzelf
  lijn.length = 0;
  const A = maak(0, true),
    B = maak(1, true);
  begin(A);
  begin(B);
  const spel = [A.W.spel, B.W.spel];
  for (let i = 0; i < 5 / DT; i++) stap([A, B]);
  assert.deepEqual([A.W.spel, B.W.spel, A.W.gast, B.W.gast], [...spel, false, false]);
  assert.equal(PLEKKEN.indexOf(A.W.plek), 1);
}
console.log('rekenen goed');
if (process.env.REKEN) process.exit();

const { bezoeker, fouten, klaar, mob } = await import('./bezoekers.mjs');
const A = await bezoeker('A'),
  B = await bezoeker('B', mob),
  samen = async (ms) => {
    for (const eind = Date.now() + ms; Date.now() < eind;) await Promise.all([A.stap(), B.stap()]);
  },
  tot = async (q, f, wat, n = 60) => {
    for (let i = 0; i < n; i++) {
      if (await q.p.evaluate(f)) return;
      await samen(300);
    }
    assert.fail(
      wat + ' ' + (await q.p.evaluate(() => JSON.stringify([__md.DK.W.aan, __md.DK.W.gast, __md.DK.W.neer]))),
    );
  };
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
for (const q of [A, B])
  await q.p.evaluate(async () => {
    document.querySelector('#loop')?.click();
    __md.PR.verdien(20000);
    __md.PR.koop('f35');
    await __md.M.laadDak();
  });
await samen(1000);
await A.p.evaluate(() => void __md.DK.begin(0));
await tot(A, () => __md.DK.W.aan && !!__md.DK.v, 'A vliegt niet');
await tot(B, () => __md.DK.W.gast && __md.DK.W.drones.length === 4, 'B ziet de drones van A niet');
assert.match(await B.p.textContent('#melding'), /Help mee met je F-35/);
await B.p.evaluate(() => void __md.DK.begin());
await tot(B, () => !!__md.DK.v, 'B vliegt niet');
assert.equal(await B.p.evaluate(() => __md.DK.W.spel), await A.p.evaluate(() => __md.DK.W.spel), 'B begint opnieuw');
/** achter de eerste drone hangen; de klok staat hier bijna stil, want tekenen duurt lang */
const achter = (q, d, opzij = 0) =>
  q.p.evaluate(
    ([d, opzij]) => {
      const { R, DK } = __md,
        e = DK.W.drones[0],
        l = Math.hypot(e.vx, e.vz) || 1,
        x = e.x - (e.vx / l) * d + (e.vz / l) * opzij,
        z = e.z - (e.vz / l) * d - (e.vx / l) * opzij;
      R.v.inLucht({ x, y: e.y, z, kijk: Math.atan2(-(e.x - x), -(e.z - z)), vaart: 90 });
    },
    [d, opzij],
  );
await achter(A, 420, 60);
await achter(B, 260);
await samen(700);
await A.foto('drones_a');
await B.foto('drones_b');
// B haalt er een neer: bij A is hij dan ook weg
const voor = await A.p.evaluate(() => __md.DK.W.drones.length);
await B.p.evaluate(() => {
  const { W } = __md.DK,
    uit = [];
  W.haalNeer(W.drones[0], uit);
  for (const e of uit) __md.DK.gebeurt(e);
});
await tot(A, () => __md.DK.W.neer === 1, 'bij A vliegt de drone van B nog');
assert.ok((await A.p.evaluate(() => __md.DK.W.drones.length)) < voor);
// een raket van A zie je bij B
await A.p.evaluate(() => {
  const { W } = __md.DK,
    [d] = W.drones;
  W.raketten.push({ n: 50, soort: 'amraam', doel: d, x: d.x + 900, y: d.y, z: d.z, vx: -200, vy: 0, vz: 0, t: 0 });
});
await tot(B, () => __md.DK.W.raketten.some((q) => q.vreemd) || __md.DK.W.neer > 1, 'B ziet de raket van A niet');
// A haalt de rest neer, ook in de volgende golven
await A.p.evaluate(
  () =>
    (window.__haal = setInterval(() => {
      const { DK } = __md,
        uit = [];
      for (const d of DK.W.drones) DK.W.haalNeer(d, uit);
      if (!DK.W.drones.length) DK.W.pauze += 1;
    }, 200)),
);
const geld = () => Promise.all([A, B].map((q) => q.p.evaluate(() => __md.PR.geld))),
  was = await geld();
await tot(B, () => __md.DK.W.klaar, 'bij B is het niet klaar', 120);
await tot(A, () => __md.DK.W.klaar, 'bij A is het niet klaar');
await samen(500);
const na = await geld();
assert.ok(na[0] > was[0] && na[1] > was[1], 'wie meehielp krijgt niets: ' + [was, na]);
// de kamer uit: geen drones van een ander meer
await B.p.evaluate(() => __md.SM.stop());
await B.stap(3);
assert.equal(await B.p.evaluate(() => __md.DK.W.gast), false);
assert.equal(fouten(), 0);
console.log('goed');
await klaar();
process.exit();
