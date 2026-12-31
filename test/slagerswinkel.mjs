// De slagerswinkel aan het Maertensplein: klopt het werk (snijden, draaien, wegen, inpakken en afrekenen), en kun je in het spel naar binnen
// en een klant helpen? Met beeld erachter komen er plaatjes in werk/slager_*.jpg.
//   node test/slagerswinkel.mjs        MOB=1 node test/slagerswinkel.mjs        node test/slagerswinkel.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  DEUR,
  KIJK,
  mesgram,
  MEUBELS,
  mis,
  naarDorp,
  naarZaal,
  PLEK,
  Slagerswinkel,
  vastIn,
  wens,
} from '../src/slagerswinkel.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const MOB = !!process.env.MOB,
  BEELD = process.argv.includes('beeld'),
  stil = (l, r) => ({ x: naarDorp(l, r)[0], z: naarDorp(l, r)[1], vx: 0, vz: 0 });
{
  // ---- rekenen ----
  const [l, r] = naarZaal(...naarDorp(6, -1.5));
  assert.ok(Math.hypot(l - 6, r + 1.5) < 1e-3);
  assert.ok(Math.abs(-Math.sin(KIJK) - DEUR.u[0]) < 1e-4 && Math.abs(-Math.cos(KIJK) - DEUR.u[1]) < 1e-4);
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
  // je bent 27 centimeter breed naar elke kant, en moet er dan nog kunnen staan
  const past = (l, r) =>
    Array.from({ length: 8 }, (_, k) => k * 0.7854).every(
      (h) => !vastIn(l + 0.27 * Math.cos(h), r + 0.27 * Math.sin(h)),
    );
  for (const [naam, [a, b]] of Object.entries(PLEK))
    assert.ok(past(a, b) && hier.some(([l, r]) => Math.hypot(l - a, r - b) < 0.12), `je komt niet bij ${naam}`);
  assert.deepEqual([mis(200, 200), mis(180, 200), mis(260, 200), mis(400, 200)], [0, 0, 1, 2]);
  assert.equal(new Set(Array.from({ length: 12 }, (_, i) => wens(i)[0][0])).size, 4);

  const K = new Slagerswinkel(),
    daar = (p) => stil(p[0], p[1]),
    doe = (p) => K.doe(...naarDorp(p[0], p[1]));
  assert.deepEqual(K.tik(0.05, stil(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(-0.4, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);
  K.binnen = true;
  assert.equal(doe(PLEK.ham), null, 'er is nog niemand');
  const uit = [];
  for (let i = 0; K.klant?.fase !== 'wacht'; i++) {
    assert.ok(i < 2000, 'de klant komt niet');
    uit.push(...K.tik(0.05, stil(4.8, 0.6)));
  }
  assert.deepEqual(uit, ['bel', 'vraag']);
  // 90 gram ham: een plak is te weinig, dan kun je er nog wat bij snijden; te veel kost sterren
  assert.deepEqual(K.wil, ['ham', 90]);
  assert.equal(doe(PLEK.gehakt), null, 'dat vroeg niemand');
  assert.deepEqual(doe(PLEK.ham), ['ham', 30]);
  K.tik(0.05, daar(PLEK.schaal));
  assert.ok(K.bak.mee, 'je neemt het schaaltje mee');
  assert.deepEqual(doe(PLEK.schaal), ['weeg', 30]);
  assert.equal(K.taak[0], 'ham');
  for (let i = 0; i < 5; i++) doe(PLEK.ham);
  assert.equal(K.bak.gram, 180);
  assert.deepEqual(doe(PLEK.schaal), ['weeg', 180]);
  assert.deepEqual(doe(PLEK.schaal), ['pak', 2]);
  assert.deepEqual(doe(PLEK.kassa).slice(1), [1, true, 1, 1, false]);

  // doe steeds wat het kaartje zegt
  const G = new Slagerswinkel(),
    gedaan = {};
  G.binnen = true;
  let sta = null,
    precies = 0;
  for (let i = 0; G.keer < 36; i++) {
    assert.ok(i < 90000, 'het werk loopt vast: ' + JSON.stringify(G.taak));
    const [wat, plek, , gram] = G.taak;
    if (plek && sta !== plek) {
      sta = plek;
      G.tik(1.5, daar(plek));
      continue;
    }
    G.tik(0.05, plek ? daar(plek) : stil(4.8, 0.6));
    if (!plek || (wat === 'stop' && G.bak.gram < gram) || (wat === 'biefstuk' && Math.abs(mesgram(G.klok) - gram) > 10))
      continue;
    const w = G.doe(...naarDorp(plek[0], plek[1]));
    assert.equal(w?.[0], wat, `${wat} kan niet`);
    if (wat === 'reken') {
      precies += w[5];
      assert.equal(w[2], true, 'dat was vlug');
    }
    gedaan[wat] = (gedaan[wat] || 0) + 1;
  }
  assert.equal(precies, 36);
  for (const q of ['ham', 'draai', 'stop', 'biefstuk', 'worst', 'weeg', 'pak', 'poets']) assert.ok(gedaan[q] > 5, q);
  G.stop();
  assert.ok(!G.klant && !G.bak && !G.vuil && !G.draait);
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
    BEELD && (await p.screenshot({ path: path.join(WERK, `slager_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.SW, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('slagerswinkel'), __md.MI.begin('slagerswinkel')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, SW, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await SW.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!SW.kapot,
      zin: SW.stap().zin,
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4].map((d) => naarDorp(-d, 0))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de slagerswinkel aan het Maertensplein.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, SW } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!SW.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: SW.binnen, x: S.x, z: S.z };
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
        const q = document.querySelector('#k_slager');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c), hoogte],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_slager');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    const { SW } = __md;
    for (let i = 0; i < tel * 20; i++) SW.tik(0.05);
    __frame(2);
  }, tel);
/** de volgende klant is nummer nr */
const klant = async (nr) => {
  await p.evaluate((nr) => {
    const { K } = __md.SW;
    K.geenKlant(0);
    K.pakjes = [];
    K.keer = nr;
  }, nr);
  await vooruit(8);
  assert.equal(await p.evaluate(() => __md.SW.K.klant?.fase), 'wacht');
};
const geld = await p.evaluate(() => __md.PR.geld),
  weeg = async (naam) => {
    await doe(PLEK.schaal, [3.42, -1.2], /^Leg het op de weegschaal$/, naam && naam + '_mee', -0.45);
    await vooruit(0.3);
    await doe(PLEK.schaal, [3.42, -1.2], /^Pak het in$/, naam && naam + '_weeg', -0.45);
  };
// ham snijden, en gehakt draaien voor dezelfde klant
await klant(4);
assert.match(await p.evaluate(() => __md.SW.stap().zin), /^Snijd 120 gram ham/);
for (let i = 0; i < 4; i++) {
  await doe(PLEK.ham, [6.1, -0.75], /^Snijd een plak$/, i === 2 && 'ham', -0.6);
  await vooruit(i === 1 ? 0.2 : 0.6);
}
await foto('plakken');
await weeg('ham');
await doe(PLEK.gehakt, [6.05, -3.75], /^Draai gehakt$/, 'molen', -0.7);
await vooruit(4);
await foto('draait');
await vooruit(3.1);
await doe(PLEK.gehakt, [6.05, -3.75], /^Stop: \d+ gram$/, 'stop', -0.7);
if (MOB) {
  const over = await p.evaluate(() => {
    const q = document.querySelector('#k_slager'),
      r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_slager'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
await weeg();
await doe(PLEK.kassa, [2.4, -0.8], /^Reken af$/, 'kassa', -0.2);
w = await p.evaluate((geld) => ({ keer: __md.SW.K.keer, erbij: __md.PR.geld - geld }), geld);
assert.equal(w.keer, 5);
assert.ok(w.erbij >= 50, `de klant geeft €${w.erbij}`);
await vooruit(0.6);
await foto('weg');
// een biefstuk, en daarna het blok schoonmaken
await klant(2);
await vooruit(await p.evaluate(() => 5 - (__md.SW.K.klok % 5) + 1.77));
await doe(PLEK.biefstuk, [6.08, -2.2], /^Snijd: \d+ gram$/, 'mes', -0.6);
await vooruit(0.6);
await foto('biefstuk');
await weeg('biefstuk');
await doe(PLEK.kassa, [2.4, -0.8], /^Reken af$/);
await doe(PLEK.biefstuk, [6.08, -2.2], /^Maak het hakblok schoon$/, 'poets', -0.6);
assert.ok(await p.evaluate(() => !__md.SW.K.vuil));
await klant(3);
await doe(PLEK.worst, [5.0, 1.4], /^Pak een rookworst$/, 'rek', -0.25);
await vooruit(0.6);
await foto('worst');
if (BEELD)
  for (const [naam, plek, kijk, nacht] of [
    ['voor', [5.4, 0.6], [1.0, -2.6]],
    ['links', [2.2, 0.9], [3.4, -3.6]],
    ['vitrine', [2.1, -2.6], [3.5, -3.1]],
    ['achter', [4.4, 0.6], [6.4, -3.0]],
    ['poster', [2.0, -2.2], [1.7, -4.6]],
    ['nacht', [0.95, 0], [5, -1.6], true],
  ]) {
    const [x, z] = naarDorp(...plek),
      [a, c] = naarDorp(...kijk);
    await p.evaluate(
      ([x, z, kijk, nacht]) => {
        const { S } = __md;
        if (nacht) document.querySelector('#tijdstip input[value="nacht"]').click();
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte: -0.1 });
        __frame(6);
      },
      [x, z, Math.atan2(x - a, z - c), nacht],
    );
    await foto(naam);
  }

// en weer naar buiten
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, SW } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (SW.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: SW.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_slager').hidden,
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
