// Samen een brand blussen: eerst het rekenwerk met een slechte lijn, dan twee bezoekers in een kamer.
//   node test/samenblus.mjs         MOB=1 = de tweede bezoeker heeft een telefoon         BEELD=0 = zonder beelden
import assert from 'node:assert/strict';
import { Blus, PAND, PLEKKEN } from '../src/blus.js';
import { eigenVuur, keurVuur, Samenblus } from '../src/samenblus.js';
import { bezoeker, fouten, klaar, mob } from './bezoekers.mjs';

// ---- rekenen, zonder browser ----
{
  assert.equal(keurVuur({ nr: 99 }), null);
  assert.equal(keurVuur({ nr: 0.5 }), null);
  const raar = keurVuur({
    nr: 2,
    k: [9, 'x', -3],
    weg: 4,
    gras: [[1, 2], [99, 0], 'x'],
    straal: [1, 2],
    klaar: 8,
    tijd: NaN,
  });
  assert.deepEqual(raar, {
    nr: 2,
    baas: false,
    tijd: 0,
    klaar: 0,
    k: [1, 0, 0],
    gras: [[1, 2]],
    weg: [],
    roet: 0,
    straal: null,
  });
  const maak = (id, x = 0) => {
      const W = new Blus(Math.random, undefined, ({ x, z }) =>
          [...Array(40).keys()].map((i) => [x + 22 + 12 * (i % 8), z + 12 * Math.floor(i / 8), 6]),
        ),
        q = { W, id, wagen: null, klaarMet: [], bij: null };
      q.BL = {
        W,
        S: { x, z: 0, kijk: 0, hoogte: 0, oog: 1.6 },
        get wagen() {
          return q.wagen;
        },
        op: { R: { v: null, vloot: { auto: {} } }, bezig: () => false },
        brand: (nr) => (W.steekAan(null, nr), true),
        weg: () => W.rust(),
        klaar: (n) => q.klaarMet.push(n),
      };
      q.SM = { id, aan: true, lijn: { stuurVuur: (b) => q.post.push(JSON.parse(JSON.stringify(b))) } };
      q.post = [];
      q.V = new Samenblus(q.SM, q.BL);
      return q;
    },
    // een op de drie berichten komt niet aan
    tellen = (L, t, verlies = 3) => {
      for (let n = 0; n < t * 10; n++) {
        for (const q of L) {
          for (const w of q.W.tik(0.1, q.BL.S, null)) if (w[0] === 'klaar') q.BL.klaar(w[1]);
          q.V.tik(0.1);
        }
        for (const q of L)
          for (const b of q.post.splice(0))
            if ((tel = (tel * 48271) % 2147483647) % verlies)
              for (const r of L) if (r !== q) r.V.hoor(q.id, keurVuur(b));
      }
    };
  let tel = 77;
  const A = maak(0),
    B = maak(1),
    C = maak(2),
    allen = [A, B, C];
  A.BL.brand(3);
  tellen(allen, 5);
  for (const q of [B, C]) assert.ok(q.W.gast && q.W.plek === PLEKKEN[3], 'de brand is er niet bij iedereen');
  // B blust een stuk, dat gaat er bij A en C ook af, en A laat het vuur daarna weer groeien
  const af = (q, i, n) => {
    const f = q.W.vuur[i],
      d = Math.min(n, f.k);
    if (!d) return;
    f.k -= d;
    f.weg += d + (f.k <= 0 && q.W.gast ? 0.15 : 0);
    f.droog = 0;
  };
  for (let i = 0; i < 40; i++) (af(B, 0, 0.1), tellen(allen, 0.2));
  tellen(allen, 4);
  assert.equal(B.W.vuur[0].k, 0);
  assert.equal(A.W.vuur[0].k, 0, 'het water van B telt niet bij A');
  assert.equal(C.W.vuur[0].k, 0);
  tellen(allen, 20);
  assert.ok(A.W.vuur[1].k > 0.9 && Math.abs(A.W.vuur[1].k - B.W.vuur[1].k) < 0.1);
  // het gras vat vlam: bij iedereen op dezelfde plek
  tellen(allen, A.W.ruim + 40);
  const gras = (q) => q.W.vuur.filter((f) => f.gras).map((f) => [f.x.toFixed(1), f.z.toFixed(1)].join());
  assert.ok(gras(A).length > 1);
  assert.deepEqual(gras(B), gras(A));
  // het slaat over op gebouwen: bij iedereen op dezelfde, en het water uit de zak van B telt bij A
  tellen(allen, 40);
  const panden = (q) => q.W.panden.map((f) => [f.x, f.z, f.y].map((n) => n.toFixed(1)).join());
  assert.ok(panden(A).length > 1, 'er brandt geen gebouw');
  tellen(allen, 3);
  assert.deepEqual(panden(C), panden(A));
  const heet = B.W.panden[0],
    hier = B.W.uit(heet.x, heet.z);
  for (let i = 0; i < 20 && heet.k > 0; i++) (B.W.natte(...hier, 300), tellen(allen, 0.2));
  tellen(allen, 3);
  assert.equal(A.W.panden[0].k, 0, 'de Chinook van B telt niet bij A');
  assert.equal(C.W.panden[0].k, 0);
  // A gaat weg: een ander neemt het over, en er blijft een baas over
  B.V.eraf(0);
  C.V.eraf(0);
  tellen([B, C], 5);
  assert.deepEqual([B.W.gast, C.W.gast], [false, true]);
  // en geen gebouw brandt dubbel
  tellen([B, C], 40);
  assert.ok(new Set(panden(B)).size === panden(B).length && panden(B).length <= PAND.meest);
  // C blust alles; B was er niet bij
  for (let i = 0; i < 60; i++) {
    C.W.vuur.forEach((_, j) => af(C, j, 0.1));
    tellen([B, C], 0.2);
  }
  tellen([B, C], 3);
  assert.deepEqual([B.klaarMet.length, C.klaarMet.length], [1, 1], 'niet een keer klaar');
  assert.ok(B.W.klaar && B.W.klaar === C.W.klaar);
  // twee branden tegelijk: wie nergens mee bezig is doet mee met het laagste nummer
  const D = maak(0),
    E = maak(1);
  D.BL.brand(1);
  E.BL.brand(5);
  tellen([D, E], 4);
  assert.ok(E.W.plek === PLEKKEN[1] && E.W.gast && !D.W.gast);
  // maar wie al met zijn wagen onderweg is laat zijn brand niet in de steek
  const F = maak(0),
    H = maak(1);
  F.BL.brand(1);
  H.BL.brand(5);
  H.wagen = { x: 0, z: 0 };
  tellen([F, H], 4);
  assert.ok(H.W.plek === PLEKKEN[5] && !H.W.gast && F.W.plek === PLEKKEN[1]);
  // een oude brand die al bijna weg is komt niet steeds terug
  const I = maak(0),
    J = maak(1);
  I.BL.brand(2);
  I.W.tijd = 850;
  tellen([I, J], 3);
  assert.equal(J.W.plek, null);
  assert.equal(eigenVuur(I.W, null).nr, 2);
}
console.log('rekenen goed');

const A = await bezoeker('A'),
  B = await bezoeker('B', mob);
const samen = async (ms) => {
  for (const eind = Date.now() + ms; Date.now() < eind;) await Promise.all([A.stap(), B.stap()]);
};
const tot = async (q, f, wat, n = 80) => {
  for (let i = 0; i < n; i++) {
    if (await q.p.evaluate(f)) return;
    await samen(300);
  }
  assert.fail(wat + ' ' + (await q.p.evaluate(() => JSON.stringify({ ...__md.BL.W, groei: 0, druppels: 0, spat: 0 }))));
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
for (const q of [A, B]) {
  await q.p.evaluate(() => document.querySelector('#loop')?.click());
  await q.p.evaluate(() => __md.M.laadDak());
}
await samen(1500);
await A.p.evaluate(() => __md.BL.brand(4));
await tot(B, () => __md.BL.W.gast && !!__md.BL.W.plek, 'B ziet de brand van A niet');
assert.equal(await B.p.evaluate(() => __md.BL.W.plek.x), await A.p.evaluate(() => __md.BL.W.plek.x));
const geld = () => Promise.all([A, B].map((q) => q.p.evaluate(() => __md.PR.geld)));
const voor = await geld();
// allebei bij het vuur, B met de slang; A kijkt
await A.p.evaluate(() => {
  const { S, BL } = __md,
    { W } = BL,
    [x, z] = W.uit(7, 11);
  S.zet(x, z, Math.atan2(x - W.plek.x, z - W.plek.z));
});
await B.p.evaluate(async () => {
  const { S, BL } = __md;
  await BL.begin();
  const { W } = BL,
    [x, z] = W.uit(-4, 16),
    v = __md.R.v;
  v.neerzetten(x, z, W.plek.kijk + 1.5);
  __frame(2);
  __md.R.klaar();
  const [a, b] = W.uit(-1, 8);
  S.zet(a, b, Math.atan2(a - W.plek.x, b - W.plek.z));
  W.slang = W.water = true;
});
/** B richt steeds op het laagste vuur */
const richt = () =>
  B.p.evaluate(() => {
    const { S, BL } = __md,
      { W } = BL,
      f = W.vuur.filter((v) => v.k > 0).sort((a, b) => a.y - b.y)[0];
    if (!f) return;
    const [x, z] = W.uit(f.x, f.z),
      d = Math.hypot(x - S.x, z - S.z);
    S.kijk = Math.atan2(S.x - x, S.z - z);
    S.hoogte = Math.atan2(f.y - S.oog + 0.012 * d * d, d);
  });
await richt();
await samen(2500);
await tot(A, () => __md.BL.W.stralen.length > 0 && __md.BL.W.druppels.length > 0, 'A ziet het water van B niet', 20);
await richt();
await samen(1500);
await A.foto('blus_kijkt');
await B.foto('blus_spuit');
for (let i = 0; i < 150 && !(await A.p.evaluate(() => __md.BL.W.klaar)); i++) {
  await richt();
  // de testcomputer tekent te traag: bij B gaat het water wat sneller
  await B.p.evaluate(() => {
    const { S, BL } = __md;
    for (let i = 0; i < 6 && BL.W.water; i++) BL.W.tik(1 / 30, S, BL.wagen);
  });
  await samen(400);
}
assert.ok(
  await A.p.evaluate(() => __md.BL.W.klaar),
  'bij A brandt het nog: ' + (await A.p.evaluate(() => __md.BL.W.kracht)),
);
await tot(B, () => __md.BL.W.klaar > 0, 'bij B is het niet klaar');
const na = await geld();
assert.equal(na[0], voor[0], 'A deed niets en verdient toch');
assert.ok(na[1] > voor[1], 'B krijgt niets');
// uit de kamer: geen water van een ander meer
await B.p.evaluate(() => __md.SM.stop());
await B.stap(3);
assert.deepEqual(await B.p.evaluate(() => [__md.BL.W.stralen.length, __md.VU.water.size]), [0, 0]);
assert.equal(fouten(), 0);
console.log('goed');
await klaar();
process.exit();
