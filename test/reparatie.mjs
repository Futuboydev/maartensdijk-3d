// Schade blijft bewaard, en een garage maakt het tegen betaling. Rekent eerst, en rijdt dan als bezoeker naar binnen.
//   node test/reparatie.mjs            MOB=1 als telefoon, BEELD=0 alleen rekenen
//   node test/reparatie.mjs beeld      met plaatjes in werk/reparatie_*.jpg
import path from 'path';
import assert from 'node:assert/strict';
import { dorp } from './dorp.mjs';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { betaal, Conditie, HOUDT, procent, reparatie, welk } from '../src/conditie.js';
import { GARAGES, garageBij, garagesVast, HAL, maakt, naar, opGarage, uit, VAST, VELD } from '../src/garage.js';
import { maakOpslag } from '../src/opslag.js';
import { Progressie } from '../src/progressie.js';
import { kosten, Schade } from '../src/schade.js';

const { BEELD, MOB, STAAND } = process.env;

// ---- prijs en procenten ----
assert.deepEqual([reparatie('auto', 0), reparatie('auto', 0.01), reparatie('auto', 1)], [0, 5, 70]);
for (const n of HOUDT) {
  let vorige = 0;
  for (let s = 0; s <= 1; s += 0.05) {
    const prijs = reparatie(n, s);
    assert.ok(prijs >= vorige && prijs % 5 === 0, n);
    vorige = prijs;
  }
}
assert.ok(reparatie('f35', 0.5) > reparatie('heli', 0.5));
assert.deepEqual([procent(0), procent(0.006), procent(0.4), procent(1)], [100, 99, 60, 1]);

// ---- bewaren, per voertuig ----
{
  const data = new Map(),
    opslag = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) },
    nieuw = () => new Conditie(maakOpslag(false, opslag)),
    auto = { soort: 'auto', variant: 'auto' };
  let C = nieuw();
  C.begin(auto);
  assert.deepEqual([auto.schade, auto.deuken], [0, []]);
  auto.schade = 0.3;
  auto.deuken = [[0.8, 0.6, -2, 0.1]];
  C.onthoud(auto);
  auto.schade = 0.45; // het telt op
  C.onthoud(auto);
  // de motorfiets is hetzelfde toestel, maar heeft zijn eigen schade
  auto.variant = 'motorfiets';
  C.begin(auto);
  assert.deepEqual([welk(auto), auto.schade, auto.deuken.length], ['motorfiets', 0, 0]);
  // wat van een ander is, blijft niet bewaard
  auto.variant = 'brandwagen';
  C.begin(auto);
  auto.schade = 0.5;
  C.onthoud(auto, true);
  // na opnieuw laden is alles er nog
  C = nieuw();
  assert.deepEqual(Object.keys(C.staat), ['auto']);
  const weer = { soort: 'auto', variant: 'auto' };
  C.begin(weer);
  assert.deepEqual([weer.schade, weer.deuken], [0.45, [[0.8, 0.6, -2, 0.1]]]);
  // gemaakt is gemaakt
  weer.schade = 0;
  weer.deuken = [];
  C.onthoud(weer, true);
  assert.deepEqual(nieuw().staat, {});
  // sandbox heeft zijn eigen voortgang, en rommel in de opslag doet niets
  data.set(
    'md_conditie',
    JSON.stringify({ auto: { s: 'veel', d: 4 }, heli: { s: 7, d: [[1, 2], [99, 0, 0, 5], 'x'] }, x: 1 }),
  );
  C = nieuw();
  assert.deepEqual(C.staat, { heli: { s: 1, d: [[9, 0, 0, 0.24]] } });
  assert.deepEqual(new Conditie(maakOpslag(true, opslag)).staat, {});
}
// ---- betalen ----
{
  const P = new Progressie({});
  P.staat.geld = 50;
  assert.equal(betaal(P, 55), false);
  assert.equal(P.geld, 50);
  for (const raar of [-5, NaN, 0.5, Infinity]) assert.equal(betaal(P, raar), false);
  assert.ok(betaal(P, 50));
  assert.equal(P.geld, 0);
  assert.ok(betaal(new Progressie({ sandbox: true }), 0));
}
// ---- vliegtuigen gaan ook stuk, maar niet van een zachte landing of door schuren ----
{
  const S = new Schade({}, {}),
    v = { soort: 'heli', lucht: true, voet: [1.5, 5], pos: { y: 0 }, grond: 0 };
  S.klap(v, 0.12);
  assert.ok(!v.schade);
  S.klap(v, 0.8);
  const na = v.schade;
  assert.equal(na, kosten(0.8, 'heli'));
  S.klap(v, 0.8);
  assert.equal(v.schade, na, 'twee keer in een tel');
  S.tik(1, 0, 0);
  S.klap(v, 0.8);
  assert.ok(v.schade > na, 'het telt niet op');
}
// ---- de plekken ----
{
  const M = dorp();
  for (const g of GARAGES) {
    const [x, z] = uit(g, 3, -2),
      [v, l] = naar(g, x, z);
    assert.ok(Math.abs(v - 3) < 1e-6 && Math.abs(l + 2) < 1e-6, g.id);
  }
  // onder het dak en op het veld stond nog niets, en ervoor kun je rijden
  for (const [n, m] of [
    [0, HAL],
    [3, VELD],
  ])
    for (let v = -m.achter; v < m.voor + 8; v += 0.5)
      for (let l = -m.half; l <= m.half; l += 0.5) {
        const [x, z] = uit(GARAGES[n], v, l);
        assert.ok(!M.vast(x, z), `${GARAGES[n].id}: hier staat al iets, ${v} ${l}`);
      }
  assert.ok(!M.vast(GARAGES[2].x, GARAGES[2].z));
  garagesVast(M.terrein);
  // de wagenbouw ligt in Groenekan, op een andere kaart; daar staat het bord tegen de gevel
  for (const [g, v0, , l0] of VAST)
    if (g !== GARAGES[1]) assert.ok(M.vast(...uit(g, v0 + 0.05, l0 + 0.05)), g.id + ' is niet vast');
  assert.ok(!M.vast(...uit(GARAGES[0], 1, 1)), 'je kunt er niet in');
  assert.ok(opGarage(GARAGES[0].x, GARAGES[0].z) && !opGarage(GARAGES[0].x + 20, GARAGES[0].z));
  const bij = (g, meer) => garageBij({ x: g.x, z: g.z, v: 0, ...meer })?.id,
    [garage, bouw, erf, veld] = GARAGES;
  assert.equal(bij(garage, { soort: 'auto' }), 'garage');
  assert.equal(bij(garage, { soort: 'auto', v: 9 }), undefined);
  assert.equal(bij(bouw, { soort: 'auto', variant: 'vrachtwagen' }), 'wagenbouw');
  assert.equal(bij(erf, { soort: 'trekker' }), 'erf');
  assert.equal(bij(erf, { soort: 'auto' }), undefined);
  assert.equal(bij(veld, { soort: 'heli', lucht: true, staat: true }), 'veld');
  assert.equal(bij(veld, { soort: 'heli', lucht: true, staat: false }), undefined);
  assert.equal(bij(garage, { soort: 'heli', lucht: true, staat: true }), undefined);
  for (const v of [{ soort: 'auto' }, { soort: 'trekker' }, { soort: 'f35', lucht: true }])
    assert.ok(GARAGES.some((g) => maakt(g, v)));
}
console.log('het rekenwerk klopt');
if (BEELD === '0') process.exit();

// ---- als bezoeker ----
const s = await server(),
  b = await browser(),
  p = await (
    await b.newContext(
      MOB
        ? {
            viewport: STAAND ? { width: 390, height: 844 } : { width: 844, height: 390 },
            isMobile: true,
            hasTouch: true,
          }
        : { viewport: { width: 1200, height: 675 } },
    )
  ).newPage(),
  fouten = [],
  beelden = process.argv.includes('beeld'),
  beeld = (n) => p.evaluate((n) => __frame(n), n),
  klik = (q) => p.evaluate((q) => document.querySelector(q).click(), q),
  schot = (naam) =>
    beelden &&
    p.screenshot({
      path: path.join(WERK, `reparatie_${MOB ? 'mob_' : ''}${naam}.jpg`),
      quality: 88,
      type: 'jpeg',
      timeout: 120000,
    }),
  // een beeld van de plek zelf: [vooruit, links, hoogte, draai, omhoog]
  foto = async (naam, g, v, l, oog, draai, op, fov = 60) => {
    if (!beelden) return;
    const [x, z] = uit(g, v, l);
    await p.evaluate(
      ([x, z, oog, k, op, fov]) => {
        for (let i = 0; i < 14; i++) __md.M.teken(x, oog, z, k, op, 0.03, { fov });
        __md.M.R.getContext().finish();
      },
      [x, z, oog, g.kijk + Math.PI + draai, op, fov],
    );
    await p
      .locator('canvas')
      .first()
      .screenshot({ path: path.join(WERK, `reparatie_${naam}.jpg`), quality: 88, type: 'jpeg', timeout: 120000 });
  },
  stand = () =>
    p.evaluate(() => ({
      schade: __md.R.v?.schade,
      deuken: __md.R.v?.deuken?.length,
      knop: !document.querySelector('#k_garage').hidden,
      vak: document.querySelector('#m_heelvak').hidden ? '' : document.querySelector('#m_heelvak').textContent,
      geld: __md.PR.geld,
      open: !!document.querySelector('#garage[open]'),
      tekst: document.querySelector('#garage').innerText,
      bewaard: JSON.parse(localStorage.getItem('md_conditie') || '{}'),
    })),
  laad = async () => {
    await p.goto(s.url);
    await p.waitForFunction(() => window.__md?.GA && __md.SD && __md.M.compleet && __md.R.vloot.auto, null, {
      timeout: 90000,
      polling: 100,
    });
  },
  neem = async (soort) => {
    await klik('#b_' + soort);
    await p.waitForFunction((n) => __md.R.v?.soort === n, soort, { timeout: 60000, polling: 100 });
    await beeld(2);
  };
p.on('pageerror', (e) => fouten.push(e.message));
luister(p);
await p.addInitScript(() => {
  let rij = [],
    t = 0;
  window.requestAnimationFrame = (f) => rij.push(f);
  window.__frame = (n = 1) => {
    for (let i = 0; i < n; i++) {
      t += 33;
      const l = rij;
      rij = [];
      for (const f of l) f(performance.now() + t);
      window.__md?.M.R.getContext().finish();
    }
  };
  if (localStorage.getItem('md_kw')) return;
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
  localStorage.setItem('md_progressie', JSON.stringify({ geld: 30, voertuigen: ['auto', 'heli'], missies: {} }));
  localStorage.setItem(
    'md_conditie',
    JSON.stringify({ auto: { s: 0.5, d: [[0.7, 0.6, -1.9, 0.2]] }, heli: { s: 0.2, d: [] } }),
  );
});
await laad();
await foto('garage', GARAGES[0], 15, -4, 1.8, -0.25, 0.05);
await foto('binnen', GARAGES[0], 5, 1.5, 1.7, 0.1, -0.06, 75);
await foto('veld', GARAGES[3], 24, 6, 5, 0.2, -0.14);
await foto('veld_op', GARAGES[3], 4, 0, 34, 0, -1.4);
await foto('erf', GARAGES[2], 9, 3, 1.8, 0.3, -0.05);
await foto('bouw', GARAGES[1], 10, 3, 1.8, 0.3, -0.05);
await neem('auto');
let r = await stand();
assert.ok(Math.abs(r.schade - 0.5) < 1e-6 && r.deuken === 1, 'de bewaarde schade is weg');
assert.equal(r.vak, '50% heel');
assert.equal(r.knop, false);
// uitstappen helpt niet meer
await p.evaluate(() => __md.R.stapUit());
await beeld(2);
await neem('auto');
assert.equal((await stand()).schade, 0.5);
// naar de garage: eerst te weinig geld
const parkeer = ([x, z, k]) => p.evaluate(([x, z, k]) => __md.R.v.neerzetten(x, z, k), [x, z, k]);
await parkeer([...uit(GARAGES[0], 0.4, 2.6), GARAGES[0].kijk + Math.PI]);
await beeld(3);
r = await stand();
assert.ok(r.knop, 'geen knop bij de garage');
assert.deepEqual(
  await p.evaluate(() => {
    const k = document.querySelector('#k_garage').getBoundingClientRect();
    return ['#meter', '#pedalen', '#mini', '#straat', '#taken'].filter((q) => {
      const e = document.querySelector(q),
        a = e?.getBoundingClientRect();
      return (
        a?.width && e.checkVisibility() && a.left < k.right && a.right > k.left && a.top < k.bottom && a.bottom > k.top
      );
    });
  }),
  [],
  'de knop ligt ergens overheen',
);
await beeld(12);
await schot('knop');
if (MOB) await klik('#k_garage');
else await p.keyboard.press('KeyE');
await beeld(2);
r = await stand();
assert.ok(r.open && /€35/.test(r.tekst) && /€5 tekort/.test(r.tekst), r.tekst);
assert.ok(await p.evaluate(() => document.querySelector('#garage .ja').disabled));
await schot('tekort');
await klik('#garage .licht');
assert.equal((await stand()).open, false);
// en dan genoeg
await p.evaluate(() => (__md.PR.staat.geld = 60));
await beeld(3);
await klik('#k_garage');
await beeld(8);
await schot('offerte');
await klik('#garage .ja');
await beeld(3);
r = await stand();
assert.deepEqual([r.schade, r.deuken, r.geld, r.knop, r.vak, r.open], [0, 0, 25, false, '', false]);
assert.deepEqual(Object.keys(r.bewaard), ['heli']);
assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('md_progressie')).geld), 25);
// opnieuw laden: gerepareerd en betaald blijft zo
await laad();
await neem('auto');
r = await stand();
assert.deepEqual([r.schade, r.geld], [0, 25]);
// een klap telt meteen, en staat na even in de opslag
await p.evaluate(() => {
  const { R } = __md;
  R.v.schade = 0.1;
});
await beeld(2);
assert.equal((await stand()).bewaard.auto.s, 0.1);
await p.evaluate(() => __md.R.stapUit());
await beeld(2);
// de helikopter kan er alleen op het veld
await neem('heli');
assert.ok(Math.abs((await stand()).schade - 0.2) < 1e-6);
await parkeer([...uit(GARAGES[3], 0, 0), 0]);
await p.evaluate(() => (__md.R.v.staat = true));
await beeld(3);
r = await stand();
assert.ok(r.knop, 'geen knop op het onderhoudsveld');
await beeld(12);
await schot('heli');
await klik('#k_garage');
await beeld(2);
assert.match((await stand()).tekst, /€95/);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
