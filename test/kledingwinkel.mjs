// De kledingwinkel aan het Maertensplein: klopt het werk (pakken, passen, de zoom naaien, vouwen en afrekenen), en kun je in het spel
// naar binnen en een klant helpen? Met beeld erachter komen er plaatjes in werk/kleding_*.jpg.
//   node test/kledingwinkel.mjs      MOB=1 node test/kledingwinkel.mjs      node test/kledingwinkel.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  DEUR,
  KIJK,
  Kledingwinkel,
  MEUBELS,
  mis,
  naarDorp,
  naarZaal,
  PLEK,
  REKKEN,
  vastIn,
  wens,
} from '../src/kledingwinkel.js';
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
  assert.deepEqual([0.95, 1.05, 1.2, 1.5].map(mis), [0, 0, 1, 2]);
  const vraag = Array.from({ length: 12 }, (_, i) => wens(i));
  assert.equal(new Set(vraag.map((w) => w.soort + w.kleur)).size, 12, 'alles wordt een keer gevraagd');
  assert.ok(vraag.every((w) => REKKEN[w.soort][w.kleur]));

  const K = new Kledingwinkel(),
    daar = (p) => stil(p[0], p[1]),
    doe = (p) => K.doe(...naarDorp(p[0], p[1])),
    tot = (fase, max = 60) => {
      const uit = [];
      for (let i = 0; K.klant?.fase !== fase; i++) {
        assert.ok(i < max * 20, `hij komt niet bij ${fase}`);
        uit.push(...K.tik(0.05, stil(4.6, 0)));
      }
      return uit;
    };
  assert.deepEqual(K.tik(0.05, stil(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(-0.4, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);
  K.binnen = true;
  assert.equal(doe(PLEK.trui0), null, 'er is nog niemand');
  assert.deepEqual(tot('wacht'), ['bel', 'vraag']);
  // alles fout: een verkeerd stuk, en ver voorbij de speld
  assert.deepEqual(K.klant.wil, { soort: 'trui', kleur: 0, lang: true });
  assert.equal(doe(PLEK.klant), null, 'je hebt nog niets');
  assert.deepEqual(doe(PLEK.broek2), ['pak', ['broek', 2]]);
  assert.deepEqual(doe(PLEK.klant), ['geef', false]);
  assert.deepEqual(doe(PLEK.trui0), ['pak', ['trui', 0]]);
  assert.deepEqual(doe(PLEK.klant), ['geef', true]);
  assert.equal(doe(PLEK.trui1), null, 'hij is al aan het passen');
  assert.deepEqual(tot('spiegel'), ['lang']);
  assert.ok(K.klant.aan);
  assert.equal(doe(PLEK.spiegel)[0], 'speld');
  assert.deepEqual(tot('balie'), ['balie']);
  assert.ok(!K.klant.aan);
  assert.equal(doe(PLEK.machine), null, 'het ligt nog op de toonbank');
  assert.equal(doe(PLEK.bank)[0], 'neem');
  assert.equal(doe(PLEK.bank), null, 'eerst de zoom');
  assert.equal(doe(PLEK.machine)[0], 'naai');
  K.tik(1, daar(PLEK.machine));
  assert.deepEqual(doe(PLEK.machine), ['stop', false], 'nog niet bij de speld');
  assert.equal(doe(PLEK.machine)[0], 'naai');
  const uit = [];
  for (let i = 0; K.naait; i++) {
    assert.ok(i < 400);
    uit.push(...K.tik(0.05, daar(PLEK.machine)));
  }
  assert.deepEqual(uit, ['speld']);
  assert.equal(K.klant.ster, 1);
  assert.deepEqual(
    ['vouw', 'vouw', 'tas'].map(() => doe(PLEK.bank)[0]),
    ['vouw', 'vouw', 'tas'],
  );
  assert.deepEqual(doe(PLEK.kassa), ['reken', 1, true, 1, true]);
  assert.ok(!K.stuk && K.keer === 1);

  // doe steeds wat het kaartje zegt
  const G = new Kledingwinkel(),
    gedaan = {};
  G.binnen = true;
  let sta = null;
  for (let i = 0; G.keer < 24; i++) {
    assert.ok(i < 90000, 'het werk loopt vast: ' + JSON.stringify(G.taak));
    const [wat, plek] = G.taak;
    if (plek && sta !== plek) {
      sta = plek;
      G.tik(1.5, daar(plek));
      continue;
    }
    G.tik(0.1, plek ? daar(plek) : stil(4.6, 0));
    if (!plek || (wat === 'stop' && G.stuk.naad < 1)) continue;
    const w = G.doe(...naarDorp(plek[0], plek[1]));
    assert.equal(w?.[0], wat, `${wat} kan niet`);
    if (wat === 'reken') assert.deepEqual(w.slice(1, 4), [3, true, 3]);
    gedaan[wat] = (gedaan[wat] || 0) + 1;
  }
  assert.ok(gedaan.speld > 5 && gedaan.speld === gedaan.stop && gedaan.mooi + gedaan.speld === 24);
  G.stop();
  assert.ok(!G.klant && !G.stuk && !G.naait);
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
    BEELD && (await p.screenshot({ path: path.join(WERK, `kleding_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.KZ, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('kledingwinkel'), __md.MI.begin('kledingwinkel')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, KZ, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await KZ.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!KZ.kapot,
      zin: KZ.stap().zin,
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4].map((d) => naarDorp(-d, 0))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de kledingwinkel aan het Maertensplein.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, KZ } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!KZ.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: KZ.binnen, x: S.x, z: S.z };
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
        const q = document.querySelector('#k_kleding');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c), hoogte],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_kleding');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    const { KZ } = __md;
    for (let i = 0; i < tel * 20; i++) KZ.tik(0.05);
    __frame(2);
  }, tel);
/** de volgende klant is nummer nr */
const klant = async (nr) => {
  await p.evaluate((nr) => {
    const { K } = __md.KZ;
    K.geenKlant(0);
    K.leeg();
    K.keer = nr;
  }, nr);
  await vooruit(14);
  assert.equal(await p.evaluate(() => __md.KZ.K.klant?.fase), 'wacht');
};
const geld = await p.evaluate(() => __md.PR.geld);
// een blauwe broek die te lang is
const nr = Array.from({ length: 12 }, (_, i) => i).find((i) => wens(i).soort === 'broek' && wens(i).lang),
  { kleur } = wens(nr),
  rek = PLEK['broek' + kleur];
await klant(nr);
await foto('vraagt');
assert.match(await p.evaluate(() => __md.KZ.stap().zin), /^Pak van het rek: /);
await doe(PLEK.trui3, [PLEK.trui3[0], -4.5], /^Pak: gele trui$/, 'truien', -0.15);
await vooruit(0.6);
await doe(rek, [rek[0], 4.5], new RegExp(`^Pak: ${REKKEN.broek[kleur]}`.slice(0, 9)), 'broeken', -0.15);
await vooruit(0.6);
await doe([3.3, -0.3], [2.3, 0], /^Geef: .* broek$/, 'geef', -0.15);
await vooruit(13);
await doe([4.45, -2.5], [5.2, -3.9], /^Speld de zoom af$/, 'spiegel', -0.25);
await vooruit(13);
await doe(PLEK.bank, [5.2, 1.35], /^Neem het mee naar de naaimachine$/, 'balie', -0.45);
await vooruit(0.5);
await foto('hand');
await doe(PLEK.machine, [7.05, 3.5], /^Naai de zoom$/, 'machine', -0.75);
await vooruit(2.6);
await doe(PLEK.machine, [7.05, 3.5], /^Stop: nog \d+ cm$/, 'naait', -0.85);
await doe(PLEK.machine, [7.05, 3.5], /^Naai de zoom$/, null, -0.85);
// tot net voor de speld; de beelden hierna tellen ook mee
await p.evaluate(() => {
  const { KZ } = __md;
  for (let i = 0; i < 400 && KZ.K.stuk.naad < 0.95; i++) KZ.tik(0.02);
});
await doe(PLEK.machine, [7.05, 3.5], /^Stop: bij de speld$/, 'speld', -0.85);
if (MOB) {
  await p.evaluate(([x, z]) => (__md.S.zet(x, z, 0), __frame(3)), naarDorp(...PLEK.bank));
  const over = await p.evaluate(() => {
    const q = document.querySelector('#k_kleding'),
      r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_kleding'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
await doe(PLEK.bank, [5.3, 1.35], /^Vouw het op$/, null, -0.6);
await vooruit(0.6);
await doe(PLEK.bank, [5.3, 1.35], /^Vouw het op$/, 'half', -0.6);
await vooruit(0.6);
await doe(PLEK.bank, [5.3, 1.35], /^Doe het in een tas$/, 'gevouwen', -0.6);
await vooruit(0.9);
await doe(PLEK.kassa, [4.9, 2.0], /^Reken af$/, 'tas', -0.35);
w = await p.evaluate((geld) => ({ keer: __md.KZ.K.keer, erbij: __md.PR.geld - geld }), geld);
assert.equal(w.keer, nr + 1);
assert.ok(await p.evaluate(() => __md.KZ.K.klant.ster === 3), 'de zoom is niet goed');
assert.ok(w.erbij >= 42, `de klant geeft €${w.erbij}`);
await vooruit(1.2);
await foto('weg');
// een shirt dat meteen past
const sh = Array.from({ length: 12 }, (_, i) => i).find((i) => wens(i).soort === 'shirt' && wens(i).kleur === 3);
await klant(sh);
await doe(PLEK.shirt3, [PLEK.shirt3[0], 1.95], /^Pak: geel shirt$/, 'shirts', -0.15);
await doe([3.3, -0.3], [2.3, 0], /^Geef: geel shirt$/);
await vooruit(15);
await doe([4.7, -2.2], [5.3, -3.9], /^Zeg dat het mooi staat$/, 'past', -0.15);
if (BEELD)
  for (const [naam, plek, kijk, nacht] of [
    ['voor', [5.0, 0.1], [0.5, -1.5]],
    ['links', [1.3, 0.6], [4.5, -3.4]],
    ['rechts', [1.3, -0.6], [4.5, 3.0]],
    ['toonbank', [4.2, -0.3], [6.4, 2.4]],
    ['hokken', [3.9, -0.9], [6.4, -3.4]],
    ['zelf', [5.1, -2.9], [5.25, -4.75]],
    ['naaihoek', [6.1, 1.0], [7.3, 3.2]],
    ['nacht', [1.0, 0], [6, 0.3], true],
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
    const { S, KZ } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (KZ.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: KZ.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_kleding').hidden,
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
