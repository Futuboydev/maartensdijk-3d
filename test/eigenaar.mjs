// Elk pand een eigenaar bij samen spelen: eerst het rekenwerk, dan twee bezoekers via een echte verbinding.
//   node test/eigenaar.mjs           beelden komen in werk/samen_eigenaar_*.png, BEELD=0 slaat ze over
//   REKEN=1 node test/eigenaar.mjs   alleen het rekenwerk
import assert from 'node:assert/strict';
import { eigenaars, Kadaster } from '../src/eigenaar.js';
import { keurVerbouwd } from '../src/pand.js';
import { Progressie } from '../src/progressie.js';

{
  const p = (id, bezit, x) => ({ id, saldo: { bezit, sandbox: false }, ...x }),
    L = [p(3, ['loods', 'studio']), p(1, ['studio']), p(0, ['winkel'], { robot: true }), p(2, ['winkel'])];
  L.push({ id: 4, saldo: { bezit: ['landhuis'], sandbox: true } }, { id: 5 });
  const E = eigenaars(L);
  assert.deepEqual(Object.fromEntries(Object.entries(E).map(([k, q]) => [k, q.id])), {
    studio: 1,
    loods: 3,
    winkel: 2,
  });

  // twee spelers kopen in dezelfde tel: precies een houdt het, en de ander heeft weer wat hij had
  for (const [a, b, wint] of [
    [{ id: 0 }, { id: 1 }, 0],
    [{ id: 4 }, { id: 2 }, 1],
    [{ id: 0, robot: true }, { id: 3 }, 1],
  ]) {
    const S = [a, b].map((ik) => {
      const kas = new Progressie();
      kas.verdien(9000);
      return { ik, kas, K: new Kadaster((id) => kas.draaiTerug(id)) };
    });
    S[0].kas.koopVastgoed('studio');
    S[1].kas.koopVastgoed('studio');
    S.forEach((s, i) => s.K.gekocht('studio', [S[1 - i].ik.id], 1000));
    const zien = S.map((s) => ({ ...s.ik, saldo: { bezit: [...s.kas.staat.vastgoed], sandbox: false } }));
    const weg = S.map((s, i) => s.K.kijk(s.ik, [zien[1 - i]], 1900));
    assert.deepEqual(S.map((s) => s.kas.bezitVastgoed('studio')).indexOf(true), wint);
    assert.equal(S.filter((s) => s.kas.bezitVastgoed('studio')).length, 1);
    assert.equal(S[1 - wint].kas.geld, 9000);
    assert.equal(S[wint].kas.geld, 8800);
    assert.equal(weg[1 - wint][0][0], 'studio');
    assert.deepEqual(S[1 - wint].K.kijk(S[1 - wint].ik, [zien[wint]], 2000), []);
  }
  // met hypotheek en verbouwd komt ook alles terug
  const kas = new Progressie();
  kas.verdien(9000);
  assert.ok(kas.koopMetHypotheek('dorpswoning', 120));
  assert.ok(kas.verbouw('dorpswoning', 'kozijn', 'groen'));
  assert.ok(kas.draaiTerug('dorpswoning'));
  assert.deepEqual([kas.geld, kas.bank.schuld, kas.bank.B.goed], [9000, 0, 0]);
  assert.equal(kas.draaiTerug('dorpswoning'), false);
  // wie er toen nog niet was, of het pand pas veel later laat zien, pakt niets af
  let terug = 0;
  const K = new Kadaster(() => ++terug);
  K.gekocht('loods', [2], 0);
  assert.deepEqual(K.kijk({ id: 3 }, [p(1, ['loods'])], 500), []);
  assert.deepEqual(K.kijk({ id: 3 }, [p(2, ['loods'])], 20000), []);
  assert.equal(terug, 0);
  // van een ander komt alleen binnen wat echt kan, en alleen van panden die hij heeft
  const raar = { studio: { gevel: 'salie', dak: 'goud', los: 1 }, landhuis: { dak: 'oranje', tuin: 'ja' }, loods: 'x' };
  assert.deepEqual(keurVerbouwd(raar, ['studio', 'landhuis', 'loods', 'constructor']), {
    studio: { gevel: 'salie' },
    landhuis: { tuin: 'ja' },
  });
  assert.equal(keurVerbouwd(raar, ['winkel']), null);
  for (const niets of [undefined, null, 7, 'studio', []]) assert.equal(keurVerbouwd(niets, ['studio']), null);
  console.log('rekenen goed');
}
if (process.env.REKEN) process.exit(0);

const { bezoeker, fouten, klaar, mob } = await import('./bezoekers.mjs'),
  A = await bezoeker('A'),
  B = await bezoeker('B', mob);
const samen = async (ms) => {
    for (const eind = Date.now() + ms; Date.now() < eind;) await Promise.all([A.stap(), B.stap()]);
  },
  /** laat beide spelen tot dit bij q waar is */
  tot = async (q, f, a) => {
    for (let i = 0; i < 60; i++) {
      if (await q.p.evaluate(f, a)) return;
      await samen(400);
    }
    assert.fail(q.naam + ' ziet het niet: ' + f);
  },
  klik = (q, k) => q.p.evaluate((k) => document.querySelector(k).click(), k),
  koop = async (q, id) => {
    await klik(q, `#munda [data-vastgoed=${id}]`);
    await klik(q, '#munda [data-doe=koop]');
  },
  merk = (id) => `#munda [data-vastgoed=${id}] i`;
await Promise.all([A.open(), B.open()]);
await A.p.evaluate(() => __md.SM.maak());
const code = await A.p.evaluate(() => __md.SM.code);
await B.p.evaluate((code) => __md.SM.kom(code), code);
for (const q of [A, B]) {
  await klik(q, '#loop');
  await tot(q, () => !document.querySelector('#spel').hidden && __md.SM.spelers.length === 2 && __md.PB);
  await q.p.evaluate(() => (__md.PR.boete(1e9), __md.PR.verdien(5000)));
  await klik(q, '#k_munda');
}
// A koopt de studio: B ziet van wie hij is en kan hem niet kopen, de loods nog wel
await koop(A, 'studio');
await klik(A, '#mundapand .rij button');
await tot(B, (k) => /Van Rood/.test(document.querySelector(k).textContent), merk('studio'));
await klik(B, '#munda [data-vastgoed=studio]');
assert.ok(await B.p.evaluate(() => document.querySelector('#munda [data-doe=koop]').disabled));
assert.match(await B.p.textContent('#mundapand'), /EigenaarRood.*van Rood/);
await B.foto('eigenaar_pand');
await klik(B, '#munda .terug');
assert.match(await B.p.textContent(merk('loods')), /Te koop/);
await B.foto('eigenaar_lijst');
// in het dorp staat er een bord in zijn kleur
await tot(B, () => (__md.PB.bij(__md.M.oog || { x: 0, y: 0, z: 0 }), !!__md.PB.los.studio));
assert.deepEqual(await B.p.evaluate(() => Object.keys(__md.PB.staat)), []);
// en verbouwt A hem, dan ziet B dat ook, zonder dat het van B wordt
const kijkB = () => tot(B, () => (__md.PB.bij(__md.M.oog || { x: 0, y: 0, z: 0 }), !!__md.PB.los.studio)),
  groen = () => B.p.evaluate(() => __md.PB.geverfd.length),
  punten = () =>
    B.p.evaluate(
      () => __md.PB.los.studio.o.geometry.attributes.position?.count ?? __md.PB.los.studio.o.geometry.index.count,
    ),
  kaal = await punten();
assert.equal(await groen(), 0);
const verbouwd = await A.p.evaluate(() => {
  const had = __md.PR.geld;
  for (const [wat, keus] of [
    ['gevel', 'salie'],
    ['kozijn', 'wit'],
    ['tuin', 'ja'],
  ])
    __md.PR.verbouw('studio', wat, keus);
  return had - __md.PR.geld;
});
await tot(B, () => (__md.PB.bij(__md.M.oog || { x: 0, y: 0, z: 0 }), __md.PB.geverfd.length > 0));
await kijkB();
assert.ok((await punten()) > kaal + 500, 'de bakken met planten staan er niet');
assert.deepEqual(await B.p.evaluate(() => [Object.keys(__md.PB.staat), __md.PR.staat.verbouwd]), [[], {}]);
// tegelijk: B staat al op ja als A koopt, en ze klikken binnen dezelfde tel
await klik(A, '#munda .terug');
await koop(A, 'loods');
await koop(B, 'loods');
await Promise.all([A, B].map((q) => klik(q, '#mundapand .rij button')));
await tot(B, () => __md.PR.geld === 5000 && !__md.PR.bezitVastgoed('loods'));
await samen(1500);
assert.deepEqual(await A.p.evaluate(() => __md.PR.staat.vastgoed), ['studio', 'loods']);
assert.equal(await A.p.evaluate(() => __md.PR.geld), 5000 - 850 - verbouwd);
// A verkoopt: dan kan B hem kopen
await klik(A, '#munda [data-doe=verkoop]');
await klik(A, '#mundapand .rij button');
await tot(B, (k) => /Te koop/.test(document.querySelector(k).textContent), merk('loods'));
await B.p.evaluate(
  () => document.querySelector('#munda .terug').hidden || document.querySelector('#munda .terug').click(),
);
await koop(B, 'loods');
await klik(B, '#mundapand .rij button');
await tot(A, (k) => /Van Blauw/.test(document.querySelector(k).textContent), merk('loods'));
// Beide aankopen zijn in de kamer zichtbaar, ook als iemand de kaart open laat.
await B.p.evaluate(() => document.querySelector('#munda').close());
await klik(B, '#k_kaart');
await klik(B, '#k_pandenkaart');
const opKaart = (id) => `#plekken [data-pand=${id}] small`;
assert.equal(await B.p.textContent(opKaart('studio')), 'Van Rood');
assert.equal(await B.p.textContent(opKaart('loods')), 'Van jou');
assert.equal(await B.p.textContent(opKaart('winkel')), 'Te koop');
await B.foto('eigenaar_kaart');
// A gaat weg: zijn studio is voor B weer te koop, en A houdt hem zelf
await A.p.evaluate(() => __md.SM.stop());
await tot(B, (k) => document.querySelector(k).textContent === 'Te koop', opKaart('studio'));
await B.p.evaluate(() => document.querySelector('#kaart').close());
await klik(B, '#k_munda');
await tot(B, (k) => /Te koop/.test(document.querySelector(k).textContent), merk('studio'));
assert.ok(await A.p.evaluate(() => __md.PR.bezitVastgoed('studio')));
await tot(B, () => (__md.PB.bij(__md.M.oog || { x: 0, y: 0, z: 0 }), !__md.PB.geverfd.length && !__md.PB.los.studio));
assert.equal(fouten(), 0);
console.log('eigenaar goed');
await klaar();
process.exit(0);
