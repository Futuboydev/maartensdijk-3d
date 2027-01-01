// Samen op de akker: eerst drie spelers op een slechte lijn zonder beeld, dan twee bezoekers via een echte verbinding.
//   node test/samenakker.mjs          beelden komen in werk/samen_akker_*.png, BEELD=0 slaat ze over
//   REKEN=1 node test/samenakker.mjs  alleen het rekenwerk
import assert from 'node:assert/strict';
import { Akker, STAPPEN } from '../src/akker.js';
import { Aandeel, keurAkker, Samenakker } from '../src/samenakker.js';
import { keurLand } from '../src/samenland.js';

{
  const DT = 1 / 30;
  let zaad = 7,
    nu = 0,
    post = [],
    kwijt = 0.25;
  const kans = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647,
    S = [0, 1, 2].map((ik) => {
      const land = new Akker(),
        gehoord = [];
      return {
        ik,
        land,
        gehoord,
        K: new Samenakker(land, { sein: (wat, stap) => gehoord.push(wat === 'vul' ? STAPPEN[stap] : 'oogst') }),
      };
    }),
    stap = (tellen, doe) => {
      let beurt = 0;
      for (const eind = nu + tellen * 1000; nu < eind; nu += DT * 1000) {
        for (const q of post.filter((q) => q.op <= nu)) {
          const d = keurAkker(JSON.parse(q.b));
          assert.ok(d, 'Een eigen bericht wordt afgekeurd: ' + q.b.slice(0, 200));
          q.naar.K.hoor(q.van, d, nu);
        }
        post = post.filter((q) => q.op > nu);
        for (const s of S) s.K.nu = nu;
        doe?.();
        if (++beurt % 2) continue;
        for (const van of S) {
          const d = van.K.bericht(nu, null);
          if (!d) continue;
          const b = JSON.stringify(d);
          assert.ok(b.length < 16000);
          for (const s of S)
            if (s !== van && kans() > kwijt) post.push({ op: nu + 30 + kans() * 120, van: van.ik, naar: s, b });
        }
      }
    },
    anders = () =>
      S.slice(1).map((s) => {
        let n = 0;
        for (let k = 0; k < s.land.vak.length; k += 2)
          n += s.land.vak[k] !== S[0].land.vak[k] || s.land.vak[k + 1] !== S[0].land.vak[k + 1];
        return n;
      }),
    /** zo klopt de telling waar de stap uit volgt */
    telt = () => {
      for (const { land } of S) {
        const t = [0, 0, 0, 0];
        for (let k = 0; k < land.vak.length; k += 2) t[land.vak[k]]++;
        assert.deepEqual(land.telling, t);
      }
    },
    /** speler s werkt de banen van p0 tot p1 af, v meter per tel */
    baan = (s, doe, p0, p1, v = 60) => {
      let q = 0,
        p = p0,
        was = null;
      return () => {
        if (p >= p1) return;
        q += v * DT;
        const messen = [s.land.uit(p + 3.2, 84 - q + 0.5), s.land.uit(p - 0.2, 84 - q - 0.5)];
        if (was && s.land[doe](was, messen)) s.land.opWerk?.(doe, was, messen);
        was = messen;
        if (q > 85) [q, p, was] = [0, p + 3, null];
      };
    },
    allen = (doe) => S.map((s, i) => baan(s, doe, i * 8, i * 8 + 8));

  // de gasten hadden thuis iets heel anders
  for (let i = 0; i < 2; i++) S[1].land.vul(i);
  S[2].land.vul(0);
  for (const s of S) s.K.begin(s.ik, nu);
  stap(9);
  assert.deepEqual(anders(), [0, 0], 'Wie erbij komt ziet een andere akker');
  telt();
  for (const [i, doe] of ['ploeg', 'eg', 'zaai'].entries()) {
    const werk = allen(doe);
    stap(7, () => {
      werk.forEach((w) => w());
      S[0].land.rond();
    });
    stap(8);
    assert.deepEqual(anders(), [0, 0], `Na het werk met de ${doe} is de akker niet gelijk`);
    assert.equal(S[0].land.stap, i + 1, doe + ' is niet af');
    telt();
  }
  // groeien doet alleen de maker, en de rest groeit mee
  assert.equal(S[1].land.groei(100), false);
  stap(60, () => S[0].land.groei(DT * 9));
  assert.equal(S[0].land.stap, 4, 'de maïs is niet rijp: ' + S[0].land.hoog);
  stap(6);
  assert.deepEqual(anders(), [0, 0], 'De maïs groeit niet gelijk');
  // een gast hakselt een stuk zelf: dat ziet iedereen, en tussen de maïs door wordt er niet geploegd
  const haksel = baan(S[1], 'oogst', 0, 9);
  stap(5, haksel);
  stap(6);
  assert.deepEqual(anders(), [0, 0], 'Het hakselen komt niet over');
  assert.ok(S[0].land.gehaald > 0.3 && S[0].land.stap === 4 && !S[0].land.binnen);
  telt();
  S[0].land.nieuw();
  S[0].land.opWerk('leeg', 1);
  stap(6);
  assert.deepEqual(anders(), [0, 0]);
  assert.equal(S[1].land.stap, 0);
  for (const s of S.slice(1)) assert.deepEqual(s.gehoord, ['ploegen', 'eggen', 'zaaien', 'oogst']);
  // een hele slechte lijn: het komt alsnog goed
  kwijt = 0.6;
  const werk = allen('ploeg');
  stap(7, () => werk.forEach((w) => w()));
  stap(20);
  assert.deepEqual(anders(), [0, 0], 'Een slechte lijn krijgt het niet meer goed');
  telt();

  // rare berichten, en een gast die doet alsof hij de maker is
  const r = [1e6, 4, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    goed = { t: 5, s: [r] };
  assert.ok(keurAkker(goed));
  assert.equal(keurLand(goed), null, 'dit hoort niet op het hooiland');
  for (const s of [[r.with(1, 7)], [r.with(2, 4)], [r.with(2, 0)], [[4]]])
    assert.equal(keurAkker({ t: 5, s }), null, JSON.stringify(s));
  const was = S[2].land.vak.slice();
  S[2].K.hoor(1, keurAkker({ t: Math.round(nu) + 9, s: [r, [1e6 + 1, 5, 1, 0, 0, 0, 0, 0, 0, 0, 0]] }), nu + 9000);
  const raar = btoa(String.fromCharCode(...Array.from({ length: 400 }, () => [1, 9, 9]).flat()));
  S[2].K.hoor(0, keurAkker({ t: Math.round(nu) + 9, b: [[3, raar]] }), nu + 9000);
  assert.deepEqual(S[2].land.vak, was, 'Een raar bericht verandert de akker');
  telt();
  S[1].K.eind();
  assert.ok(!S[1].land.gast && !S[1].land.opWerk);

  // komt alles in een klap binnen, dan is elke stap toch een keer klaar
  const L = new Akker(),
    al = (doe) => L[doe]([L.uit(25, -1), L.uit(-1, -1)], [L.uit(25, 85), L.uit(-1, 85)]);
  for (const [i, doe] of ['ploeg', 'eg', 'zaai'].entries()) {
    al(doe);
    assert.deepEqual([L.rond(), L.rond()], [STAPPEN[i], null]);
  }

  // wie krijgt er geld?
  const m2 = [0, 0, 0],
    D = new Aandeel((i) => m2[i]);
  assert.ok(D.stap(0, false), 'alleen krijg je altijd betaald');
  assert.ok(D.oogst(false));
  D.hielp('ploeg');
  m2[0] += 5;
  assert.ok(!D.stap(0, false), 'een ander deed het werk');
  D.hielp('kopeg');
  m2[1] += 500;
  assert.ok(D.stap(1, false));
  assert.ok(D.oogst(false), 'je deed een deel van de ronde');
  assert.ok(!D.stap(2, true), 'een gast die niets deed krijgt niets');
  assert.ok(!D.oogst(true));
  D.hakselt(30);
  D.hakselt(30);
  assert.ok(D.oogst(true), 'wie zelf hakselt deelt mee');
  assert.ok(!D.oogst(true));
  console.log('rekenen goed');
}
if (process.env.REKEN) process.exit(0);

// ---- twee bezoekers ----
const { bezoeker, fouten, klaar, mob } = await import('./bezoekers.mjs'),
  A = await bezoeker('A'),
  B = await bezoeker('B', mob);
const samen = async (ms) => {
    for (const eind = Date.now() + ms; Date.now() < eind;) await Promise.all([A.stap(), B.stap()]);
  },
  tot = async (q, f, wat, a) => {
    for (const eind = Date.now() + 70000; Date.now() < eind;) {
      if (await q.p.evaluate(f, a)) return;
      await Promise.all([A.stap(), B.stap()]);
    }
    assert.fail('Duurt te lang: ' + wat);
  },
  maat = (q, k) => q.p.evaluate((k) => __md.M.maat(innerWidth * k, innerHeight * k, 1), k),
  stand = (q) =>
    q.p.evaluate(() => ({ telling: [...__md.AK.akker.telling], geld: __md.PR.geld, stap: __md.AK.akker.stap }));
await Promise.all([A.open(), B.open()]);
for (const q of [A, B]) {
  await maat(q, 0.25);
  await q.p.evaluate(() => document.querySelector('#loop').click());
}
for (const q of [A, B]) await tot(q, () => __md.AK.klaar && __md.BK.allemaal && __md.PR, 'laden');
// B heeft thuis al gezaaid, A is net begonnen
await B.p.evaluate(() => {
  const { akker } = __md.AK;
  for (let i = 0; i < 3; i++) akker.vul(i);
});
const code = await A.p.evaluate(() => __md.SM.maak());
await B.p.evaluate((c) => __md.SM.kom(c), code);
await tot(B, () => __md.AK.akker.gast && __md.AK.akker.telling[3] === 0, 'B ziet de akker van A');
assert.ok(
  await B.p.evaluate(() => JSON.parse(localStorage.getItem('md_akker')).r.length >= 3),
  'B is zijn akker kwijt',
);
// A rijdt met de ploeg: B ziet hem, en de voren
await A.p.evaluate(() => {
  const { AK, S } = __md;
  S.zet(...AK.akker.uit(12, 95), 0);
  document.querySelector('#b_trekker').click();
});
await tot(A, () => !!__md.BK.trekker, 'instappen');
assert.ok(
  await A.p.evaluate(() => {
    const { AK, BK } = __md,
      v = BK.trekker,
      L = AK.akker;
    v.neerzetten(...L.uit(4, 88), Math.atan2(L.langs[0], L.langs[1]));
    AK.W = AK.tuigen[0];
    return AK.koppel(v);
  }),
  'de ploeg koppelt niet',
);
await tot(B, () => __md.BK.hooi?.W.werktuig(0)?.soort === 'ploeg', 'B ziet de ploeg');
await A.p.evaluate(() => __md.AK.werk());
await tot(B, () => __md.BK.hooi.W.werktuig(0).laag > 0.97, 'de ploeg zakt bij B');
await A.p.keyboard.down('KeyW');
await tot(B, () => __md.AK.akker.telling[1] > 150, 'B ziet de voren van A');
await A.p.keyboard.up('KeyW');
await A.p.evaluate(() => (__md.BK.trekker.v = 0));
await samen(700);
const [a, b] = await Promise.all([
  A.p.evaluate(() => [__md.AK.W.x, __md.AK.W.z]),
  B.p.evaluate(() => (({ x, z }) => [x, z])(__md.BK.hooi.W.werktuig(0))),
]);
assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.1, 'de ploeg staat bij B ergens anders');
if (process.env.BEELD !== '0') {
  await B.p.evaluate(() => {
    const W = __md.BK.hooi.W.werktuig(0),
      [p, q] = __md.AK.akker.naar(W.x, W.z),
      [x, z] = __md.AK.akker.uit(p + 7, q + 6);
    __md.S.zet(x, z, Math.atan2(-(W.x - x), -(W.z - z)));
  });
  await maat(B, 1);
  await samen(1200);
  await B.foto('akker');
  await maat(B, 0.25);
}
// B ploegt de rest: dan is het ploegen klaar en krijgen ze allebei geld
const voor = [await stand(A), await stand(B)];
await A.p.evaluate(() => (__md.AK.tuigen[0].gemaaid += 50));
for (let p = 2; p < 24; p += 4) {
  await B.p.evaluate((p) => {
    const { AK } = __md,
      W = AK.tuigen[0],
      lijn = (q) => [AK.akker.uit(p + 2, q), AK.akker.uit(p - 2, q)];
    W.land = AK.akker; // B staat er zelf niet bij, en er zijn meer velden
    W.v = 2;
    for (let q = 0; q < 84; q += 6) W.gemaaid += W.werk(lijn(q), lijn(q + 6));
  }, p);
  await samen(400);
}
await tot(A, () => __md.AK.akker.stap === 1, 'het ploegen is bij A klaar');
await tot(B, () => __md.AK.akker.stap === 1, 'het ploegen is bij B klaar');
const na = [await stand(A), await stand(B)];
for (const i of [0, 1]) assert.ok(na[i].geld > voor[i].geld, 'AB'[i] + ' krijgt niets');
await samen(2500);
assert.deepEqual((await stand(B)).telling, (await stand(A)).telling);
// het maïsland: A heeft het leeg, B ziet de stoppels en ploegt mee, en als de maïs rijp is staat hij er bij allebei weer
const maisland = (q) => q.p.evaluate(() => [...__md.AK.maisland.akker.telling]);
for (const q of [A, B]) await tot(q, () => !!__md.AK.maisland && !!__md.BK.GK.mais, 'het maïsland');
await A.p.evaluate(() => __md.BK.GK.mais.veld.leeg());
await tot(B, () => __md.AK.maisland.open && __md.AK.maisland.akker.stap === 0, 'B ziet de stoppels');
await B.p.evaluate(() => {
  const W = __md.AK.tuigen[0],
    { akker } = __md.AK.maisland,
    eigen = W.land;
  W.land = akker;
  W.v = 2;
  for (let q = 0; q < 70; q += 6)
    W.werk([akker.uit(6, q), akker.uit(2, q)], [akker.uit(6, q + 6), akker.uit(2, q + 6)]);
  W.land = eigen;
});
await tot(A, () => __md.AK.maisland.akker.telling[1] > 1000, 'A ziet de voren op het maïsland');
await samen(2500);
assert.deepEqual(await maisland(A), await maisland(B));
await A.p.evaluate(() => {
  const { akker } = __md.AK.maisland;
  for (let i = 0; i < 3; i++) (akker.vul(i), akker.opWerk('vul', i + 1));
  (akker.groeiStap(255), akker.opWerk('groei', 255));
});
await tot(A, () => !__md.AK.maisland.open, 'de maïs is rijp bij A');
await tot(B, () => !__md.AK.maisland.open && __md.BK.GK.mais.veld.deel === 0, 'de maïs is rijp bij B');
// de velden van andere boeren: A maait in het noorden en hakselt in het oosten, B ziet dat allebei
for (const q of [A, B]) await tot(q, () => !!__md.BK.hooi?.landen[3], 'de hooilanden');
await A.p.evaluate(() => {
  const maai = (land, doe, soort) => {
    for (let q = 0; q < 30; q += 5) {
      const van = [land.uit(8, q), land.uit(2, q)],
        naar = [land.uit(8, q + 5), land.uit(2, q + 5)];
      land[doe](van, naar);
      land.opWerk(soort, van, naar);
    }
  };
  maai(__md.M.weilanden.zoek('noord'), 'maai', 'maai');
  maai(__md.AK.velden.find((v) => v.id === 'oost').akker, 'oogst', 'oogst');
});
await tot(B, () => __md.M.weilanden.zoek('noord').tel().gemaaid > 170, 'B ziet het gemaaide gras in het noorden');
await tot(
  B,
  () => __md.AK.velden.find((v) => v.id === 'oost').akker.telling[0] > 650,
  'B ziet de stoppels in het oosten',
);
assert.ok(await B.p.evaluate(() => __md.M.weilanden.zoek('noord').gast && !__md.M.weilanden.zoek('dorp').tel().hoog));
// B gaat weg: zijn eigen maïs staat er weer
await B.p.evaluate(() => __md.SM.stop());
await tot(B, () => !__md.AK.akker.gast && __md.AK.akker.stap === 3, 'B heeft zijn eigen akker terug');
assert.equal(await A.p.evaluate(() => __md.AK.akker.stap), 1);
assert.equal(fouten(), 0);
await klaar();
console.log('goed');
process.exit(0);
