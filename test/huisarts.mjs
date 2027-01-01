// De huisarts: klopt het werk (roepen, het goede instrument, op tijd drukken, het briefje), zit de voordeur tussen de ramen, en kun je
// in het spel naar binnen en een patiënt helpen? Met beeld erachter komen er plaatjes in werk/arts_*.jpg.
//   node test/huisarts.mjs        MOB=1 node test/huisarts.mjs        node test/huisarts.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  BANK,
  BREEDTE,
  DEUR,
  Huisarts,
  KIJK,
  KLACHTEN,
  MEUBELS,
  MIDDEN,
  naarDorp,
  naarZaal,
  NODIG,
  patient,
  PLEK,
  SLAG,
  SPULLEN,
  vastIn,
  wijzer,
} from '../src/huisarts.js';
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
  // elke klacht komt langs, en elk instrument is een keer nodig
  const vijf = Array.from({ length: 5 }, (_, i) => patient(i));
  assert.deepEqual(
    vijf.map((p) => p.klacht),
    KLACHTEN,
  );
  assert.deepEqual(KLACHTEN.map((k) => NODIG[k]).sort(), [...SPULLEN].sort());
  // het groene stuk past altijd op de balk, en je hebt er tijd genoeg voor
  for (const { groen } of vijf) assert.ok(groen - BREEDTE / 2 > 0 && groen + BREEDTE / 2 < 1);
  assert.ok(SLAG * BREEDTE > 0.7);
  assert.deepEqual([0, SLAG / 2, SLAG, SLAG * 1.5, SLAG * 2].map(wijzer), [0, 0.5, 1, 0.5, 0]);

  const daar = (p) => stil(p[0], p[1]),
    K = new Huisarts(),
    doe = (p) => K.doe(...naarDorp(p[0], p[1])),
    tot = (klaar, p = [4.6, 0.6]) => {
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
  assert.equal(doe(PLEK.bureau), null, 'er is nog niemand');
  assert.deepEqual(
    tot(() => K.wacht),
    ['bel', 'vraag'],
  );
  assert.ok(Math.abs(K.klant.h - Math.PI / 2) < 0.11, 'hij zit met zijn rug tegen de muur');
  // de eerste heeft oorpijn
  assert.equal(K.klant.klacht, 'oor');
  assert.equal(doe(PLEK.oorlamp), null, 'eerst roepen');
  assert.deepEqual(doe(PLEK.bureau), ['roep', true]);
  assert.equal(doe(PLEK.oorlamp), null, 'hij loopt nog');
  assert.deepEqual(
    tot(() => K.wacht),
    ['klacht'],
  );
  assert.ok(Math.hypot(K.klant.l - BANK[0], K.klant.r - BANK[1]) < 0.05 && Math.abs(K.klant.h - Math.PI / 2) < 0.11);
  assert.deepEqual(doe(PLEK.pleister), ['pak', false, 'pleister']);
  assert.equal(K.klant.ster, 2);
  assert.deepEqual(doe(PLEK.oorlamp), ['pak', true]);
  assert.equal(K.hand, 'oorlamp');
  K.tik(0.05, daar(PLEK.patient));
  assert.deepEqual(doe(PLEK.patient), ['meet', false]);
  assert.equal(K.klant.ster, 1);
  tot(() => Math.abs(K.stand - K.klant.groen) < 0.03, PLEK.patient);
  // loop je weg, dan begint de wijzer opnieuw
  K.tik(0.05, daar(PLEK.bureau));
  assert.equal(K.stand, null);
  tot(() => K.stand != null && Math.abs(K.stand - K.klant.groen) < 0.03, PLEK.patient);
  assert.deepEqual(doe(PLEK.patient), ['meet', true]);
  assert.deepEqual(doe(PLEK.bureau), ['print', true]);
  const af = doe(PLEK.patient);
  assert.deepEqual([af[0], af[1], af[3]], ['geef', true, 1]);
  assert.ok(K.keer === 1 && !K.hand && K.klant.fase === 'weg');

  // doe steeds wat het kaartje zegt
  const G = new Huisarts(),
    gedaan = {};
  G.binnen = true;
  for (let i = 0; G.keer < 10; i++) {
    assert.ok(i < 90000, 'het werk loopt vast: ' + JSON.stringify(G.taak));
    const [wat, plek] = G.taak;
    G.tik(0.05, plek ? daar(plek) : stil(4.6, 0.6));
    if (!plek || G.taak[0] !== wat) continue;
    if (wat === 'meet' && Math.abs(G.stand - G.klant.groen) > 0.05) continue;
    const w = G.doe(...naarDorp(plek[0], plek[1]));
    assert.ok(w?.[1], `${wat} kan niet`);
    if (wat === 'geef') assert.deepEqual(w.slice(2), [true, 3]);
    gedaan[w[0]] = (gedaan[w[0]] || 0) + 1;
  }
  assert.deepEqual(gedaan, { roep: 10, pak: 10, meet: 10, print: 10, geef: 10 });
  G.stop();
  assert.ok(!G.klant && !G.hand && G.stand == null);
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
    BEELD && (await p.screenshot({ path: path.join(WERK, `arts_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.ARTS, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur
await p.evaluate(() => (__md.MI.volg('huisarts'), __md.MI.begin('huisarts')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, ARTS, M } = __md;
    await M.eerst(x, z);
    __frame(4);
    const afstand = Math.hypot(S.x - x, S.z - z);
    await ARTS.haal();
    __frame(2);
    const vrij = (q) => !M.hinder(...q) && !M.vast(...q, 0);
    return {
      afstand,
      kapot: !!ARTS.kapot,
      zin: ARTS.stap().zin,
      dicht: buiten.filter((q) => !vrij(q)),
      deur: M.leven.some((q) => q.deur && q.beeld.visible),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4, 3].map((d) => naarDorp(-d, 0))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.ok(w.deur, 'er zit geen voordeur in de gevel');
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de huisarts aan het Maertensplein.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, ARTS } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!ARTS.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: ARTS.binnen, x: S.x, z: S.z };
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
        const q = document.querySelector('#k_arts');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c), hoogte],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_arts');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    for (let i = 0; i < tel * 20; i++) __md.ARTS.tik(0.05);
    __frame(2);
  }, tel);
/** de volgende klant is nummer nr */
const klant = async (nr) => {
  await p.evaluate((nr) => {
    const { K } = __md.ARTS;
    K.geenKlant(0);
    K.leeg();
    K.keer = nr;
  }, nr);
  await vooruit(12);
  assert.equal(await p.evaluate(() => __md.ARTS.K.klant?.fase), 'wacht');
};
/** wacht bij de patiënt tot de wijzer midden in het groen staat */
const groen = async () => {
  const [x, z] = naarDorp(...PLEK.patient);
  return p.evaluate(
    ([x, z]) => {
      const { ARTS, S } = __md,
        { K } = ARTS;
      S.zet(x, z, 0);
      for (let i = 0; i < 2000 && !(K.stand != null && Math.abs(K.stand - K.klant.groen) < 0.03); i++) ARTS.tik(0.03);
      return Math.abs(K.stand - K.klant.groen) < 0.03;
    },
    [x, z],
  );
};
const geld = await p.evaluate(() => __md.PR.geld),
  ZIT = [5.6, -3.1],
  BUREAU = [4.0, 2.9],
  ding = (s) => [7.9, MIDDEN[SPULLEN.indexOf(s)]];
await klant(0);
await foto('wacht');
assert.equal(await p.evaluate(() => __md.ARTS.stap().zin), 'Roep de patiënt achter het bureau.');
await doe(PLEK.bureau, BUREAU, /^Roep de patiënt$/, 'roep', -0.35);
if (BEELD) {
  await vooruit(3);
  await foto('loopt');
}
await vooruit(9);
assert.equal(await p.evaluate(() => __md.ARTS.stap().zin), 'Pak van de kast achterin: Oorlampje');
await doe(PLEK.oorlamp, ding('oorlamp'), /^Pak: Oorlampje$/, 'kast', -0.3);
if (MOB) {
  const over = await p.evaluate(() => {
    __frame(2);
    const q = document.querySelector('#k_arts');
    q.hidden = false;
    const r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_arts'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
assert.ok(await groen());
await doe(PLEK.patient, ZIT, /^Kijk in het oor$/, 'meet', -0.05);
await p.evaluate(() => __frame(2));
await foto('klaar');
await doe(PLEK.bureau, BUREAU, /^Print het briefje$/, 'print', -0.35);
await doe(PLEK.patient, ZIT, /^Geef het briefje mee$/, 'geef', -0.1);
w = await p.evaluate(
  (geld) => ({
    keer: __md.ARTS.K.keer,
    erbij: __md.PR.geld - geld,
    ster: __md.ARTS.K.klant.ster,
    driehoeken: __md.ARTS.beeld.driehoeken,
  }),
  geld,
);
assert.equal(w.keer, 1);
assert.equal(w.ster, 3);
assert.ok(w.erbij >= 48, `je krijgt €${w.erbij}`);
assert.ok(w.driehoeken < 400000, `te veel driehoeken binnen: ${w.driehoeken}`);
console.log('driehoeken binnen', w.driehoeken);
await vooruit(3);
await foto('weg');
if (BEELD) {
  for (const nr of [1, 2, 3, 4]) {
    const s = NODIG[patient(nr).klacht];
    await klant(nr);
    await doe(PLEK.bureau, BUREAU, /^Roep/, null);
    await vooruit(12);
    await doe(PLEK[s], ding(s), /^Pak: /, 'pak' + nr, -0.35);
    await vooruit(0.3);
    const [x, z] = naarDorp(...PLEK.patient),
      [a, c] = naarDorp(...ZIT);
    await p.evaluate(
      ([x, z, kijk]) => {
        __md.S.zet(x, z, 0);
        Object.assign(__md.S, { kijk, hoogte: -0.08 });
        __frame(8);
      },
      [x, z, Math.atan2(x - a, z - c)],
    );
    await foto('bij' + nr);
  }
  await p.evaluate(() => (__md.ARTS.K.geenKlant(99), __md.ARTS.K.leeg()));
  for (const [naam, plek, kijk, nacht] of [
    ['zaal', [0.9, 0], [7, 0.3]],
    ['wachthoek', [3.2, 0.4], [1.6, -4]],
    ['achter', [5.4, 0.3], [8.2, 0.4]],
    ['rechts', [4.9, 0.6], [6.9, 4.2]],
    ['terug', [6.9, -0.4], [0, 0.5]],
    ['speel', [2.9, 0.4], [1.2, 3.4]],
    ['bank', [6.9, -1.6], [5.0, -3.6]],
    ['nacht', [0.9, 0], [7, 0.3], true],
  ]) {
    const [x, z] = naarDorp(...plek),
      [a, c] = naarDorp(...kijk);
    await p.evaluate(
      ([x, z, kijk, nacht]) => {
        const { S } = __md;
        if (nacht) document.querySelector('#tijdstip input[value="nacht"]').click();
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte: -0.15 });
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
    const { S, ARTS } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (ARTS.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: ARTS.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_arts').hidden,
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
