// Branden blussen: klopt het rekenwerk van vuur en water, en kun je in het spel met de brandweerwagen naar de brand, de slang
// pakken, blussen en betaald krijgen? Met beeld erachter komen er plaatjes in werk/blussen_*.jpg.
//   node test/blussen.mjs          MOB=1 node test/blussen.mjs          node test/blussen.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import { Blus, daken, DINGEN, PAND, PLEKKEN } from '../src/blus.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const MOB = !!process.env.MOB,
  BEELD = process.argv.includes('beeld');
{
  // ---- rekenen ----
  let zaad = 3;
  const kans = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647,
    W = new Blus(kans),
    gezien = new Set();
  let was = null;
  for (let i = 0; i < 200; i++) {
    const p = W.steekAan({ x: -1070, z: 480 });
    assert.notEqual(p, was, 'twee keer achter elkaar op dezelfde plek');
    assert.ok(Math.hypot(p.x + 1070, p.z - 480) > 90, 'vlak bij jou');
    assert.ok(DINGEN[p.soort], p.soort);
    gezien.add((was = p));
  }
  assert.equal(gezien.size, PLEKKEN.length - 1, 'niet elke plek komt voorbij');
  // vanzelf gaat het nooit uit
  for (let i = 0; i < 1200; i++) assert.ok(!W.tik(0.05, { x: 0, z: 0 }).some((w) => w[0] === 'klaar'));
  assert.ok(W.kracht > 0.99, 'het vuur groeit niet');
  assert.ok(W.roet > 0.5, 'het ding wordt niet zwart');
  // elk ding is van een meter of negen te blussen, ook als je er pas laat bent
  for (const [nr, { soort }] of PLEKKEN.entries()) {
    W.steekAan(null, nr);
    for (let i = 0; i < 400; i++) W.tik(0.05, { x: 0, z: 0 });
    const [x, z] = W.uit(0, 9),
      wagen = { x: W.uit(4, 14)[0], z: W.uit(4, 14)[1] },
      s = { x, z, kijk: 0, hoogte: 0, oog: 1.64, h: 0 };
    assert.ok(W.raak(W.plek.x, W.plek.z) && !W.raak(x, z));
    W.slang = W.water = true;
    let tijd = 0,
      klaar = null;
    while (!klaar && tijd < 120) {
      const f = W.vuur.filter((v) => v.k > 0).sort((a, b) => a.y - b.y)[0],
        [fx, fz] = W.uit(f.x, f.z),
        d = Math.hypot(fx - s.x, fz - s.z);
      s.kijk = Math.atan2(s.x - fx, s.z - fz);
      // iets hoger richten: water valt
      s.hoogte = Math.atan2(f.y - s.oog + 0.0218 * d * d * 0.55, d);
      klaar = W.tik(0.05, s, wagen).find((w) => w[0] === 'klaar');
      tijd += 0.05;
    }
    assert.ok(klaar, soort + ' gaat niet uit');
    assert.ok(tijd > 4 && tijd < 60, `${soort}: ${tijd.toFixed(0)} tellen`);
    assert.equal(klaar[1], 3);
    assert.ok(!W.brandt && W.branden === 0);
  }
  // wie op tijd is ziet het gras niet branden; wie laat is wel, tot een grens, en ook dan is het te blussen
  for (const [nr, { soort }] of PLEKKEN.entries()) {
    W.steekAan(null, nr);
    const eerst = W.vuur.length,
      wacht = (tel) => {
        for (let i = 0; i < tel / 0.05; i++) W.tik(0.05, { x: 0, z: 0 });
      };
    wacht(W.ruim * 0.35);
    assert.equal(W.vuur.length, eerst, soort + ': het vuur breidt te vroeg uit');
    wacht(60);
    const half = W.vuur.length;
    assert.ok(half > eerst + 2, soort + ': het vuur breidt niet uit');
    // water houdt het tegen
    for (let i = 0; i < 400; i++) {
      W.groei.water();
      W.tik(0.05, { x: 0, z: 0 });
    }
    assert.equal(W.vuur.length, half, soort + ': water houdt het niet tegen');
    wacht(600);
    const gras = W.vuur.filter((f) => f.gras);
    assert.ok(gras.length > 8 && gras.length <= 14, soort + ': ' + gras.length);
    assert.ok(gras.every((f) => Math.hypot(f.x, f.z) < 7 && !W.raak(...W.uit(f.x, f.z)) && f.zwart > 0.5));
    // rondom blussen
    const hoek = (q) => W.uit(Math.sin(q) * 11, Math.cos(q) * 11);
    W.slang = W.water = true;
    let klaar = null,
      tijd = 0;
    for (; !klaar && tijd < 240; tijd += 0.05) {
      const [x, z] = hoek(tijd * 0.12),
        af = (f) => Math.hypot(W.uit(f.x, f.z)[0] - x, W.uit(f.x, f.z)[1] - z),
        f = W.vuur.filter((v) => v.k > 0).sort((a, b) => af(a) - af(b))[0],
        d = af(f),
        [fx, fz] = W.uit(f.x, f.z);
      klaar = W.tik(
        0.05,
        { x, z, kijk: Math.atan2(x - fx, z - fz), hoogte: Math.atan2(f.y - 1.6 + 0.012 * d * d, d), oog: 1.64, h: 0 },
        { x, z },
      ).find((w) => w[0] === 'klaar');
    }
    assert.ok(klaar && klaar[1] === 1, `${soort}: te laat is ook nog te blussen, voor een ster: ${klaar} ${W.branden}`);
  }
  // wie niets doet ziet het overslaan op de gebouwen, tot een grens; wie meteen blust niet
  const huizen = ({ x, z }, straal) => {
    const L = [];
    for (let a = -straal; a <= straal; a += 15)
      for (let b = -straal; b <= straal; b += 15)
        if (Math.hypot(a, b) > 20 && Math.hypot(a, b) < straal) L.push([x + a, z + b, 7]);
    return L;
  };
  {
    const V = new Blus(kans, undefined, huizen),
      na = (tel) => {
        for (let i = 0; i < tel / 0.05; i++) V.tik(0.05, { x: 0, z: 0 });
      };
    V.steekAan(null, 2);
    const begin = V.branden;
    na(180);
    assert.ok(V.panden.length >= 5 && V.branden > begin * 4, `na drie minuten: ${V.branden}`);
    assert.ok(V.sterren < 3);
    // elke druppel op het vuur houdt het tegen, ook uit de lucht
    const nu = V.panden.length,
      heet = V.panden[0],
      plek = V.uit(heet.x, heet.z);
    for (let i = 0; i < 60; i++) {
      V.natte(...plek, 1);
      heet.k = 0.5;
      na(0.5);
    }
    assert.equal(V.panden.length, nu, 'water houdt het overslaan niet tegen');
    na(900);
    assert.equal(V.panden.length, PAND.meest);
    assert.ok(V.panden.every((f) => Math.hypot(f.x, f.z) < PAND.ver + 1 && f.zwart > 0.5));
    assert.equal(V.sterren, 1);
    // de Chinook krijgt alles uit: in een zak zit genoeg voor een paar daken
    let zakken = 0;
    for (; V.brandt && zakken < 40; zakken++)
      for (let i = 0; i < 90; i++) {
        const f = V.naaste(...plek);
        V.natte(f.x + (kans() - 0.5) * 6, f.z + (kans() - 0.5) * 6, 7500 / 90);
        V.tik(0.05, { x: 0, z: 0 });
      }
    console.log('zakken water voor de grootste brand:', zakken);
    assert.ok(zakken > 2 && zakken < 20, `${zakken} zakken`);
    // en met een zak ben je er op tijd bij
    V.steekAan(null, 2);
    for (let i = 0; i < 90; i++) V.natte(V.plek.x, V.plek.z, 7500 / 90);
    V.tik(0.05, { x: 0, z: 0 });
    assert.equal(V.klaar, 3);
    na(600);
    assert.equal(V.panden.length, 0);
    // van de grond af raakt de straal een brandend huis ook
    V.steekAan(null, 2);
    V.pand1(...V.naar(V.plek.x, V.plek.z - 30), 9);
    for (const f of V.vuur) if (!f.pand) f.k = 0;
    V.slang = V.water = true;
    let tijd = 0;
    for (; V.brandt && tijd < 90; tijd += 0.05)
      V.tik(
        0.05,
        { x: V.plek.x, z: V.plek.z - 19, kijk: 0, hoogte: 0.2, oog: 1.64, h: 0 },
        { x: V.plek.x, z: V.plek.z - 12 },
      );
    console.log('een huis blussen met de slang:', tijd.toFixed(0), 'tellen');
    assert.ok(!V.brandt && tijd > 3 && tijd < 45, `${tijd.toFixed(0)} tellen`);
  }
  // alleen daken, geen heggen en schuttingen, en nooit dichter op elkaar dan de maat
  {
    const L = daken(
      {
        dakhoogte: (x, z) =>
          Math.abs(x - 40) < 20 && Math.abs(z) < 5 ? 8 : Math.abs(z - 30) < 1 ? 6 : z < -20 ? 2 : 0,
      },
      { x: 0, z: 0 },
      100,
    );
    assert.ok(L.length >= 2 && L.length <= 5, `${L.length}`);
    assert.ok(L.every(([x, z, y]) => x > 20 && x < 60 && Math.abs(z) < 5 && y === 8));
  }
  // waar het niet mag branden komt het vuur niet
  const kaal = new Blus(kans, () => false);
  kaal.steekAan(null, 0);
  for (let i = 0; i < 12000; i++) kaal.tik(0.05, { x: 0, z: 0 });
  assert.ok(!kaal.vuur.some((f) => f.gras));
  // de slang is niet eindeloos
  W.steekAan(null, 0);
  W.slang = true;
  assert.ok(W.tik(0.05, { x: 60, z: 0, kijk: 0, hoogte: 0, oog: 1.6 }, { x: 0, z: 0 }).some((w) => w[0] === 'strak'));
  assert.ok(!W.slang);
  // te laat: minder sterren
  W.tijd = W.ruim + 1;
  assert.equal(W.sterren, 2);
  W.tijd = W.ruim * 1.6 + 1;
  assert.equal(W.sterren, 1);
  console.log('rekenen goed');
}

// ---- in het spel ----
const s = await server(),
  b = await browser(),
  p = await b.newPage(
    MOB
      ? { viewport: { width: 393, height: 851 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1280, height: 720 } },
  ),
  foto = async (naam) =>
    BEELD && (await p.screenshot({ path: path.join(WERK, `blussen_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
luister(p);
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
await p.addInitScript(() => {
  let rij = [],
    tijd = 0;
  window.requestAnimationFrame = (f) => rij.push(f);
  window.__frame = (n = 1) => {
    for (let i = 0; i < n; i++) {
      tijd += 33;
      const nu = rij;
      rij = [];
      for (const f of nu) f(performance.now() + tijd);
      window.__md?.M.R.getContext().finish();
    }
  };
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.BL, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// het vuur kan overal: vrij van muren, en de wagen kan er dichtbij genoeg komen
const plekken = await p.evaluate(async () => {
  const { BL, R, S } = __md;
  await R.haal('auto');
  return BL.W.plek ? 0 : R.wegen.length;
});
assert.ok(plekken > 100);
await p.evaluate(() => __md.BL.brand(2));
let w = await p.evaluate(() => {
  __frame(2);
  const { BL, M } = __md;
  return {
    zin: BL.stap().zin,
    tekst: document.querySelector('#melding').textContent,
    vel: BL.beeld.vel.visible,
    dicht: !!M.hinder(BL.W.plek.x, BL.W.plek.z),
    knop: document.querySelector('#k_blus').hidden,
  };
});
assert.equal(w.zin, 'Haal de brandweerwagen bij de kazerne.');
assert.match(w.tekst, /een stapel hout/);
assert.ok(w.vel && w.dicht && w.knop, JSON.stringify(w));

// het gras kan op de meeste plekken vlam vatten, en nooit vlak bij een huis, op straat of op een erf
const groei = await p.evaluate(async (n) => {
  const { BL, M } = __md,
    { W } = BL,
    uit = [],
    panden = [];
  await M.laadDak();
  for (let nr = 0; nr < n; nr++) {
    W.steekAan(null, nr);
    for (let i = 0; i < 6000; i++) W.tik(0.1, { x: 0, z: 0 });
    const P = W.panden.map((f) => [...W.uit(f.x, f.z), f.y]);
    panden.push(P.length);
    if (P.some(([x, z, y]) => y < 2.4 || M.dakhoogte(x, z) !== y)) uit.push([nr, 0, 'geen dak']);
    const G = W.vuur.filter((f) => f.gras).map((f) => W.uit(f.x, f.z)),
      fout = G.filter(
        ([x, z]) =>
          [1, 7, 9].includes(M.bodem(x, z)) ||
          M.vast(x, z) ||
          [0, 1, 2, 3, 4, 5, 6, 7].some(
            (i) => M.dakhoogte(x + Math.cos(i * 0.785) * 7, z + Math.sin(i * 0.785) * 7) > 0,
          ),
      );
    uit.push([nr, G.length, fout.length]);
  }
  BL.brand(2);
  window.__panden = panden;
  return uit;
}, PLEKKEN.length);
console.log(JSON.stringify(groei));
assert.ok(
  // op bestrating of vlak bij huizen blijft het bij het ding zelf
  groei.every(([, n, fout]) => n <= 14 && !fout) && groei.filter(([, n]) => n >= 6).length >= 6,
  JSON.stringify(groei),
);

// en het slaat over op de huizen eromheen, als die er zijn
const daarna = await p.evaluate(() => window.__panden);
console.log('gebouwen:', daarna.join());
assert.ok(daarna.every((n) => n <= PAND.meest) && daarna.filter((n) => n > 15).length >= 7, daarna.join());

// bij de kazerne staat de wagen klaar
w = await p.evaluate(async () => {
  const { S, R } = __md;
  S.zet(-1375.7, 67.4, 1.9);
  __frame(2);
  const knop = document.querySelector('#k_blus'),
    uit = { knop: !knop.hidden && knop.textContent };
  knop.click();
  for (let i = 0; i < 300 && !(R.v && !R.wacht); i++) await new Promise((r) => setTimeout(r, 50));
  __frame(3);
  const { v } = R;
  return {
    ...uit,
    variant: v?.variant,
    zwaai: v?.zwaai,
    sirene: v?.sirene,
    chauffeur: v?.chauffeur.g.visible,
    geld: __md.PR.geld,
  };
});
assert.match(w.knop, /Rijd de brandweerwagen/);
assert.ok(w.variant === 'brandwagen' && w.zwaai && w.sirene && w.chauffeur, JSON.stringify(w));
const { geld } = w;
await foto('wagen');

// elke plek: past de wagen op de weg, dicht genoeg bij het vuur, en staat het ding nergens in?
const fout = await p.evaluate(() => {
  const { BL, R, S, M } = __md,
    uit = [];
  for (let i = 0; i < 11; i++) {
    BL.brand(i);
    const { x, z, kijk } = BL.W.plek,
      [b, d] = BL.W.ding.maat,
      q = R.wegplek(x - Math.sin(kijk) * 9, z - Math.cos(kijk) * 9, 0, R.v),
      ver = q ? Math.hypot(q[0] - x, q[1] - z) : 99;
    if (ver > 30) uit.push([i, 'weg', ver]);
    for (const r of [-b, 0, b])
      for (const v of [-d, 0, d]) {
        const [X, Z] = BL.W.uit(r, v);
        if (S.muur(X, Z, 0) || !M.opLand(X, Z, 0)) uit.push([i, 'vast', r, v]);
      }
  }
  return uit;
});
assert.deepEqual(fout, []);

// erheen: de sirene gaat uit, de lampen blijven aan
w = await p.evaluate(() => {
  const { BL, R } = __md,
    { v } = R;
  BL.brand(2);
  BL.zetSirene(v, true);
  __frame(1);
  const bord = document.querySelector('#m_tempo')?.hidden,
    { x, z, kijk } = BL.W.plek,
    q = R.wegplek(x - Math.sin(kijk) * 9, z - Math.cos(kijk) * 9, 0, v);
  v.neerzetten(...q);
  R.R.begin(v);
  __frame(6);
  const knop = document.querySelector('#k_blus');
  return { bord, sirene: v.sirene, zwaai: v.zwaai, knop: !knop.hidden && knop.textContent, zin: BL.stap().zin };
});
assert.ok(!w.sirene && w.zwaai, JSON.stringify(w));
assert.match(w.knop, /Pak de slang/);
if (MOB)
  assert.ok(
    await p.evaluate(() => {
      const r = (q) => document.querySelector(q).getBoundingClientRect(),
        a = r('#k_blus');
      return ['#p_rem', '#p_gas', '#meter', '#mini'].every((q) => {
        const b = r(q);
        return !b.width || a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom;
      });
    }),
    'de knop ligt over de bediening',
  );
assert.equal(w.zin, 'Stop hier en pak de slang.');
await foto('aankomst');

// uitstappen met de slang, water aan en blussen
w = await p.evaluate(() => {
  const { BL, R, S } = __md,
    { W } = BL,
    knop = document.querySelector('#k_blus');
  knop.click();
  __frame(2);
  const uit = { v: !!R.v, slang: W.slang, knop: knop.textContent, zicht: BL.beeld.H.g.visible };
  const [x, z] = W.uit(0, 8);
  S.zet(x, z, Math.atan2(x - W.plek.x, z - W.plek.z));
  knop.click();
  __frame(12);
  uit.druppels = W.druppels.length;
  return uit;
});
assert.ok(!w.v && w.slang && w.zicht && w.druppels > 5, JSON.stringify(w));
assert.match(w.knop, /Water aan/);
await foto('blussen');
w = await p.evaluate(() => {
  const { BL, S, PR } = __md,
    { W } = BL;
  let n = 0;
  for (; W.branden && n < 1500; n++) {
    const f = W.vuur.filter((v) => v.k > 0).sort((a, b) => a.y - b.y)[0],
      [x, z] = W.uit(f.x, f.z),
      d = Math.hypot(x - S.x, z - S.z);
    S.kijk = Math.atan2(S.x - x, S.z - z);
    S.hoogte = Math.atan2(f.y - 1.64 + 0.012 * d * d, d);
    BL.tik(0.033);
  }
  BL.tik(0.033);
  __frame(2);
  return {
    n,
    klaar: W.klaar,
    slang: W.slang,
    geld: PR.geld,
    tekst: document.querySelector('#melding').textContent,
    zwaai: BL.wagen.zwaai,
    vaker: PR.voltooid('brand'),
  };
});
assert.ok(w.klaar === 3 && !w.slang && !w.zwaai && w.vaker, JSON.stringify(w));
assert.equal(w.geld - geld, 3 * 80 + 150);
assert.match(w.tekst, /Brand meester/);
await foto('klaar');

// weg van de brand ruimt alles op, en je gewone auto is weer je gewone auto
w = await p.evaluate(async () => {
  const { BL, S, R, M } = __md;
  S.zet(-600, 100, 0);
  __frame(2);
  const uit = { plek: BL.W.plek, vel: BL.beeld.vel.visible, wacht: BL.wacht };
  const v = await R.neem('auto', 'vrachtwagen');
  __frame(2);
  uit.flits = v.U.uFlits.value;
  return uit;
});
assert.ok(!w.plek && !w.vel && w.wacht > 100 && !w.flits, JSON.stringify(w));

// de missie zet je meteen in de wagen bij een nieuwe brand
w = await p.evaluate(async () => {
  const { BL, R } = __md;
  R.klaar();
  __frame(1);
  await BL.begin();
  __frame(2);
  return { v: R.v?.variant, brandt: BL.W.brandt, zin: BL.stap().zin, d: Math.hypot(R.v.x + 1372, R.v.z - 69) };
});
assert.ok(w.v === 'brandwagen' && w.brandt && w.d < 60, JSON.stringify(w));
assert.equal(w.zin, 'Rijd naar de brand. De rook wijst je de weg.');
// een ander in de kamer ziet je wagen, met zwaailicht
w = await p.evaluate(async () => {
  const { SM, S, M } = __md,
    x = S.x + 12,
    { z } = S;
  let nu = performance.now();
  for (let i = 0; i < 400; i++) {
    nu += 50;
    SM.gasten.stand(2, [3, Math.round(nu), x, 0, z, 0.4, 0, 0, 0, 0, 0, 0, 50, 0], nu);
    SM.gasten.tik(0.05, nu, false);
    const v = SM.gasten.G.get(2)?.v;
    if (v?.variant === 'brandwagen' && v.U.uFlits.value) break;
    await new Promise((r) => setTimeout(r, 20));
  }
  const v = SM.gasten.G.get(2)?.v,
    uit = { variant: v?.variant, flits: v?.U.uFlits.value, los: v !== __md.R.vloot.auto };
  SM.gasten.weg(2);
  return uit;
});
assert.ok(w.variant === 'brandwagen' && w.flits && w.los, JSON.stringify(w));
assert.deepEqual(fouten, []);
console.log('blussen goed');
await b.close();
s.stop();
