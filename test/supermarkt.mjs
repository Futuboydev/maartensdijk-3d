// De supermarkt aan het Maertensplein: klopt het rekenwerk (schappen, lijstje, wagentje, kassa, klanten), en kun je in het spel naar
// binnen en boodschappen doen? Met beeld erachter komen er plaatjes in werk/supermarkt_*.jpg.
//   node test/supermarkt.mjs          MOB=1 node test/supermarkt.mjs          node test/supermarkt.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  DEUR,
  KIJK,
  lijst,
  MEUBELS,
  naarDorp,
  naarZaal,
  PLEK,
  PLEKKEN,
  STUKS,
  Supermarkt,
  TE_KOOP,
  vastIn,
  VLUG,
  WAAR,
} from '../src/supermarkt.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const MOB = !!process.env.MOB,
  BEELD = process.argv.includes('beeld'),
  op = (l, r, vl = 0, vr = 0) => {
    const [x, z] = naarDorp(l, r),
      [a, b] = naarDorp(l + vl, r + vr);
    return { x, z, vx: a - x, vz: b - z, kijk: KIJK };
  };
{
  // ---- rekenen ----
  const [l, r] = naarZaal(...naarDorp(6, -1.5));
  assert.ok(Math.hypot(l - 6, r + 1.5) < 1e-9);
  for (const [naam, [a, b, c, d]] of Object.entries(MEUBELS)) assert.ok(vastIn((a + b) / 2, (c + d) / 2), naam);
  // vanaf de deur kun je bij alles wat op een lijstje kan staan, en bij de kassa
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
  for (const [naam, P] of [...Object.entries(PLEKKEN), ...Object.entries(PLEK).map(([n, q]) => [n, [q]])])
    for (const [a, b] of P)
      assert.ok(
        hier.some(([l, r]) => Math.hypot(l - a, r - b) < 0.12),
        `je komt niet bij ${naam}: ${a}, ${b}`,
      );
  assert.deepEqual(
    TE_KOOP.toSorted(),
    Object.keys(WAAR)
      .filter((id) => id[0] !== '?')
      .toSorted(),
  );
  const ooit = new Set();
  for (let i = 0; i < 400; i++) {
    const L = lijst(i);
    assert.equal(new Set(L).size, STUKS);
    L.forEach((id) => ooit.add(id));
  }
  assert.equal(ooit.size, TE_KOOP.length, 'alles komt een keer op een lijstje');

  const K = new Supermarkt(3),
    doe = ([a, b]) => K.doe(...naarDorp(a, b)),
    // de klanten staan voor deze proef even ergens anders
    leeg = () => K.klanten.splice(0),
    volk = leeg();
  assert.deepEqual(K.tik(0.05, op(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, op(-0.4, 0, 1)), ['in']);
  K.binnen = true;
  assert.equal(doe(PLEK.band), null, 'zonder wagentje kun je niets');
  assert.deepEqual(doe(PLEK.wagen), ['wagen', undefined]);
  assert.equal(doe(PLEK.band), null, 'eerst alles zoeken');
  let hierl = [...PLEK.wagen];
  for (let i = 0; i < STUKS; i++) {
    const [wat, p, id, [n]] = K.taak(...hierl);
    assert.equal(wat, 'pak');
    assert.equal(n, i);
    assert.deepEqual(doe(p), ['pak', id]);
    assert.ok(!K.nog.includes(id));
    hierl = p;
  }
  assert.equal(K.taak(...hierl)[0], 'band');
  assert.equal(doe(PLEK.betaal), null, 'eerst op de band');
  assert.equal(doe(PLEK.band)[0], 'band');
  assert.equal(doe(PLEK.betaal), null, 'eerst alles langs de scanner');
  const w = [];
  for (let i = 0; i < 200; i++) w.push(...K.tik(0.05, op(...PLEK.betaal)));
  assert.equal(w.filter((q) => q === 'piep').length, STUKS);
  assert.equal(w.at(-1), 'klaar');
  assert.deepEqual(doe(PLEK.betaal), ['betaal', STUKS, true]);
  assert.equal(K.wagen, null);
  // langzaam is ook goed, en weglopen zonder betalen niet
  doe(PLEK.wagen);
  K.wagen.t = VLUG + 1;
  K.wagen.in.push(...K.wagen.lijst);
  assert.deepEqual(K.tik(0.05, op(0.4, 0, -1)), ['poort', 'uit']);
  doe(PLEK.band);
  K.kassa.n = STUKS;
  assert.deepEqual(doe(PLEK.betaal), ['betaal', STUKS, false]);
  // het wagentje rijdt nergens doorheen, waar je ook loopt en kijkt
  doe(PLEK.wagen);
  let mis = 0,
    keer = 0;
  for (const [a, b] of hier.filter((_, i) => i % 23 === 0))
    for (let k = 0; k < 8; k++) {
      const s = { ...op(a, b, 1), kijk: (k * Math.PI) / 4 };
      for (let i = 0; i < 12; i++) K.tik(0.1, s);
      if (!K.wagen) K.doe(...naarDorp(...PLEK.wagen));
      keer++;
      if (vastIn(K.wagen.l, K.wagen.r)) mis++;
    }
  assert.ok(mis < keer * 0.02, `het wagentje staat ${mis} van de ${keer} keer in een schap`);
  // de klanten lopen tien minuten rond zonder vast te lopen
  K.stop();
  K.binnen = true;
  K.klanten.push(...volk);
  const af = volk.map(() => 0);
  for (let i = 0; i < 12000; i++) {
    const was = volk.map((k) => [k.l, k.r]);
    K.tik(0.05, op(1.2, 0));
    volk.forEach((k, j) => {
      af[j] += Math.hypot(k.l - was[j][0], k.r - was[j][1]);
      assert.ok(!vastIn(k.l, k.r), `klant ${j} loopt door een schap`);
    });
  }
  assert.ok(Math.min(...af) > 150, 'een klant staat stil: ' + af);
  // je loopt niet door een klant heen
  assert.ok(K.vast(...naarDorp(volk[0].l, volk[0].r)));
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
    BEELD &&
    (await p.screenshot({ path: path.join(WERK, `supermarkt_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.SU, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('boodschappen'), __md.MI.begin('boodschappen')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, SU, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await SU.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!SU.kapot,
      zin: SU.stap().zin,
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
      driehoeken: SU.beeld?.driehoeken,
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4, 2.8].map((d) => naarDorp(-d, 0))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de supermarkt aan het Maertensplein.');
assert.ok(w.driehoeken < 400000, `te veel driehoeken binnen: ${w.driehoeken}`);
await foto('buiten');
const loop = (plek, kijk, tot) =>
  p.evaluate(
    ([[x, z], kijk, tot]) => {
      const { S, SU } = __md;
      S.zet(x, z, 0);
      Object.assign(S, { kijk, hoogte: 0 });
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
      let n = 0;
      while (SU.binnen !== tot && ++n < 150) __frame(1);
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
      __frame(3);
      return {
        binnen: SU.binnen,
        x: S.x,
        z: S.z,
        zaal: !!__md.M.zaal,
        knop: !document.querySelector('#k_super').hidden,
      };
    },
    [naarDorp(...plek), kijk, tot],
  );
w = await loop([-1.4, 0], KIJK, true);
assert.ok(w.binnen, 'je komt er lopend niet in: ' + JSON.stringify(naarZaal(w.x, w.z)));
await foto('binnen');
await p.evaluate(() => __md.SU.K.klanten.forEach((k) => ((k.l = 11.6), (k.r = 18), (k.pad = []), (k.wacht = 1e9))));

/** ga staan, kijk ergens naar, en druk op de knop als die dit zegt */
const doe = async (plek, naar, tekst, naam) => {
  const [x, z] = naarDorp(plek[0], plek[1]),
    [a, c] = naarDorp(...naar),
    knop = await p.evaluate(
      ([x, z, kijk]) => {
        const { S } = __md;
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte: -0.3 });
        __frame(3);
        const q = document.querySelector('#k_super');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c)],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_super');
};
await doe(PLEK.wagen, [2, 3], /^Pak een wagentje$/, 'wagentjes');
if (MOB) {
  const over = await p.evaluate(() => {
    const kaart = document.querySelector('#volg')?.getBoundingClientRect(),
      r = document.querySelector('#k_super').getBoundingClientRect();
    return { breed: r.right <= innerWidth && r.x >= 0, kaart: kaart ? kaart.right <= innerWidth : true };
  });
  assert.ok(over.breed && over.kaart, JSON.stringify(over));
}
const L = await p.evaluate(() => __md.SU.K.wagen.lijst);
for (const [i, id] of L.entries()) {
  const [l, r] = PLEKKEN[id][0];
  await doe([l, r], [l, r + (r > 0 ? -1 : 1)], /^Pak \S+/, i === 2 && 'pakken');
}
w = await p.evaluate(() => ({ in: __md.SU.K.wagen.in, zin: __md.SU.stap().zin }));
assert.deepEqual(w.in, L);
assert.equal(w.zin, 'Je hebt alles. Ga naar kassa 1.');
await doe(PLEK.band, [2.6, 7.6], /^Leg alles op de band$/, 'vol');
await p.evaluate(() => {
  for (let i = 0; i < 50; i++) __md.SU.tik(0.05);
  __frame(2);
});
await foto('scannen');
await p.evaluate(() => {
  for (let i = 0; i < 90; i++) __md.SU.tik(0.05);
});
const geld = await p.evaluate(() => __md.PR.geld);
await doe(PLEK.betaal, [2.6, 7.4], /^Betaal$/, 'betalen');
w = await p.evaluate((geld) => ({ keer: __md.SU.K.keer, erbij: __md.PR.geld - geld }), geld);
assert.equal(w.keer, 1);
assert.ok(w.erbij > 150, `de eerste keer geeft €${w.erbij}`);

// en weer naar buiten
w = await loop([1.6, 0], KIJK + Math.PI, false);
assert.ok(!w.binnen && !w.zaal && !w.knop, 'je komt er niet uit');
assert.ok(naarZaal(w.x, w.z)[0] < -0.5);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
