// De dierenarts aan de Dorpsweg: klopt het werk (hartslagen tellen, het goede middel en het goede lekkers), en kun je in het spel naar
// binnen en zelf een dier beter maken? Met beeld erachter komen er plaatjes in werk/dier_*.jpg.
//   node test/dierenarts.mjs        MOB=1 node test/dierenarts.mjs        node test/dierenarts.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  DEUR,
  Dierenarts,
  DIEREN,
  KIJK,
  KWALEN,
  LEKKER,
  MEUBELS,
  MIDDEL,
  naarDorp,
  naarZaal,
  patient,
  PLEK,
  SLAG,
  TE,
  TEL,
  vastIn,
} from '../src/dierenarts.js';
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
  // in twaalf keer zie je elk dier met elke kwaal
  assert.equal(new Set(Array.from({ length: 12 }, (_, i) => patient(i).dier + patient(i).kwaal)).size, 12);
  assert.equal(DIEREN.length * KWALEN.length, 12);

  const K = new Dierenarts(),
    daar = (p) => stil(p[0], p[1]),
    doe = (p) => K.doe(...naarDorp(p[0], p[1])),
    tot = (fase) => {
      const uit = [];
      for (let i = 0; K.klant?.fase !== fase; i++) {
        assert.ok(i < 2000, 'de klant komt niet bij ' + fase);
        uit.push(...K.tik(0.05, stil(5.5, 0)));
      }
      return uit;
    };
  assert.deepEqual(K.tik(0.05, stil(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(-0.4, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);
  K.binnen = true;
  assert.equal(doe(PLEK.luisteraar), null, 'er is nog niemand');
  assert.deepEqual(tot('wacht'), ['bel', 'vraag']);
  assert.deepEqual([K.klant.dier, K.klant.kwaal], ['hond', 'mank']);
  // te lang luisteren: het houdt vanzelf op en kost een ster
  assert.equal(doe(PLEK.tafel), null, 'eerst de stethoscoop');
  assert.equal(doe(PLEK.verband), null, 'eerst luisteren');
  assert.deepEqual(doe(PLEK.luisteraar), ['pak', 'luisteraar']);
  assert.equal(doe(PLEK.tafel)[0], 'luister');
  const slagen = [];
  for (let i = 0; K.hoort != null; i++) {
    assert.ok(i < 400);
    slagen.push(...K.tik(0.05, daar(PLEK.tafel)));
  }
  assert.deepEqual(slagen, [...Array(TE).fill('hart'), 'telang']);
  assert.ok(K.klant.gehoord && !K.hand && K.klant.ster === 2);
  // het verkeerde middel helpt niet, het verkeerde lekkers is jammer
  doe(PLEK.kam);
  assert.deepEqual(doe(PLEK.tafel), ['behandel', false, 'kam']);
  assert.ok(!K.klant.beter);
  doe(PLEK.verband);
  assert.deepEqual(doe(PLEK.tafel), ['behandel', true, 'verband']);
  assert.equal(doe(PLEK.verband), null, 'hij is al beter');
  doe(PLEK.wortel);
  const ster = doe(PLEK.tafel);
  assert.deepEqual([ster[0], ster[1], ster[3]], ['geef', false, 1]);
  assert.equal(K.keer, 1);
  assert.equal(K.klant.fase, 'eet');
  assert.equal(doe(PLEK.tafel), null);
  tot('weg');

  // doe steeds wat het kaartje zegt
  const G = new Dierenarts(),
    gedaan = {};
  G.binnen = true;
  for (let i = 0; G.keer < 24; i++) {
    assert.ok(i < 90000, 'het werk loopt vast: ' + JSON.stringify(G.taak));
    const [wat, plek] = G.taak;
    G.tik(0.05, plek ? daar(plek) : stil(5.5, 0));
    if (!plek || G.taak[0] !== wat || (wat === 'tel' && G.slagen < TEL)) continue;
    const { klant: k } = G,
      w = G.doe(...naarDorp(plek[0], plek[1]));
    assert.equal(w?.[0], { pakluister: 'pak', tel: 'stop' }[wat] ?? wat, `${wat} kan niet`);
    if (wat === 'tel') assert.ok(w[1]);
    if (wat === 'behandel') assert.deepEqual(w, ['behandel', true, MIDDEL[k.kwaal]]);
    if (wat === 'geef') assert.deepEqual(w, ['geef', true, true, 3]);
    gedaan[wat] = (gedaan[wat] || 0) + 1;
  }
  assert.deepEqual(gedaan, { pakluister: 24, luister: 24, tel: 24, pak: 48, behandel: 24, geef: 24 });
  assert.ok(Object.values(SLAG).every((q) => q > 0.6) && LEKKER.hond === 'bot');
  G.stop();
  assert.ok(!G.klant && !G.hand && G.hoort == null);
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
    BEELD && (await p.screenshot({ path: path.join(WERK, `dier_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.DA, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('dierenarts'), __md.MI.begin('dierenarts')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, DA, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await DA.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!DA.kapot,
      zin: DA.stap().zin,
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4, 3].map((d) => naarDorp(-d, d < 1.5 ? 0 : 0.6))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de dierenarts aan de Dorpsweg.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, DA } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!DA.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: DA.binnen, x: S.x, z: S.z };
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
        const q = document.querySelector('#k_dier');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c), hoogte],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_dier');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    const { DA } = __md;
    for (let i = 0; i < tel * 20; i++) DA.tik(0.05);
    __frame(2);
  }, tel);
/** de volgende klant is nummer nr */
const klant = async (nr) => {
  await p.evaluate((nr) => {
    const { K } = __md.DA;
    K.geenKlant(0);
    K.leeg();
    K.keer = nr;
  }, nr);
  await vooruit(14);
  assert.equal(await p.evaluate(() => __md.DA.K.klant?.fase), 'wacht');
};
const geld = await p.evaluate(() => __md.PR.geld);
// een hond die mank loopt
const DIER = [4.62, 0];
await klant(0);
await foto('vraagt');
assert.equal(await p.evaluate(() => __md.DA.stap().zin), 'Pak de stethoscoop, achterin links.');
await doe(PLEK.luisteraar, [7.6, -2.6], /^Pak de stethoscoop$/, 'rek', -0.1);
await doe(PLEK.tafel, DIER, /^Luister naar het hart$/, 'hond', -0.25);
await vooruit(3);
await foto('luistert');
await p.evaluate(() => {
  const { DA } = __md;
  for (let i = 0; i < 400 && DA.K.slagen < 5; i++) DA.tik(0.02);
});
await doe(PLEK.tafel, DIER, /^Stop: 5 van 5 slagen$/, null, -0.25);
await doe(PLEK.verband, [7.3, -1.8], /^Pak het verband$/, 'bank', -0.5);
await doe(PLEK.tafel, DIER, /^Doe het verband om$/, 'hand', -0.25);
await vooruit(0.5);
await foto('verbindt');
await vooruit(1);
await foto('verband');
await doe(PLEK.bot, [7.3, 0.9], /^Pak een hondenkoekje$/, 'potten', -0.5);
if (MOB) {
  await p.evaluate(([x, z]) => (__md.S.zet(x, z, 0), __frame(3)), naarDorp(...PLEK.tafel));
  const over = await p.evaluate(() => {
    const q = document.querySelector('#k_dier'),
      r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_dier'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
await doe(PLEK.tafel, DIER, /^Geef het en reken af$/, null, -0.25);
w = await p.evaluate(
  (geld) => ({ keer: __md.DA.K.keer, erbij: __md.PR.geld - geld, ster: __md.DA.K.klant.ster }),
  geld,
);
assert.equal(w.keer, 1);
assert.equal(w.ster, 3);
assert.ok(w.erbij >= 42, `je krijgt €${w.erbij}`);
await vooruit(0.6);
await foto('eet');
await vooruit(3);
await foto('weg');
if (BEELD) {
  // alle dieren van dichtbij, met hun kwaal
  for (const [nr, naam] of [
    [1, 'poesprik'],
    [2, 'konijnvlo'],
    [3, 'hondteek'],
    [4, 'poesmank'],
    [5, 'konijnprik'],
    [6, 'hondvlo'],
    [7, 'poesteek'],
  ]) {
    await klant(nr);
    await vooruit(1);
    for (const fase of [0, 1]) {
      await p.evaluate(
        ([[x, z], [a, c], fase]) => {
          const { S, DA } = __md;
          Object.assign(DA.K.klant, { gehoord: true });
          S.zet(x, z, 0);
          Object.assign(S, { kijk: Math.atan2(x - a, z - c), hoogte: -0.5 });
          if (fase) {
            const k = DA.K.klant;
            DA.K.hand = { mank: 'verband', prik: 'spuit', vlooien: 'kam', teek: 'tang' }[k.kwaal];
            __frame(2);
            document.querySelector('#k_dier').click();
            for (let i = 0; i < 10; i++) DA.tik(0.05);
          }
          __frame(3);
        },
        [naarDorp(5.25, 0.35), naarDorp(...DIER), fase],
      );
      await foto(naam + fase);
    }
  }
  await p.evaluate(() => (__md.DA.K.geenKlant(99), __md.DA.K.leeg()));
  for (const [naam, plek, kijk, nacht] of [
    ['zaal', [0.9, 0.3], [5, 0.2]],
    ['stoelen', [3.0, 0.9], [1.6, -3.2]],
    ['balie', [2.9, 2.6], [1.5, 2.5]],
    ['hokken', [4.6, 1.3], [5.5, 3.2]],
    ['voer', [5.3, -1.2], [4.2, -3.2]],
    ['achter', [5.3, 1.6], [7.3, -0.6]],
    ['terug', [6.4, -0.4], [0, 0.5]],
    ['nacht', [0.9, 0.3], [5, 0.2], true],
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
    const { S, DA } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (DA.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: DA.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_dier').hidden,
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
