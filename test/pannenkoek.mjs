// Het pannenkoekenhuis: klopt het werk (beslag, bakken, gooien en vangen, stroop, brengen en afrekenen), en kun je in het spel naar binnen
// en een pannenkoek bakken? Met beeld erachter komen er plaatjes in werk/pan_*.jpg.
//   node test/pannenkoek.mjs        MOB=1 node test/pannenkoek.mjs        node test/pannenkoek.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import { ETEN } from '../src/eetzaal.js';
import {
  BELEG,
  DEUR,
  GOED,
  KIJK,
  MEUBELS,
  mis,
  naarDorp,
  naarZaal,
  Pannenkoekenhuis,
  PLEK,
  TAFELS,
  TOP,
  VANG,
  vastIn,
  wens,
  ZWART,
} from '../src/pannenkoek.js';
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
  assert.deepEqual([5, GOED[0], 12, GOED[1] + 1, ZWART + 1].map(mis), [1, 0, 0, 1, 2]);
  const vraag = Array.from({ length: 7 }, (_, i) => wens(i));
  assert.deepEqual(new Set(vraag.flatMap((w) => w.beleg)), new Set(BELEG));
  assert.deepEqual(new Set(vraag.map((w) => w.top)), new Set(TOP));

  const K = new Pannenkoekenhuis(),
    daar = (p) => stil(p[0], p[1]),
    doe = (p) => K.doe(...naarDorp(p[0], p[1])),
    wacht = (tel, p) => {
      const uit = [];
      for (let i = 0; i < tel * 20; i++) uit.push(...K.tik(0.05, daar(p)));
      return uit;
    };
  assert.deepEqual(K.tik(0.05, stil(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(-0.4, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);
  K.binnen = true;
  assert.equal(doe(PLEK.kom), null, 'er is nog niemand');
  const uit = [];
  for (let i = 0; K.klant?.fase !== 'wacht'; i++) {
    assert.ok(i < 2000, 'de gast komt niet');
    uit.push(...K.tik(0.05, stil(5.8, 0)));
  }
  assert.deepEqual(uit, ['bel', 'vraag']);
  // alles fout: verkeerd erin, verbrand, niet gevangen en verkeerd erop. Dan blijft er een ster over
  assert.equal(doe(PLEK.pan), null, 'eerst beslag');
  for (const q of ['klop', 'klop']) assert.equal(doe(PLEK.kom)[0], q);
  assert.equal(doe(PLEK.pan)[0], 'giet');
  assert.equal(doe(PLEK.pan), null, 'het beslag is nog nat');
  assert.deepEqual(doe(PLEK.rozijn), ['beleg', false, 'rozijn']);
  assert.deepEqual(wacht(ZWART + 1, PLEK.pan), ['gaar', 'donker']);
  assert.deepEqual(doe(PLEK.pan), ['gooi', 2]);
  assert.deepEqual(wacht(2, PLEK.pan), ['plof']);
  assert.ok(K.koek.scheef && K.koek.kant === 1);
  assert.equal(doe(PLEK.appel), null, 'na het omgooien kan er niets meer in');
  wacht(3, PLEK.pan);
  assert.deepEqual(doe(PLEK.pan), ['haal', 3]);
  assert.equal(doe(PLEK.tafel0), null, 'eerst iets erop');
  assert.deepEqual(doe(PLEK.suiker), ['top', false, 'suiker']);
  assert.deepEqual(doe(PLEK.tafel0), ['breng', 1]);
  assert.equal(doe(PLEK.tafel0), null, 'hij eet nog');
  assert.deepEqual(wacht(ETEN + 1, PLEK.tafel0), ['op']);
  assert.deepEqual(
    [doe(PLEK.tafel0)].map((q) => [q[0], q[1], q[3], q[4]]),
    [['reken', 1, 1, true]],
  );
  assert.ok(K.vuil.has(0));
  assert.deepEqual(doe(PLEK.tafel0), ['ruim', 0]);
  // te vroeg grijpen telt niet als vangen
  K.koek = { plek: 'pan', klop: 2, gaar: [9, 0], kant: 0, lucht: 0, beleg: [], scheef: false, top: null };
  Object.assign(K, { klant: { ...K.nieuw(0), fase: 'wacht', l: 1, r: 0, h: 0, t: 0 } });
  doe(PLEK.pan);
  wacht(0.3, PLEK.pan);
  assert.deepEqual(doe(PLEK.pan), ['vang', false]);

  // doe steeds wat het kaartje zegt
  const G = new Pannenkoekenhuis(),
    gedaan = {},
    tafels = new Set();
  G.binnen = true;
  let sta = null;
  for (let i = 0; G.keer < 21; i++) {
    assert.ok(i < 90000, 'het werk loopt vast: ' + JSON.stringify(G.taak));
    const [wat, plek] = G.taak;
    if (plek && sta !== plek) {
      sta = plek;
      G.tik(1.2, daar(plek));
      continue;
    }
    G.tik(0.1, plek ? daar(plek) : stil(5.8, 0));
    if (!plek || wat === 'bakt' || (G.koek?.lucht && G.koek.lucht < VANG + 0.1)) continue;
    if (wat === 'reken') tafels.add(G.klant.tafel);
    const w = G.doe(...naarDorp(plek[0], plek[1]));
    if (G.taak[0] === 'vang' && wat === 'gooi') {
      gedaan.gooi = (gedaan.gooi || 0) + 1;
      continue;
    }
    assert.equal(w?.[0], wat, `${wat} kan niet`);
    if (wat === 'reken') assert.deepEqual(w.slice(1), [3, true, 3, true]);
    gedaan[wat] = (gedaan[wat] || 0) + 1;
  }
  assert.equal(tafels.size, TAFELS.length);
  assert.ok(gedaan.gooi === 21 && gedaan.vang === 21 && gedaan.klop === 42);
  G.stop();
  assert.ok(!G.klant && !G.koek && !G.vuil.size);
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
    BEELD && (await p.screenshot({ path: path.join(WERK, `pan_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.PQ, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('pannenkoek'), __md.MI.begin('pannenkoek')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, PQ, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await PQ.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!PQ.kapot,
      zin: PQ.stap().zin,
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4].map((d) => naarDorp(-d, 0))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar het pannenkoekenhuis bij de Dorpsweg.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, PQ } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!PQ.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: PQ.binnen, x: S.x, z: S.z };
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
        const q = document.querySelector('#k_pan');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c), hoogte],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_pan');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    const { PQ } = __md;
    for (let i = 0; i < tel * 20; i++) PQ.tik(0.05);
    __frame(2);
  }, tel);
/** de volgende klant is nummer nr */
const klant = async (nr) => {
  await p.evaluate((nr) => {
    const { K } = __md.PQ;
    K.geenKlant(0);
    K.koek = null;
    K.keer = nr;
  }, nr);
  await vooruit(14);
  assert.equal(await p.evaluate(() => __md.PQ.K.klant?.fase), 'wacht');
};
const geld = await p.evaluate(() => __md.PR.geld),
  bank = (r) => [7.4, r];
// een pannenkoek met spek en stroop
await klant(0);
await foto('gast');
assert.equal(await p.evaluate(() => __md.PQ.stap().zin), 'Klop het beslag in de blauwe kom.');
await doe(PLEK.kom, bank(-1.15), /^Klop het beslag$/, 'kom', -0.6);
await vooruit(0.4);
await foto('klopt');
await vooruit(0.7);
await doe(PLEK.kom, bank(-1.15), /^Klop het beslag$/, null, -0.6);
await vooruit(0.9);
await doe(PLEK.pan, bank(-0.3), /^Giet beslag in de pan$/, 'pan', -0.6);
await vooruit(0.45);
await foto('giet');
await vooruit(1);
await doe(PLEK.spek, bank(0.92), /^Doe erin: spek$/, 'bakken', -0.6);
await vooruit(3);
await doe(PLEK.appel, bank(0.5), /^Doe erin: appel$/, null, -0.6);
await vooruit(3.5);
await foto('bakt');
await doe(PLEK.pan, bank(-0.3), /^Gooi om: goudbruin$/, 'gaar', -0.6);
/** tot hij zo lang in de lucht is */
const tot = (tel) =>
  p.evaluate((tel) => {
    const { PQ } = __md,
      { koek } = PQ.K;
    __md.S.hoogte = -0.2;
    for (let i = 0; i < 99 && koek.lucht && koek.lucht < tel; i++) PQ.tik(0.02);
    __frame(1);
  }, tel);
await tot(0.25);
await foto('lucht');
await tot(0.6);
await foto('lucht2');
await tot(0.85);
await doe(PLEK.pan, bank(-0.3), /^Vang hem!$/, 'vang', -0.4);
assert.ok(await p.evaluate(() => !__md.PQ.K.koek.scheef && __md.PQ.K.koek.kant === 1));
await vooruit(8);
await doe(PLEK.pan, bank(-0.3), /^Op een bord: goudbruin$/, 'omgedraaid', -0.6);
if (MOB) {
  await p.evaluate(([x, z]) => (__md.S.zet(x, z, 0), __frame(3)), naarDorp(...PLEK.stroop));
  const over = await p.evaluate(() => {
    const q = document.querySelector('#k_pan'),
      r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_pan'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
await vooruit(0.9);
await foto('bord');
await doe(PLEK.stroop, [5.1, -1.3], /^Doe erop: stroop$/, 'toonbank', -0.6);
await vooruit(1.2);
await foto('stroop');
const nr = await p.evaluate(() => __md.PQ.K.klant.tafel),
  T = TAFELS[nr],
  tafel = PLEK['tafel' + nr];
await doe(tafel, [T[0] - 0.2, T[1]], /^Zet de pannenkoek neer$/, 'breng', -0.45);
await vooruit(4);
await foto('eet');
await vooruit(ETEN);
await doe(tafel, [T[0] - 0.4, T[1]], /^Reken af$/, 'klaar', -0.3);
w = await p.evaluate(
  (geld) => ({ keer: __md.PQ.K.keer, erbij: __md.PR.geld - geld, ster: __md.PQ.K.klant.ster }),
  geld,
);
assert.equal(w.keer, 1);
assert.equal(w.ster, 2, 'de appel was niet gevraagd');
assert.ok(w.erbij >= 44, `de gast geeft €${w.erbij}`);
await vooruit(1.6);
await foto('weg');
await doe(tafel, T, /^Ruim het bord op$/, 'vuil', -0.6);
if (BEELD) {
  // nog drie pannenkoeken om te zien, zonder het werk
  for (const [naam, beleg, top] of [
    ['appel', ['appel', 'rozijn'], 'suiker'],
    ['kaas', ['kaas', 'spek'], 'stroop'],
    ['zwart', [], null, 25],
  ]) {
    const [x, z] = naarDorp(5.8, -0.5),
      [a, c] = naarDorp(5.1, -0.5);
    await p.evaluate(
      ([x, z, kijk, beleg, top, zwart]) => {
        const { S, PQ } = __md;
        PQ.K.koek = { plek: 'bord', klop: 2, gaar: [9, zwart ? 25 : 9], kant: 1, lucht: 0, beleg, scheef: false, top };
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte: -0.75 });
        for (let i = 0; i < 40; i++) PQ.tik(0.05);
        __frame(3);
      },
      [x, z, Math.atan2(x - a, z - c), beleg, top, naam === 'zwart'],
    );
    await foto(naam);
  }
  await p.evaluate(() => (__md.PQ.K.koek = null));
  for (const [naam, plek, kijk, nacht] of [
    ['voor', [5.8, 0.6], [1.5, -0.6]],
    ['zaal', [1.0, 0], [4.4, -1.4]],
    ['haard', [3.3, 0.3], [3.8, 2.5]],
    ['keuken', [5.75, 1.0], [7.5, -1.0]],
    ['kaart', [6.0, 1.2], [7.8, 1.6]],
    ['nacht', [0.95, 0], [6, 0.6], true],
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
}

// en weer naar buiten
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, PQ } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (PQ.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: PQ.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_pan').hidden,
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
