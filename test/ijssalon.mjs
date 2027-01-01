// De ijssalon aan de Dorpsweg: klopt het werk (scheppen, softijs draaien, versieren en geven voor het smelt), en kun je in het spel naar
// binnen en zelf een ijsje maken? Met beeld erachter komen er plaatjes in werk/ijs_*.jpg.
//   node test/ijssalon.mjs        MOB=1 node test/ijssalon.mjs        node test/ijssalon.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  DEUR,
  IJssalon,
  KIJK,
  MEUBELS,
  mis,
  naarDorp,
  naarZaal,
  PLEK,
  SMAKEN,
  SMELT,
  TOP,
  vastIn,
  wens,
} from '../src/ijssalon.js';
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
  assert.deepEqual([0.95, 1.15, 1.3].map(mis), [0, 0, 1]);
  const vraag = Array.from({ length: 12 }, (_, i) => wens(i));
  assert.deepEqual(new Set(vraag.flatMap((w) => w.bollen)), new Set(SMAKEN));
  assert.deepEqual(new Set(vraag.map((w) => w.top)), new Set(TOP));
  assert.equal(vraag.filter((w) => w.soft).length, 4);

  const K = new IJssalon(),
    daar = (p) => stil(p[0], p[1]),
    doe = (p) => K.doe(...naarDorp(p[0], p[1]));
  assert.deepEqual(K.tik(0.05, stil(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(-0.4, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);
  K.binnen = true;
  assert.equal(doe(PLEK.hoorn), null, 'er is nog niemand');
  const uit = [];
  for (let i = 0; K.klant?.fase !== 'wacht'; i++) {
    assert.ok(i < 2000, 'de klant komt niet');
    uit.push(...K.tik(0.05, stil(6, 0)));
  }
  assert.deepEqual(uit, ['bel', 'vraag']);
  assert.deepEqual(K.klant.wil, { houder: 'hoorn', soft: false, bollen: ['vanille', 'aardbei'], top: 'spikkels' });
  // te lang draaien: het softijs valt om
  assert.deepEqual(doe(PLEK.bak), ['pak', 'bak']);
  assert.equal(K.taak[0], 'weg');
  assert.equal(doe(PLEK.spikkels), null, 'er zit nog geen ijs in');
  assert.equal(doe(PLEK.soft)[0], 'draai');
  K.tik(1, daar(PLEK.soft));
  assert.deepEqual(doe(PLEK.soft), ['stop', false, false], 'nog te klein');
  assert.equal(doe(PLEK.munt), null, 'geen bolletjes bij softijs');
  assert.equal(doe(PLEK.soft)[0], 'draai');
  uit.length = 0;
  for (let i = 0; K.loopt; i++) {
    assert.ok(i < 400);
    uit.push(...K.tik(0.05, daar(PLEK.soft)));
  }
  assert.deepEqual(uit, ['hoog', 'val']);
  assert.equal(K.ijs, null);
  // alles fout en half gesmolten: een ster
  doe(PLEK.bak);
  for (const q of ['munt', 'chocola', 'vanille']) assert.deepEqual(doe(PLEK[q]), ['schep', q === 'vanille']);
  assert.equal(doe(PLEK.munt), null, 'het bakje is vol');
  assert.deepEqual(doe(PLEK.saus), ['top', false]);
  uit.length = 0;
  for (let i = 0; i < SMELT[1] * 10 + 20; i++) uit.push(...K.tik(0.1, daar(PLEK.geef)));
  assert.deepEqual(uit, ['druip']);
  assert.equal(K.smelt, 2);
  assert.deepEqual(doe(PLEK.geef), ['geef', 1, false, 1, false]);
  assert.ok(!K.ijs && K.keer === 1 && K.klant.mee.top === 'saus');

  // doe steeds wat het kaartje zegt
  const G = new IJssalon(),
    gedaan = {};
  G.binnen = true;
  let sta = null;
  for (let i = 0; G.keer < 24; i++) {
    assert.ok(i < 90000, 'het werk loopt vast: ' + JSON.stringify(G.taak));
    const [wat, plek] = G.taak;
    if (plek && sta !== plek) {
      sta = plek;
      if (!G.loopt) G.tik(1.5, daar(plek));
      continue;
    }
    G.tik(0.1, plek ? daar(plek) : stil(6, 0));
    if (!plek || (wat === 'stop' && G.ijs.soft < 1)) continue;
    const w = G.doe(...naarDorp(plek[0], plek[1]));
    assert.equal(w?.[0], wat, `${wat} kan niet`);
    if (wat === 'geef') assert.deepEqual(w.slice(1), [3, true, 3, true]);
    gedaan[wat] = (gedaan[wat] || 0) + 1;
  }
  assert.deepEqual(gedaan, { pak: 24, schep: 40, top: 24, geef: 24, draai: 8, stop: 8 });
  G.stop();
  assert.ok(!G.klant && !G.ijs && !G.loopt);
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
    BEELD && (await p.screenshot({ path: path.join(WERK, `ijs_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.YS, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('ijssalon'), __md.MI.begin('ijssalon')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, YS, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await YS.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!YS.kapot,
      zin: YS.stap().zin,
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4, 3].map((d) => naarDorp(-d, d < 1.5 ? 0 : 0.6))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de ijssalon aan de Dorpsweg.');
await foto('buiten'); // links staat een heg, rechts loop je erlangs
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, YS } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!YS.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: YS.binnen, x: S.x, z: S.z };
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
        const q = document.querySelector('#k_ijs');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c), hoogte],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_ijs');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    const { YS } = __md;
    for (let i = 0; i < tel * 20; i++) YS.tik(0.05);
    __frame(2);
  }, tel);
/** de volgende klant is nummer nr */
const klant = async (nr) => {
  await p.evaluate((nr) => {
    const { K } = __md.YS;
    K.geenKlant(0);
    K.leeg();
    K.keer = nr;
  }, nr);
  await vooruit(14);
  assert.equal(await p.evaluate(() => __md.YS.K.klant?.fase), 'wacht');
};
const geld = await p.evaluate(() => __md.PR.geld),
  bakr = (s) => [4.5, PLEK[s][1]];
// een hoorntje met vanille en aardbei, en spikkels
await klant(0);
await foto('vraagt');
assert.equal(await p.evaluate(() => __md.YS.stap().zin), 'Pak een hoorntje, achterin.');
await doe(PLEK.hoorn, [7.25, -2.1], /^Pak een hoorntje$/, 'rek', -0.45);
await doe(PLEK.vanille, bakr('vanille'), /^Schep vanille: 1 van 2$/, 'hoorntje', -0.6);
await vooruit(0.2);
await foto('schept');
await vooruit(0.25);
await foto('schept2');
await vooruit(0.7);
await doe(PLEK.aardbei, bakr('aardbei'), /^Schep aardbei: 2 van 2$/, 'een', -0.6);
await vooruit(1);
await foto('twee');
await doe(PLEK.spikkels, [7.16, 0.15], /^Doe erop: spikkels$/, 'spikkels', -0.5);
await vooruit(0.3);
await foto('klaar');
if (MOB) {
  await p.evaluate(([x, z]) => (__md.S.zet(x, z, 0), __frame(3)), naarDorp(...PLEK.geef));
  const over = await p.evaluate(() => {
    const q = document.querySelector('#k_ijs'),
      r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_ijs'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
await doe(PLEK.geef, [3.45, 1.0], /^Geef het ijsje en reken af$/, 'geef', -0.15);
w = await p.evaluate(
  (geld) => ({ keer: __md.YS.K.keer, erbij: __md.PR.geld - geld, ster: __md.YS.K.klant.ster }),
  geld,
);
assert.equal(w.keer, 1);
assert.equal(w.ster, 3);
assert.ok(w.erbij >= 38, `de klant geeft €${w.erbij}`);
await vooruit(1);
await foto('weg');
// softijs in een hoorntje met slagroom
await klant(2);
await doe(PLEK.hoorn, [7.25, -2.1], /^Pak een hoorntje$/);
await doe(PLEK.soft, [7.05, -0.65], /^Draai softijs$/, 'machine', -0.5);
await vooruit(2.5);
await doe(PLEK.soft, [7.05, -0.65], /^Stop: nog te klein$/, 'draait', -0.5);
await doe(PLEK.soft, [7.05, -0.65], /^Draai softijs$/, null, -0.5);
await p.evaluate(() => {
  const { YS } = __md;
  for (let i = 0; i < 400 && YS.K.ijs.soft < 0.95; i++) YS.tik(0.02);
});
await doe(PLEK.soft, [7.05, -0.65], /^Stop: hoog genoeg!$/, 'hoog', -0.5);
await doe(PLEK.slagroom, [7.18, 1.25], /^Doe erop: slagroom$/, 'softijs', -0.5);
await vooruit(0.3);
await foto('toef');
await doe(PLEK.geef, [3.45, 1.0], /^Geef het ijsje en reken af$/);
if (BEELD) {
  // een bakje met drie smaken, met alles wat erop kan, en gesmolten
  await klant(1);
  for (const [naam, ijs] of [
    ['bak', { houder: 'bak', bollen: ['munt', 'bosbes', 'chocola'], soft: 0, top: 'slagroom', oud: 0 }],
    ['saus', { houder: 'bak', bollen: ['aardbei', 'citroen', 'vanille'], soft: 0, top: 'saus', oud: 0 }],
    ['smelt', { houder: 'hoorn', bollen: ['aardbei', 'munt'], soft: 0, top: 'saus', oud: 44 }],
    ['softsaus', { houder: 'bak', bollen: [], soft: 1.3, top: 'saus', oud: 0 }],
    ['softspik', { houder: 'hoorn', bollen: [], soft: 1, top: 'spikkels', oud: 0 }],
  ]) {
    await p.evaluate(
      ([ijs, [x, z], kijk]) => {
        __md.YS.K.ijs = ijs;
        __md.S.zet(x, z, 0);
        Object.assign(__md.S, { kijk, hoogte: -0.5 });
        __frame(4);
      },
      [ijs, naarDorp(5.3, 1.25), KIJK + Math.PI],
    );
    await foto(naam);
  }
  await p.evaluate(() => __md.YS.K.leeg());
  for (const [naam, plek, kijk, nacht] of [
    ['voor', [3.4, 1.9], [4.5, -1.0]],
    ['zaal', [0.9, 0.3], [5, 0.2]],
    ['zit', [3.2, 0.3], [1.5, -2.2]],
    ['reus', [2.9, -0.4], [1.0, 2.0]],
    ['bakken', [5.5, -0.8], [4.4, -0.8]],
    ['achter', [5.2, 1.9], [7.3, -0.6]],
    ['neon', [3.2, -1.2], [2.75, 2.5]],
    ['nacht', [0.9, 0.3], [5, 0.2], true],
  ]) {
    const [x, z] = naarDorp(...plek),
      [a, c] = naarDorp(...kijk);
    await p.evaluate(
      ([x, z, kijk, nacht, hoogte]) => {
        const { S } = __md;
        if (nacht) document.querySelector('#tijdstip input[value="nacht"]').click();
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte });
        __frame(6);
      },
      [x, z, Math.atan2(x - a, z - c), nacht, naam === 'bakken' ? -0.6 : naam === 'neon' ? 0 : -0.15],
    );
    await foto(naam);
  }
}

// en weer naar buiten
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, YS } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (YS.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: YS.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_ijs').hidden,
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
