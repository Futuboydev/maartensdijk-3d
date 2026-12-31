// De kapper aan de Dorpsweg: klopt het werk (verven, wassen, knippen, föhnen, vegen en afrekenen), en kun je in het spel naar binnen en een
// klant helpen? Met beeld erachter komen er plaatjes in werk/kapper_*.jpg.
//   node test/kapper.mjs        MOB=1 node test/kapper.mjs        node test/kapper.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  DEUR,
  Kapper,
  KIJK,
  knipster,
  LANG,
  MEUBELS,
  naarDorp,
  naarZaal,
  PLEK,
  STOEL,
  TREK,
  vastIn,
  verfster,
  WAS,
  wens,
} from '../src/kapper.js';
import { haarvorm, LOKKEN, punt, RIJEN } from '../src/kapperhaar.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const MOB = !!process.env.MOB,
  BEELD = process.argv.includes('beeld'),
  stil = (l, r) => ({ x: naarDorp(l, r)[0], z: naarDorp(l, r)[1], vx: 0, vz: 0 });
{
  // ---- rekenen ----
  const [l, r] = naarZaal(...naarDorp(6, -1.5));
  assert.ok(Math.hypot(l - 6, r + 1.5) < 1e-9);
  assert.ok(Math.abs(-Math.sin(KIJK) - DEUR.u[0]) < 1e-6 && Math.abs(-Math.cos(KIJK) - DEUR.u[1]) < 1e-6);
  for (const [naam, [a, b, c, d]] of Object.entries(MEUBELS)) assert.ok(vastIn((a + b) / 2, (c + d) / 2), naam);
  // vanaf de deur kun je overal komen waar je iets moet doen
  const vak = 0.1,
    gezien = new Set(),
    hier = [],
    rij = [[1, 0]];
  while (rij.length) {
    const [a, b] = rij.pop(),
      s = `${Math.round(a / vak)},${Math.round(b / vak)}`;
    if (gezien.has(s) || a < 0.3 || vastIn(a, b)) continue;
    gezien.add(s);
    hier.push([a, b]);
    rij.push([a + vak, b], [a - vak, b], [a, b + vak], [a, b - vak]);
  }
  for (const [a, b] of [PLEK.was, PLEK.kassa, ...PLEK.verf, ...PLEK.haar])
    assert.ok(
      hier.some(([l, r]) => Math.hypot(l - a, r - b) < 0.12),
      `je komt niet bij ${a}, ${b}`,
    );
  assert.deepEqual([0.6, 1.2, 2.5].map(verfster), [1, 3, 2]);
  assert.deepEqual([knipster([2, 2, 2], 2), knipster([1, 2, 2], 2), knipster([1, 1, 2], 2)], [3, 2, 1]);
  for (let i = 0; i < 300; i++) {
    const w = wens(i);
    assert.ok(w.haar.every((q) => q >= w.doel + 2 && q <= LANG) && w.kleur < 4, `klant ${i}`);
  }
  // het haar: hoe langer, hoe lager de punten, links en rechts los van elkaar, en het gezicht blijft vrij
  const P = new Float32Array(LOKKEN * RIJEN * 3),
    N = new Float32Array(LOKKEN * RIJEN * 3),
    laagste = (kan) => {
      let y = 9;
      for (let i = 0; i < P.length; i += 3) if (kan(P[i], P[i + 2])) y = Math.min(y, P[i + 1]);
      return y;
    };
  haarvorm(P, N, [6, 4, 1]);
  assert.ok([...P, ...N].every(Number.isFinite));
  for (const [kan, lang] of [
    [(x, z) => x < -0.07 && Math.abs(z) < 0.03, 6],
    [(x, z) => z > 0.09 && Math.abs(x) < 0.02, 4],
    [(x, z) => x > 0.07 && Math.abs(z) < 0.03, 1],
  ])
    assert.ok(Math.abs(laagste(kan) - punt(lang)) < 0.02, `lengte ${lang}`);
  assert.ok(laagste((x, z) => z < -0.06 && Math.abs(x) < 0.05) > 0.775, 'het haar hangt voor de ogen');

  const K = new Kapper(),
    doe = (p) => K.doe(...naarDorp(p[0], p[1])),
    tot = (kan) => {
      const uit = [];
      for (let i = 0; !kan(); i++) {
        assert.ok(i < 4000, 'het duurt te lang: ' + JSON.stringify(K.klant));
        uit.push(...K.tik(0.05, stil(3, 0)));
      }
      return uit;
    },
    wacht = () => tot(() => K.klant?.fase === 'wacht');
  assert.deepEqual(K.tik(0.05, stil(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(-0.4, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);
  K.binnen = true;
  assert.equal(doe(PLEK.was), null, 'er is nog niemand');
  // een klant die ook verf wil, met zoveel tellen wachten
  const verf = (tellen) => {
    K.keer = 1;
    K.geenKlant(0);
    assert.deepEqual(wacht(), ['bel', 'vraag']);
    assert.ok(Math.hypot(K.klant.l - WAS[0], K.klant.r - WAS[1]) < 0.01 && K.klant.zit === 1);
    assert.equal(doe(PLEK.was), null, 'eerst de verf pakken');
    assert.deepEqual(doe(PLEK.verf[1]), ['pak', 1]);
    assert.deepEqual(doe(PLEK.was), ['verf', 1]);
    assert.equal(doe(PLEK.was), null, 'de verf zit er net in');
    let t = 0;
    const w = tot(() => (t += 0.05) > tellen);
    assert.equal(w.includes('klaar'), tellen > TREK);
    assert.equal(w.includes('telang'), tellen > 1.7 * TREK);
    return doe(PLEK.was)[1];
  };
  assert.deepEqual([8, 16, 30].map(verf), [1, 3, 2]);
  assert.deepEqual(wacht(), ['zit']);
  assert.ok(Math.hypot(K.klant.l - STOEL[0], K.klant.r - STOEL[1]) < 0.01 && Math.abs(K.klant.h + Math.PI / 2) < 0.02);
  // te kort is te kort
  assert.equal(doe(PLEK.haar[1])[0], 'mantel');
  for (let i = 0; i < 3; i++) doe(PLEK.haar[0]);
  assert.equal(K.klant.haar[0], K.klant.doel - 1);
  assert.equal(
    knipster(
      K.klant.haar.map((q) => Math.min(q, K.klant.doel)),
      K.klant.doel,
    ),
    2,
  );

  // doe steeds wat het kaartje zegt; dan wordt elke klant precies zoals hij wil, vlug en met een schone vloer
  const G = new Kapper(),
    gedaan = {};
  G.binnen = true;
  for (let i = 0; G.keer < 20; i++) {
    assert.ok(i < 60000, 'het werk loopt vast: ' + JSON.stringify(G.taak));
    const [wat, plek, soort] = G.taak;
    if (!plek || wat === 'trekt') {
      G.tik(0.05, stil(3, 0));
      continue;
    }
    for (let j = 0; j < 16; j++) G.tik(0.05, stil(3, 0));
    const w = G.doe(...naarDorp(plek[0], plek[1]));
    assert.equal(w?.[0], wat, `${wat} kan niet`);
    if (wat === 'knip') assert.equal(w[1], soort);
    if (wat === 'reken') assert.deepEqual([w[2], w[3], w[5]], [true, 3, true]);
    gedaan[wat] = (gedaan[wat] || 0) + 1;
  }
  assert.ok(
    gedaan.reken === 20 && gedaan.verf === 10 && gedaan.veeg >= 19 && gedaan.knip > 100,
    JSON.stringify(gedaan),
  );
  G.stop();
  assert.ok(!G.klant && G.hand === null && !G.vuil);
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
    BEELD && (await p.screenshot({ path: path.join(WERK, `kapper_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
luister(p);
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => m.type() === 'error' && fouten.push(m.text()));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.HK, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('kapper'), __md.MI.begin('kapper')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, HK, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await HK.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!HK.kapot,
      zin: HK.stap().zin,
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4].map((d) => naarDorp(-d, 0))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de kapper aan de Dorpsweg.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, HK } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!HK.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: HK.binnen, x: S.x, z: S.z };
  },
  [naarDorp(-1.4, 0), KIJK],
);
assert.ok(w.binnen, 'je komt er lopend niet in: ' + JSON.stringify(naarZaal(w.x, w.z)));
await foto('binnen');

/** ga staan, kijk ergens naar, en druk op de knop als die dit zegt */
const doe = async (plek, naar, tekst, naam, hoogte = -0.3) => {
  const [x, z] = naarDorp(plek[0], plek[1]),
    [a, c] = naarDorp(...naar),
    knop = await p.evaluate(
      ([x, z, kijk, hoogte]) => {
        const { S } = __md;
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte });
        __frame(3);
        const q = document.querySelector('#k_knip');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c), hoogte],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_knip');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    const { HK } = __md;
    for (let i = 0; i < tel * 20; i++) HK.tik(0.05);
    __frame(2);
  }, tel);
// de tweede klant wil ook blauw haar
await p.evaluate(() => Object.assign(__md.HK.K, { straks: 0, keer: 1 }));
await vooruit(11);
const { K: stand, geld } = await p.evaluate(() => ({ K: __md.HK.K.klant, geld: __md.PR.geld }));
assert.equal(stand?.fase, 'wacht');
await doe(PLEK.verf[1], [6.8, PLEK.verf[1][1]], /^Pak de verf: blauw$/, 'kast', -0.15);
await doe(PLEK.was, [5.0, 1.75], /^Smeer de verf erin$/, 'verf', -0.4);
await vooruit(TREK + 0.5);
await doe(PLEK.was, [5.0, 1.75], /^Spoel de verf uit$/, 'spoel', -0.4);
await vooruit(1.2);
await foto('schuim');
await vooruit(9);
assert.equal(await p.evaluate(() => __md.HK.K.klant.klus), 'mantel');
await doe(PLEK.haar[1], STOEL, /^Doe de kapmantel om$/, 'stoel', -0.15);
if (MOB) {
  await vooruit(0.1);
  const over = await p.evaluate(() => {
    const q = document.querySelector('#k_knip'),
      r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_knip'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
for (const [i, zin] of [
  [0, /^Knip links$/],
  [1, /^Knip achter$/],
  [2, /^Knip rechts$/],
])
  for (let q = stand.haar[i]; q > stand.doel; q--)
    await doe(PLEK.haar[i], STOEL, zin, q === stand.haar[i] ? 'knip' + i : '', -0.38);
await doe(PLEK.haar[1], STOEL, /^Föhn het haar$/, 'nat', -0.38);
await vooruit(2);
await foto('fohn');
await vooruit(2.6);
await doe(PLEK.haar[1], STOEL, /^Laat het zien$/, 'klaar', -0.12);
await vooruit(9);
await doe(PLEK.kassa, [1.2, 1.6], /^Reken af$/, 'kassa', -0.15);
w = await p.evaluate((geld) => ({ keer: __md.HK.K.keer, erbij: __md.PR.geld - geld }), geld);
assert.equal(w.keer, 2);
assert.ok(w.erbij >= 50, `de klant geeft €${w.erbij}`);
await vooruit(0.5);
await foto('weg');
await doe(PLEK.haar[1], [4.7, -1.1], /^Veeg het haar op$/, 'vloer', -0.7);
await vooruit(0.6);
await foto('veeg');
if (BEELD) {
  await p.evaluate(() => Object.assign(__md.HK.K, { straks: 0, keer: 4, klant: null }));
  await vooruit(20);
  for (const [naam, plek, kijk, nacht] of [
    ['voor', [6.0, 1.6], [1.5, -1.2]],
    ['midden', [1.2, 0.4], [5.5, -0.9]],
    ['spiegel', [3.0, -0.4], [3.6, -2.6]],
    ['nacht', [1.2, 0.4], [5.5, 0.4], true],
  ]) {
    const [x, z] = naarDorp(...plek),
      [a, c] = naarDorp(...kijk);
    await p.evaluate(
      ([x, z, kijk, nacht]) => {
        const { S } = __md;
        if (nacht) document.querySelector('#tijdstip input[value="nacht"]').click();
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte: -0.12 });
        __frame(6);
      },
      [x, z, Math.atan2(x - a, z - c), nacht],
    );
    await foto(naam);
  }
}

// en weer naar buiten
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, HK } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (HK.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: HK.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_knip').hidden,
    };
  },
  [naarDorp(1.6, 0), KIJK + Math.PI],
);
assert.ok(!w.binnen && !w.zaal && !w.knop, 'je komt er niet uit');
assert.ok(naarZaal(w.x, w.z)[0] < -0.5);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
