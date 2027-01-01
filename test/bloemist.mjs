// De bloemenwinkel aan de Dorpsweg: klopt het werk (kiezen, snijden, binden, inpakken), en kun je in het spel naar binnen en een boeket
// verkopen? Met beeld erachter komen er plaatjes in werk/bloemist_*.jpg.
//   node test/bloemist.mjs        MOB=1 node test/bloemist.mjs        node test/bloemist.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import { Bloemist, DEUR, GROEN, KIJK, lijst, MEUBELS, naarDorp, naarZaal, PLEK, vastIn } from '../src/bloemist.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const MOB = !!process.env.MOB,
  BEELD = process.argv.includes('beeld'),
  stil = (l, r) => ({ x: naarDorp(l, r)[0], z: naarDorp(l, r)[1], vx: 0, vz: 0 }),
  som = (q) => q.reduce((a, b) => a + b, 0);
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
  for (const [a, b] of [PLEK.tafel, PLEK.kassa, PLEK.koeling, ...PLEK.vak])
    assert.ok(
      hier.some(([l, r]) => Math.hypot(l - a, r - b) < 0.12),
      `je komt niet bij ${a}, ${b}`,
    );
  for (let i = 0; i < 300; i++) {
    const w = lijst(i);
    assert.ok(som(w) >= 3 && som(w) <= 12 && w[GROEN] > 0 && w.filter((q) => q).length < 5, `bestelling ${i}: ${w}`);
  }

  const K = new Bloemist(),
    doe = (p) => K.doe(...naarDorp(p[0], p[1]));
  assert.deepEqual(K.tik(0.05, stil(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(-0.4, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);
  K.binnen = true;
  assert.equal(doe(PLEK.tafel), null, 'zonder boeket valt er niets te binden');
  // doe steeds wat het kaartje zegt; dan komt elk boeket af
  const zelfde = { weg: 'leg', verder: 'neem' },
    gedaan = {},
    begin = som(K.voorraad);
  let fout = 0;
  for (let i = 0; K.keer < 30; i++) {
    assert.ok(i < 9000, 'het werk loopt vast: ' + JSON.stringify(K.taak));
    const [wat, plek, soort] = K.taak;
    if (!plek) {
      K.tik(0.2, stil(3, 0));
      continue;
    }
    // af en toe een verkeerde bloem: dan moet die weer terug, en kun je nog niet snijden
    if (wat === 'pak' && K.hand && K.keer % 3 === 1 && fout < K.keer) {
      const mis = K.nog.findIndex((q, j) => !q && K.voorraad[j]);
      if (mis >= 0) {
        assert.equal(doe(PLEK.vak[mis])[0], 'pak');
        assert.ok(K.nog[mis] < 0 && !K.klopt);
        assert.deepEqual(K.taak.slice(0, 3), ['terug', PLEK.vak[mis], mis]);
        fout = K.keer;
        continue;
      }
    }
    const w = doe(plek);
    assert.ok(w, `${wat} kan niet`);
    assert.equal(w[0], zelfde[wat] || wat);
    if (soort !== undefined && wat !== 'snij' && plek !== PLEK.tafel) assert.equal(w[1], soort);
    gedaan[wat] = (gedaan[wat] || 0) + 1;
  }
  assert.ok(gedaan.snij === 90 && gedaan.bind === 30 && gedaan.papier === 30 && gedaan.geef === 30);
  assert.ok(gedaan.haal > 5 && gedaan.haal === gedaan.vul && gedaan.terug > 2, JSON.stringify(gedaan));
  assert.ok(K.voorraad.every((q) => q >= 0 && q <= 14));
  // weglopen met bloemen in je hand: die staan daarna weer in hun emmer
  const L = new Bloemist();
  L.binnen = true;
  while (L.klant?.fase !== 'wacht') L.tik(0.1, stil(3, 0));
  L.doe(...naarDorp(...L.taak[1].slice(0, 2)));
  assert.equal(som(L.voorraad), begin - 1);
  L.stop();
  assert.equal(som(L.voorraad), begin);
  assert.ok(!L.klant && !L.hand);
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
    BEELD && (await p.screenshot({ path: path.join(WERK, `bloemist_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.BI, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('bloemist'), __md.MI.begin('bloemist')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, BI, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await BI.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!BI.kapot,
      zin: BI.stap().zin,
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4].map((d) => naarDorp(-d, 0))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de bloemenwinkel aan de Dorpsweg.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, BI } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!BI.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: BI.binnen, x: S.x, z: S.z };
  },
  [naarDorp(-1.4, 0), KIJK],
);
assert.ok(w.binnen, 'je komt er lopend niet in: ' + JSON.stringify(naarZaal(w.x, w.z)));
await foto('binnen');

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
        const q = document.querySelector('#k_bloemist');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c)],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_bloemist');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    const { BI } = __md;
    for (let i = 0; i < tel * 20; i++) BI.tik(0.05);
    __frame(2);
  }, tel);
const taak = () => p.evaluate(() => __md.BI.K.taak);
await p.evaluate(() => (__md.BI.K.straks = 0));
await vooruit(7);
assert.equal(await p.evaluate(() => __md.BI.K.klant?.fase), 'wacht');
if (MOB) {
  const [x, z] = naarDorp(...PLEK.vak[3]),
    over = await p.evaluate(
      ([x, z]) => {
        __md.S.zet(x, z, 0);
        __frame(3);
        const q = document.querySelector('#k_bloemist'),
          r = q.getBoundingClientRect(),
          e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return { raak: !!e?.closest('#k_bloemist'), breed: r.right <= innerWidth && r.x >= 0 };
      },
      [x, z],
    );
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
const geld = await p.evaluate(() => __md.PR.geld),
  naar = (i) => [PLEK.vak[i][0], i < 4 ? -3.3 : 3.3];
let n = 0,
  T;
while ((T = await taak())[0] === 'pak') {
  assert.ok(n < 13);
  await doe(PLEK.vak[T[2]], naar(T[2]), /^Pak een /, `pak${n++}`);
}
assert.equal(T[0], 'leg');
await doe(PLEK.tafel, [5.2, -0.6], /^Leg het boeket neer$/, 'boeket');
for (let i = 0; i < 3; i++) await doe(PLEK.tafel, [5.2, -0.6], /^Snijd de stelen$/, i === 1 && 'snijden');
await doe(PLEK.tafel, [5.2, -0.6], /^Bind er touw om$/);
await doe(PLEK.tafel, [5.2, -0.6], /^Pak het in papier$/, 'binden');
await doe(PLEK.tafel, [5.2, -0.6], /^Neem het boeket$/, 'papier');
await doe(PLEK.kassa, [4.5, 0.75], /^Geef het boeket$/, 'kassa');
w = await p.evaluate((geld) => ({ keer: __md.BI.K.keer, erbij: __md.PR.geld - geld }), geld);
assert.equal(w.keer, 1);
assert.ok(w.erbij >= n * 5, `de eerste klant geeft €${w.erbij}`);
await vooruit(1);
await foto('weg');
// de emmer met de minste bloemen vul je bij uit de koeling
await p.evaluate(() => {
  const { K } = __md.BI;
  K.geenKlant(1e9);
  K.voorraad[3] = 1;
});
await doe(PLEK.koeling, [7.2, -2.75], /^Haal gerbera’s uit de koeling$/, 'koeling');
await doe(PLEK.vak[3], naar(3), /^Vul de emmer$/, 'krat');
assert.equal(await p.evaluate(() => __md.BI.K.voorraad[3]), 11);
if (BEELD)
  for (const [naam, plek, kijk, nacht] of [
    ['achter', [6.4, 0.4], [0, 0]],
    ['rechts', [1.0, -0.9], [4.2, 3.4]],
    ['nacht', [1.1, 0.2], [6, -0.6], true],
    ['nacht2', [4.2, 2.2], [0.5, -1.6], true],
  ]) {
    const [x, z] = naarDorp(...plek),
      [a, c] = naarDorp(...kijk);
    await p.evaluate(
      ([x, z, kijk, nacht]) => {
        const { S, BI } = __md;
        if (nacht) document.querySelector('#tijdstip input[value="nacht"]').click();
        // een groot boeket in je hand, van alles wat
        else
          BI.K.hand = {
            wat: 'bos',
            n: [2, 2, 1, 2, 2, 1, 2],
            volg: [0, 2, 4, 1, 3, 0, 4, 3, 1, 5, 6, 6],
            fase: 3,
            snee: 3,
          };
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte: -0.12 });
        __frame(6);
        BI.K.hand = null;
      },
      [x, z, Math.atan2(x - a, z - c), nacht],
    );
    await foto(naam);
  }

// en weer naar buiten
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, BI } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (BI.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: BI.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_bloemist').hidden,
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
