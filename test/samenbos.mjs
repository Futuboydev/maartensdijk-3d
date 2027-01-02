// Samen een bosbrand blussen: eerst het rekenwerk met een slechte lijn, dan twee bezoekers in een kamer.
//   node test/samenbos.mjs       MOB=1 = de tweede bezoeker heeft een telefoon       BEELD=0 = zonder beelden       REKEN=1
import assert from 'node:assert/strict';
import { Bosbrand, PLEKKEN } from '../src/bosbrand.js';
import { keurBos, Samenbos } from '../src/samenbos.js';
import { Waterzak } from '../src/waterzak.js';

// ---- rekenen, zonder browser ----
{
  assert.equal(keurBos(null), null);
  assert.equal(keurBos({ nr: 9 }), null);
  const { x, z } = PLEKKEN[2],
    raar = keurBos({
      nr: 2,
      k: [9, 'x'],
      weg: 4,
      gras: [[x + 3, z], [x + 99, z], 'x'],
      zak: [2, 0, 0],
      straal: [1, 2, 3, 0, 0, 1],
    });
  assert.deepEqual([raar.k, raar.gras, raar.zak, raar.straal], [[1, 0], [[x + 3, z]], null, null]);
  assert.deepEqual(keurBos({ nr: 2, zak: [1, 0.5, 1] }).zak, [1, 0.5, 1]);

  let tel = 77;
  const kans = () => (tel = (tel * 48271) % 2147483647) / 2147483647,
    land = { water: () => false, grond: () => 0, kroon: () => 0 },
    heli = { soort: 'chinook', pos: { x: 0, y: 60, z: 0 } },
    maak = (id) => {
      const W = new Bosbrand(kans),
        q = { W, id, klaarMet: [], gezegd: [], post: [], v: null };
      q.BL = {
        W,
        Z: new Waterzak(land, kans),
        S: { x: 0, z: 0 },
        get v() {
          return q.v;
        },
        get aan() {
          return !!q.v && !!W.plek;
        },
        op: { R: {}, bezig: () => false, eigen: () => true, melding: (w) => q.gezegd.push(w) },
        maakBeeld() {},
        haak: (v) => [v.pos.x, v.pos.y, v.pos.z],
        brand: (nr) => W.steekAan(null, nr),
        weg: () => W.rust(),
        klaar: (n) => q.klaarMet.push(n),
      };
      q.SM = { id, aan: true, gasten: { G: new Map() }, lijn: { stuurBos: (b) => q.post.push(JSON.stringify(b)) } };
      q.V = new Samenbos(q.SM, q.BL);
      return q;
    },
    // een op de drie berichten komt niet aan
    tellen = (L, t) => {
      for (let n = 0; n < t * 10; n++) {
        for (const q of L) {
          for (const w of q.W.tik(0.1)) if (w[0] === 'klaar') q.BL.klaar(w[1]);
          q.V.tik(0.1);
        }
        for (const q of L)
          for (const b of q.post.splice(0))
            if (kans() > 1 / 3) for (const r of L) if (r !== q) r.V.hoor(q.id, keurBos(JSON.parse(b)));
      }
    },
    A = maak(0),
    B = maak(1),
    C = maak(2),
    allen = [A, B, C];
  A.BL.brand(3);
  tellen(allen, 5);
  for (const q of [B, C]) {
    assert.ok(q.W.gast && q.W.plek === PLEKKEN[3], 'de brand is er niet bij iedereen');
    assert.equal(q.gezegd.length, 1);
  }
  // B gooit een lading op de rand: dat gaat er bij iedereen af en springt bij B niet terug
  const doel = B.W.vuur[12];
  for (let i = 0; i < 12; i++) (B.W.nat(doel.x, doel.z, 40), tellen(allen, 0.1));
  const na = B.W.vuur[12].k;
  for (let i = 0; i < 40; i++) {
    tellen(allen, 0.1);
    assert.ok(Math.abs(B.W.vuur[12].k - na) < 0.06, 'het vuur springt terug: ' + [na, B.W.vuur[12].k]);
  }
  for (const q of allen) assert.ok(Math.abs(q.W.vuur[12].k - na) < 0.06, 'het water van B telt niet bij ' + q.id);
  // hij breidt uit: overal dezelfde bomen
  tellen(allen, 260);
  const erbij = (q) => q.W.vuur.slice(18).map((f) => [f.x.toFixed(1), f.z.toFixed(1)].join());
  assert.ok(erbij(A).length > 2, 'de brand groeit niet');
  for (const q of [B, C]) assert.deepEqual(erbij(q), erbij(A));
  // de zak van B hangt bij A onder zijn Chinook, loopt mee leeg, en is daarna weer weg
  B.v = heli;
  A.SM.gasten.G.set(1, { soort: 'chinook', v: heli });
  const vlieg = (t) => {
    for (let n = 0; n < t * 10; n++) {
      heli.pos.x += 0.4;
      B.BL.Z.tik(0.1, [heli.pos.x, 60, 0], 59);
      tellen(allen, 0.1);
    }
  };
  vlieg(8);
  B.BL.Z.vol = 1;
  vlieg(3);
  const q = A.V.zakken.get(1).Z,
    dichtbij = () => Math.hypot(...q.p.map((n, i) => n - B.BL.Z.p[i]));
  assert.ok(q.hangt && q.vol === 1 && dichtbij() < 2.5, 'de zak van B hangt niet goed: ' + [q.vol, dichtbij()]);
  assert.ok(B.BL.Z.klep());
  vlieg(1.5);
  assert.ok(q.open && q.water.length > 10 && q.vol < 0.95, 'het water van B valt niet bij A');
  vlieg(4);
  assert.ok(!q.open && q.vol < 0.01);
  assert.ok(B.BL.Z.ontkoppel());
  vlieg(1);
  assert.ok(q.los && !q.hangt && q.p[1] < 47 && dichtbij() < 3, 'de andere zak valt niet mee');
  B.BL.Z.koppel();
  vlieg(4);
  assert.ok(A.V.zakken.get(1).Z.hangt && B.BL.Z.hangt, 'opnieuw aankoppelen');
  B.v = null;
  B.BL.Z.rust();
  tellen(allen, 5);
  assert.equal(A.V.zakken.size, 0, 'de zak blijft hangen');
  // A gaat weg: een ander neemt het over. C blust alles, B deed ook iets
  A.SM.gasten.G.clear();
  B.V.eraf(0);
  C.V.eraf(0);
  tellen([B, C], 5);
  assert.deepEqual([B.W.gast, C.W.gast], [false, true]);
  for (let i = 0; i < 400 && !C.W.klaar; i++) {
    for (const f of C.W.vuur) if (f.k > 0) C.W.nat(f.x, f.z, 30);
    tellen([B, C], 0.2);
  }
  tellen([B, C], 3);
  assert.deepEqual([B.klaarMet.length, C.klaarMet.length], [1, 1], 'niet een keer klaar');
  assert.equal(B.W.klaar, C.W.klaar);
  // twee branden tegelijk: wie al vliegt houdt zijn eigen brand, een ander doet mee met het laagste nummer
  for (const vliegt of [false, true]) {
    const D = maak(0),
      E = maak(1);
    D.BL.brand(1);
    E.BL.brand(5);
    if (vliegt) E.v = heli;
    tellen([D, E], 4);
    assert.ok(D.W.plek === PLEKKEN[1] && !D.W.gast);
    assert.ok(E.W.plek === PLEKKEN[vliegt ? 5 : 1] && E.W.gast === !vliegt);
  }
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
    assert.fail(wat + ' ' + (await q.p.evaluate(() => JSON.stringify([__md.ZK.W.plek, __md.R.v?.soort, __md.ZK.Z]))));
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
    __md.PR.verdien(3000);
    __md.PR.koop('chinook');
    await Promise.all([__md.M.laadDak(), __md.M.bilt?.laad()]);
  });
await samen(1000);
// B begint de missie, A krijgt dezelfde brand
const start = (q) => q.p.evaluate(() => void __md.ZK.begin());
await start(B);
await tot(B, () => __md.ZK.W.brandt && !!__md.ZK.v, 'B hangt niet in de Chinook');
await tot(A, () => __md.ZK.W.gast && !!__md.ZK.W.plek, 'A ziet de bosbrand van B niet');
assert.match(await A.p.textContent('#melding'), /blust al\. Help mee met je Chinook/);
await start(A);
await tot(A, () => !!__md.ZK.v, 'A hangt niet in de Chinook');
const plek = (q) => q.p.evaluate(() => [__md.ZK.W.plek.x, __md.ZK.W.plek.z]);
assert.deepEqual(await plek(A), await plek(B), 'A begint een andere brand');
const geld = () => Promise.all([A, B].map((q) => q.p.evaluate(() => __md.PR.geld))),
  voor = await geld();
// allebei bij het vuur: B erboven met een volle zak, A kijkt van opzij
const hang = (q, dx, y, dz) =>
  q.p.evaluate(
    ([dx, y, dz]) => {
      const { R, ZK } = __md,
        { x, z } = ZK.W.plek,
        kijk = Math.atan2(dx, dz);
      R.v.inLucht({ x: x + dx, y, z: z + dz, kijk, vaart: 0 });
      R.R.begin(R.v);
      ZK.Z.uit = 1;
    },
    [dx, y, dz],
  );
await hang(A, 48, 42, 30);
await hang(B, 0, 42, 4);
await B.p.evaluate(() => (__md.ZK.Z.vol = 1));
await tot(
  A,
  () => [...(__md.SZB?.zakken.values() || [])].some((q) => q.Z.hangt && q.Z.vol > 0.9),
  'A ziet de zak niet',
);
await samen(2500);
await A.foto('bos_zak');
await B.p.evaluate(() => __md.ZK.los());
await tot(
  A,
  () => [...__md.SZB.zakken.values()].some((q) => q.Z.water.length > 15),
  'A ziet het water niet vallen',
  25,
);
await A.foto('bos_water');
await B.foto('bos_los');
await tot(B, () => __md.ZK.W.vuur.some((f) => f.weg > 0), 'het water van B raakt niets');
await samen(2500);
const kracht = () => Promise.all([A, B].map((q) => q.p.evaluate(() => __md.ZK.W.kracht))),
  [ka, kb] = await kracht();
assert.ok(Math.abs(ka - kb) < 0.04, 'het brandt niet overal even hard: ' + [ka, kb]);
// B blust de rest
await B.p.evaluate(() => {
  const { W } = __md.ZK;
  for (let i = 0; i < 40; i++) for (const f of [...W.vuur]) W.nat(f.x, f.z, 60);
});
await tot(A, () => __md.ZK.W.klaar > 0, 'bij A brandt het nog');
await tot(B, () => __md.ZK.W.klaar > 0, 'bij B brandt het nog');
const na = await geld();
assert.equal(na[0], voor[0], 'A deed niets en verdient toch');
assert.ok(na[1] > voor[1], 'B krijgt niets');
// de kamer uit: geen zak van een ander meer
await A.p.evaluate(() => __md.SM.stop());
await A.stap(3);
assert.deepEqual(await A.p.evaluate(() => [__md.SZB.zakken.size, __md.ZK.W.gast]), [0, false]);
assert.equal(fouten(), 0);
console.log('goed');
await klaar();
process.exit();
