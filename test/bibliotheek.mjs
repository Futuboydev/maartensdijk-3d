// De bibliotheek in De Vierstee: klopt het werk (de goede kast, de goede letter, scannen), en kun je in het spel naar binnen en zelf
// een boek uitlenen en terugzetten? Met beeld erachter komen er plaatjes in werk/bieb_*.jpg.
//   node test/bibliotheek.mjs        MOB=1 node test/bibliotheek.mjs        node test/bibliotheek.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  bezoeker,
  Bibliotheek,
  DEUR,
  KASTEN,
  KIJK,
  letterbij,
  LETTERS,
  MEUBELS,
  MIDDEN,
  naarDorp,
  naarZaal,
  PLEK,
  TEMPO,
  vastIn,
} from '../src/bibliotheek.js';
import { DEUR as SPORT, naarHal, Sporthal } from '../src/sporthal.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const MOB = !!process.env.MOB,
  BEELD = process.argv.includes('beeld'),
  stil = (l, r) => ({ x: naarDorp(l, r)[0], z: naarDorp(l, r)[1], vx: 0, vz: 0 });
{
  // ---- rekenen ----
  const [l, r] = naarZaal(...naarDorp(6, -1.0));
  assert.ok(Math.hypot(l - 6, r + 1) < 1e-3);
  assert.ok(Math.abs(-Math.sin(KIJK) - DEUR.u[0]) < 1e-4 && Math.abs(-Math.cos(KIJK) - DEUR.u[1]) < 1e-4);
  for (const [naam, [a, b, c, d]] of Object.entries(MEUBELS)) assert.ok(vastIn((a + b) / 2, (c + d) / 2), naam);
  // je bent 27 centimeter breed naar elke kant: loop vanaf de deur overal heen waar je past
  const past = (l, r) =>
      Array.from({ length: 8 }, (_, k) => k * 0.7854).every(
        (h) => !vastIn(l + 0.27 * Math.cos(h), r + 0.27 * Math.sin(h)),
      ),
    gezien = new Set(),
    hier = [],
    rij = [[1, 0]];
  while (rij.length) {
    const [a, b] = rij.pop(),
      s = Math.round(a * 20) + ',' + Math.round(b * 20);
    if (gezien.has(s) || a < 0.4 || !past(a, b)) continue;
    gezien.add(s);
    hier.push([a, b]);
    rij.push([a + 0.05, b], [a - 0.05, b], [a, b + 0.05], [a, b - 0.05]);
  }
  for (const [naam, [a, b]] of Object.entries(PLEK))
    assert.ok(
      hier.some(([l, r]) => Math.hypot(l - a, r - b) < 0.08),
      `je komt niet bij ${naam}`,
    );
  // in vijftien keer zie je elke kast, om te lenen en om terug te brengen
  assert.equal(
    new Set(Array.from({ length: 15 }, (_, i) => bezoeker(i).kast + (bezoeker(i).soort === 'leen'))).size,
    10,
  );
  assert.equal(new Set(Array.from({ length: 8 }, (_, i) => bezoeker(i).letter)).size, LETTERS.length);
  // je vinger gaat heen en weer en slaat geen letter over
  const gang = Array.from({ length: 17 }, (_, i) => letterbij((i + 0.5) * TEMPO));
  assert.deepEqual(gang, [0, 1, 2, 3, 4, 5, 6, 7, 7, 6, 5, 4, 3, 2, 1, 0, 0]);
  // de deur is de rechter van de drie glazen deuren, naast die van de sporthal
  const [sl, sr] = naarHal(DEUR.x, DEUR.z);
  assert.ok(Math.abs(sl) < 0.05 && Math.abs(sr - 2.95) < 0.05, `${sl} ${sr}`);
  assert.ok(Math.abs(DEUR.u[0] - SPORT.u[0]) < 1e-3);

  // en de sporthal laat hem vrij, maar de andere twee zijn nog steeds van de sporthal
  for (const [r, open] of [
    [0, 0],
    [0.6, 0],
    [-2.95, 1],
    [-5.9, 1],
  ]) {
    const [x, z] = naarDorp(-0.4, r);
    assert.equal(new Sporthal().tik(0.05, { x, z, vx: DEUR.u[0], vz: DEUR.u[1] }).length, open, 'deur op ' + r);
  }

  const daar = (p) => stil(p[0], p[1]),
    K = new Bibliotheek(),
    doe = (p) => K.doe(...naarDorp(p[0], p[1])),
    tot = (klaar, p = [6, 0.5]) => {
      const uit = [];
      for (let i = 0; !klaar(); i++) {
        assert.ok(i < 3000, 'het loopt vast: ' + JSON.stringify(K.klant));
        uit.push(...K.tik(0.05, daar(p)));
      }
      return uit;
    };
  assert.deepEqual(K.tik(0.05, stil(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(-0.4, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);
  K.binnen = true;
  assert.equal(doe(PLEK.balie), null, 'er is nog niemand');
  assert.deepEqual(
    tot(() => K.klant?.fase === 'wacht'),
    ['bel', 'vraag'],
  );
  // de eerste zoekt een dierenboek bij de K
  assert.deepEqual([K.klant.soort, K.klant.kast, LETTERS[K.klant.letter]], ['leen', 'dieren', 'K']);
  assert.equal(doe(PLEK.balie), null, 'eerst een boek');
  assert.deepEqual(doe(PLEK.koken), ['kijk', false, 'koken']);
  assert.equal(K.klant.ster, 2);
  assert.deepEqual(doe(PLEK.dieren), ['kijk', true, 'dieren']);
  assert.deepEqual(doe(PLEK.dieren), ['pak', false, 0]);
  assert.equal(K.klant.ster, 1);
  assert.equal(tot(() => K.letter === K.klant.letter, PLEK.dieren).filter((w) => w === 'tik').length, 3);
  // loop je weg, dan begin je opnieuw
  K.tik(0.05, daar(PLEK.balie));
  assert.equal(K.letter, null);
  doe(PLEK.dieren);
  tot(() => K.letter === K.klant.letter, PLEK.dieren);
  assert.deepEqual(doe(PLEK.dieren), ['pak', true, 3]);
  assert.deepEqual(K.hand, { kast: 'dieren', letter: 3 });
  assert.deepEqual(doe(PLEK.balie), ['scan', true]);
  const af = doe(PLEK.balie);
  assert.deepEqual([af[0], af[1], af[3]], ['geef', true, 1]);
  assert.ok(K.keer === 1 && !K.hand && K.klant.fase === 'weg');

  // doe steeds wat het kaartje zegt
  const G = new Bibliotheek(),
    gedaan = {};
  G.binnen = true;
  for (let i = 0; G.keer < 15; i++) {
    assert.ok(i < 90000, 'het werk loopt vast: ' + JSON.stringify(G.taak));
    const [wat, plek] = G.taak;
    G.tik(0.05, plek ? daar(plek) : stil(6, 0.5));
    if (!plek || G.taak[0] !== wat) continue;
    if ((wat === 'pak' || wat === 'zet') && G.letter !== G.klant.letter) continue;
    const w = G.doe(...naarDorp(plek[0], plek[1]));
    assert.equal(w?.[0], wat, `${wat} kan niet`);
    assert.ok(w[1]);
    if (wat === 'geef' || wat === 'zet') assert.deepEqual(w.slice(2), [true, 3]);
    gedaan[wat] = (gedaan[wat] || 0) + 1;
  }
  assert.deepEqual(gedaan, { kijk: 15, pak: 10, scan: 15, geef: 10, neem: 5, zet: 5 });
  G.stop();
  assert.ok(!G.klant && !G.hand && G.zoekt == null);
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
    BEELD && (await p.screenshot({ path: path.join(WERK, `bieb_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.BIEB, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('bibliotheek'), __md.MI.begin('bibliotheek')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, BIEB, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await BIEB.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!BIEB.kapot,
      zin: BIEB.stap().zin,
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4, 3].map((d) => naarDorp(-d, d < 1.5 ? 0 : 0.6))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de bibliotheek in De Vierstee.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, BIEB } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!BIEB.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: BIEB.binnen, x: S.x, z: S.z };
  },
  [naarDorp(-1.4, 0), KIJK],
);
assert.ok(w.binnen, 'je komt er lopend niet in: ' + JSON.stringify(naarZaal(w.x, w.z)));
await foto('binnen');

/** ga staan, kijk ergens naar, en druk op de knop als die dit zegt */
const doe = async (plek, naar, tekst, naam, hoogte = -0.25) => {
  const [x, z] = naarDorp(plek[0], plek[1]),
    [a, c] = naarDorp(...naar),
    knop = await p.evaluate(
      ([x, z, kijk, hoogte]) => {
        const { S } = __md;
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte });
        __frame(3);
        const q = document.querySelector('#k_bieb');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c), hoogte],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_bieb');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    const { BIEB } = __md;
    for (let i = 0; i < tel * 20; i++) BIEB.tik(0.05);
    __frame(2);
  }, tel);
/** de volgende klant is nummer nr */
const klant = async (nr) => {
  await p.evaluate((nr) => {
    const { K } = __md.BIEB;
    K.geenKlant(0);
    K.leeg();
    K.keer = nr;
  }, nr);
  await vooruit(16);
  assert.equal(await p.evaluate(() => __md.BIEB.K.klant?.fase), 'wacht');
};
const geld = await p.evaluate(() => __md.PR.geld);
/** kijk bij een kast tot je vinger bij de goede letter is */
const letter = () =>
  p.evaluate(() => {
    const { K } = __md.BIEB;
    for (let i = 0; i < 2000 && !(K.letter === K.klant.letter && K.zoekt % 0.8 < 0.06); i++) __md.BIEB.tik(0.05);
    return K.letter === K.klant.letter;
  });
const KLANT = [1.62, 2.9],
  kast = (i) => [10.6, MIDDEN[i]];
await klant(0);
await foto('vraagt');
assert.equal(await p.evaluate(() => __md.BIEB.stap().zin), 'Ga naar de kast over dieren, achterin.');
await doe(PLEK.dieren, kast(0), /^Zoek bij de boeken over dieren$/, 'kast', -0.1);
assert.ok(await letter());
if (MOB) {
  const over = await p.evaluate(() => {
    __frame(2);
    const q = document.querySelector('#k_bieb'),
      r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_bieb'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
await doe(PLEK.dieren, kast(0), /^Pak het boek bij de K$/, 'letter', -0.25);
await p.evaluate(() => __frame(2));
await foto('hand');
await doe(PLEK.balie, KLANT, /^Scan het boek$/, 'balie', -0.25);
await vooruit(0.3);
if (BEELD) {
  // houd het boek even stil onder de scanner, anders is het al weg voor het plaatje er is
  await p.evaluate(() => {
    Object.defineProperty(__md.BIEB.beeld, 'sinds', { get: () => 0.6, set() {}, configurable: true });
    __frame(12);
  });
  await foto('scan');
  await p.evaluate(() => {
    delete __md.BIEB.beeld.sinds;
    __md.BIEB.beeld.sinds = 1;
  });
}
await vooruit(1.3);
await doe(PLEK.balie, KLANT, /^Geef het boek mee$/, null, -0.25);
w = await p.evaluate(
  (geld) => ({
    keer: __md.BIEB.K.keer,
    erbij: __md.PR.geld - geld,
    ster: __md.BIEB.K.klant.ster,
    driehoeken: __md.BIEB.beeld.driehoeken,
  }),
  geld,
);
assert.equal(w.keer, 1);
assert.equal(w.ster, 3);
assert.ok(w.erbij >= 38, `je krijgt €${w.erbij}`);
assert.ok(w.driehoeken < 400000, `te veel driehoeken binnen: ${w.driehoeken}`);
await vooruit(1.2);
await foto('weg');
// iemand brengt een boek terug
await klant(2);
await foto('brengt');
const nr = KASTEN.indexOf(bezoeker(2).kast),
  plek = PLEK[bezoeker(2).kast];
await doe(PLEK.balie, KLANT, /^Neem het boek aan$/, null, -0.15);
await doe(PLEK.balie, KLANT, /^Scan het boek$/, 'aan', -0.15);
await doe(plek, kast(nr), /^Zoek bij de boeken over /, null, -0.15);
assert.ok(await letter());
await doe(plek, kast(nr), /^Zet het boek bij de [A-Z]$/, 'zet', -0.2);
assert.equal(await p.evaluate(() => __md.BIEB.K.keer), 3);
if (BEELD) {
  await p.evaluate(() => (__md.BIEB.K.geenKlant(99), __md.BIEB.K.leeg()));
  for (const [naam, plek, kijk, nacht] of [
    ['voor', [5.4, 1.5], [0, 1.2]],
    ['zaal', [0.9, 0], [8, 0.6]],
    ['hoek', [3.6, -1.0], [1.6, -3.4]],
    ['tafel', [4.9, 1.2], [6.9, 3.0]],
    ['achter', [7.0, 0.5], [11, 0.5]],
    ['links', [6.4, -0.3], [6.6, -4.3]],
    ['zoek', [6.8, 4.3], [7.6, 6.4]],
    ['terug', [9.7, -2.4], [1, 2]],
    ['balie2', [4.6, 4.3], [2.4, 2.9]],
    ['nacht', [0.9, 0], [8, 0.6], true],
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
    const { S, BIEB } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (BIEB.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: BIEB.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_bieb').hidden,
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
