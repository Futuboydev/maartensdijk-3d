// Het tankstation: klopt het werk in de winkel (pakken, koffie op tijd stoppen, de goede pomp), staat het station buiten zonder het oude
// huisje erdoor, en kun je naar binnen en een klant helpen? Met beeld erachter komen er plaatjes in werk/tank_*.jpg.
//   node test/tankstation.mjs        MOB=1 node test/tankstation.mjs        node test/tankstation.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import { INGANG, naar, PALEN, POMPEN as ZUILEN, raak, uit } from '../src/tankplek.js';
import {
  bezoeker,
  DEUR,
  GOED,
  KIJK,
  MEUBELS,
  naarDorp,
  naarZaal,
  PLEK,
  POMPEN,
  stand,
  Tankstation,
  TEMPO,
  totaal,
  vastIn,
  VOL,
} from '../src/tankstation.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const MOB = !!process.env.MOB,
  BEELD = process.argv.includes('beeld'),
  stil = (l, r) => ({ x: naarDorp(l, r)[0], z: naarDorp(l, r)[1], vx: 0, vz: 0 });
{
  // ---- rekenen ----
  const [l, r] = naarZaal(...naarDorp(6, -1.0));
  assert.ok(Math.hypot(l - 6, r + 1) < 1e-3);
  assert.ok(Math.abs(-Math.sin(KIJK) - DEUR.u[0]) < 1e-4 && Math.abs(-Math.cos(KIJK) - DEUR.u[1]) < 1e-4);
  const [a, s] = naar(...uit(3, -7));
  assert.ok(Math.hypot(a - 3, s + 7) < 1e-3);
  // buiten: tegen elke pomp en paal loop je aan, maar de deur is vrij
  for (const p of [...ZUILEN, ...PALEN]) assert.ok(raak(...uit(...p)));
  for (const d of [0.5, 1, 2, 3, 4]) assert.ok(!raak(...uit(d, INGANG)), 'voor de deur');
  assert.ok(raak(...uit(0, -12), 5) && !raak(...uit(0, -12), 0), 'de luifel zit alleen boven je');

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
  // in zes keer vraagt iemand om alles, en elke pomp komt langs
  const zes = Array.from({ length: 6 }, (_, i) => bezoeker(i));
  assert.equal(new Set(zes.map((b) => b.waar)).size, 6);
  assert.equal(new Set(zes.map((b) => b.pomp)).size, POMPEN);
  for (let i = 0; i < 40; i++) {
    assert.equal(new Set(stand(i)).size, POMPEN);
    assert.ok(stand(i).every((c) => c >= 1800 && c < 8300));
    assert.ok(totaal(i) > stand(i)[bezoeker(i).pomp]);
  }

  const daar = (p) => stil(p[0], p[1]),
    K = new Tankstation(),
    doe = (p) => K.doe(...naarDorp(p[0], p[1])),
    tot = (klaar, p = [5.6, 0.4]) => {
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
    tot(() => K.wacht),
    ['bel', 'vraag'],
  );
  // de eerste wil koffie en stond bij pomp 4
  assert.deepEqual([K.klant.waar, K.klant.pomp], ['koffie', 3]);
  assert.equal(doe(PLEK.balie), null, 'eerst de koffie');
  assert.deepEqual(doe(PLEK.water), ['pak', false, 'water']);
  assert.equal(K.klant.ster, 2);
  assert.deepEqual(doe(PLEK.koffie), ['zet', true]);
  assert.deepEqual(doe(PLEK.koffie), ['stop', false]);
  assert.ok(K.vul != null && K.klant.ster === 1, 'de koffie loopt door');
  assert.deepEqual(
    tot(() => K.vul == null, PLEK.koffie),
    ['vol', 'over'],
  );
  doe(PLEK.koffie);
  tot(() => K.vul > (GOED[0] + GOED[1]) / 2, PLEK.koffie);
  assert.deepEqual(doe(PLEK.koffie), ['stop', true]);
  assert.equal(K.hand, 'koffie');
  // de pompen lichten om de beurt op, alleen als je bij de kassa staat
  tot(() => K.pomp === 3, PLEK.balie);
  K.tik(0.05, daar(PLEK.water));
  assert.equal(K.pomp, null);
  K.tik(0.05, daar(PLEK.balie));
  assert.deepEqual(doe(PLEK.balie), ['kies', false, 0]);
  tot(() => K.pomp === 3, PLEK.balie);
  assert.deepEqual(doe(PLEK.balie), ['kies', true]);
  const af = doe(PLEK.balie);
  assert.deepEqual([af[0], af[1], af[3]], ['reken', true, 1]);
  assert.ok(K.keer === 1 && !K.hand && K.klant.fase === 'weg');
  assert.ok(VOL * (GOED[1] - GOED[0]) > 1, 'genoeg tijd om te stoppen');

  // doe steeds wat het kaartje zegt
  const G = new Tankstation(),
    gedaan = {};
  G.binnen = true;
  for (let i = 0; G.keer < 12; i++) {
    assert.ok(i < 90000, 'het werk loopt vast: ' + JSON.stringify(G.taak));
    const [wat, plek] = G.taak;
    G.tik(0.05, plek ? daar(plek) : stil(5.6, 0.4));
    if (!plek || G.taak[0] !== wat) continue;
    if (wat === 'kies' && G.pomp !== G.klant.pomp) continue;
    if (wat === 'stop' && G.vul < GOED[0]) continue;
    const w = G.doe(...naarDorp(plek[0], plek[1]));
    assert.ok(w?.[1], `${wat} kan niet`);
    if (wat === 'reken') assert.deepEqual(w.slice(2), [true, 3]);
    gedaan[w[0]] = (gedaan[w[0]] || 0) + 1;
  }
  assert.deepEqual(gedaan, { zet: 2, stop: 2, kies: 12, reken: 12, pak: 8, code: 2 });
  G.stop();
  assert.ok(!G.klant && !G.hand && G.pomp == null);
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
    BEELD && (await p.screenshot({ path: path.join(WERK, `tank_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.TANK, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur
await p.evaluate(() => (__md.MI.volg('tankstation'), __md.MI.begin('tankstation')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten, pompen]) => {
    const { S, TANK, M } = __md;
    await M.eerst(x, z);
    __frame(4);
    const afstand = Math.hypot(S.x - x, S.z - z);
    await TANK.haal();
    __frame(2);
    const vrij = (q) => !M.hinder(...q) && !M.vast(...q, 0);
    return {
      afstand,
      kapot: !!TANK.kapot,
      zin: TANK.stap().zin,
      dicht: buiten.filter((q) => !vrij(q)),
      door: pompen.filter(vrij),
      station: M.leven.find((q) => q.licht && q.delen)?.delen.map((q) => q.visible),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4, 3].map((d) => naarDorp(-d, 0)), ZUILEN.map((q) => uit(...q))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.station, [true, true, true], 'het station staat er niet');
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.deepEqual(w.door, [], 'je loopt door een pomp heen');
assert.equal(w.zin, 'Ga naar het tankstation aan de Koningin Wilhelminaweg.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, TANK } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!TANK.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: TANK.binnen, x: S.x, z: S.z };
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
        const q = document.querySelector('#k_tank');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c), hoogte],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_tank');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    for (let i = 0; i < tel * 20; i++) __md.TANK.tik(0.05);
    __frame(2);
  }, tel);
/** de volgende klant is nummer nr */
const klant = async (nr) => {
  await p.evaluate((nr) => {
    const { K } = __md.TANK;
    K.geenKlant(0);
    K.leeg();
    K.keer = nr;
  }, nr);
  await vooruit(12);
  assert.equal(await p.evaluate(() => __md.TANK.K.klant?.fase), 'wacht');
};
/** wacht bij de kassa tot de goede pomp net oplicht */
const pomp = async () => {
  const [x, z] = naarDorp(...PLEK.balie);
  return p.evaluate(
    ([x, z, tempo]) => {
      const { TANK, S } = __md,
        { K } = TANK;
      S.zet(x, z, 0);
      for (let i = 0; i < 2000 && !(K.pomp === K.klant.pomp && K.zoekt % tempo < 0.06); i++) TANK.tik(0.05);
      return K.pomp === K.klant.pomp;
    },
    [x, z, TEMPO],
  );
};
const geld = await p.evaluate(() => __md.PR.geld),
  KLANT = [3.72, 0.92],
  KASSA = [3.76, 1.7];
await klant(0);
await foto('vraagt');
assert.equal(await p.evaluate(() => __md.TANK.stap().zin), 'Zet koffie bij de machine, rechts achterin.');
await doe(PLEK.koffie, [7.2, 2.0], /^Zet een beker koffie$/, 'koffie', -0.3);
if (MOB) {
  const over = await p.evaluate(() => {
    __frame(2);
    const q = document.querySelector('#k_tank'),
      r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_tank'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
await vooruit((VOL * (GOED[0] + GOED[1])) / 2 - 0.5);
await doe(PLEK.koffie, [7.2, 2.0], /^Stop de koffie$/, 'loopt', -0.3);
await p.evaluate(() => __frame(2));
await foto('hand');
assert.ok(await pomp());
await doe(PLEK.balie, KASSA, /^Kies pomp 4$/, 'kassa', -0.5);
await doe(PLEK.balie, KLANT, /^Reken af$/, 'reken', -0.2);
w = await p.evaluate(
  (geld) => ({
    keer: __md.TANK.K.keer,
    erbij: __md.PR.geld - geld,
    ster: __md.TANK.K.klant.ster,
    driehoeken: __md.TANK.beeld.driehoeken,
  }),
  geld,
);
assert.equal(w.keer, 1);
assert.equal(w.ster, 3);
assert.ok(w.erbij >= 40, `je krijgt €${w.erbij}`);
assert.ok(w.driehoeken < 400000, `te veel driehoeken binnen: ${w.driehoeken}`);
console.log('driehoeken binnen', w.driehoeken);
await vooruit(1.2);
await foto('weg');
// iemand wil een code voor de wasstraat
await klant(2);
await doe(PLEK.balie, KLANT, /^Print de wascode$/, null, -0.2);
await p.evaluate(() => __frame(2));
await foto('code');
assert.ok(await pomp());
await doe(PLEK.balie, KLANT, new RegExp(`^Kies pomp ${bezoeker(2).pomp + 1}$`), null, -0.2);
await doe(PLEK.balie, KLANT, /^Reken af$/, null, -0.2);
assert.equal(await p.evaluate(() => __md.TANK.K.keer), 3);
if (BEELD) {
  for (const [nr, plek, naar] of [
    [1, PLEK.water, [7, -0.3]],
    [3, PLEK.broodje, [5.5, -2.8]],
    [4, PLEK.vloeistof, [2.5, -2.9]],
    [5, PLEK.snoep, [3.75, -0.9]],
  ]) {
    await klant(nr);
    await doe(plek, naar, /^Pak /, 'pak' + nr, -0.25);
    await p.evaluate(() => __frame(2));
    await foto('heb' + nr);
  }
  await p.evaluate(() => (__md.TANK.K.geenKlant(99), __md.TANK.K.leeg()));
  for (const [naam, plek, kijk, nacht] of [
    ['zaal', [0.9, 0], [7, 0.3]],
    ['achter', [5.6, 0.5], [7.4, 0.5]],
    ['links', [3.6, 0.7], [3.2, -3]],
    ['rechts', [1.6, -1.9], [4.2, 2.6]],
    ['terug', [6.2, -0.6], [0, 0.5]],
    ['baas', [4.5, 2.4], [1.5, -1.0]],
    ['nacht', [0.9, 0], [7, 0.3], true],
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
    const { S, TANK } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (TANK.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: TANK.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_tank').hidden,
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
