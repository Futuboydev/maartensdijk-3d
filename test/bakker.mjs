// De bakkerij aan de Dorpsweg: klopt het werk (kneden, vormen, bakken, verkopen), en kun je in het spel naar binnen, brood bakken en
// een klant helpen? Met beeld erachter komen er plaatjes in werk/bakker_*.jpg.
//   node test/bakker.mjs          MOB=1 node test/bakker.mjs          node test/bakker.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import { Bakker, DEUR, KIJK, MEUBELS, naarDorp, naarZaal, PLAAT, PLEK, sterren, vastIn } from '../src/bakker.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const MOB = !!process.env.MOB,
  BEELD = process.argv.includes('beeld'),
  stil = (l, r) => ({ x: naarDorp(l, r)[0], z: naarDorp(l, r)[1], vx: 0, vz: 0 });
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
  for (const [a, b] of [PLEK.kneder, PLEK.bank, PLEK.oven, PLEK.kassa, ...PLEK.vak])
    assert.ok(
      hier.some(([l, r]) => Math.hypot(l - a, r - b) < 0.12),
      `je komt niet bij ${a}, ${b}`,
    );

  const K = new Bakker(),
    doe = (p) => K.doe(...naarDorp(p[0], p[1])),
    wacht = (tel, p = [7, 0]) => {
      const uit = [];
      for (let i = 0; i < tel * 20; i++) uit.push(...K.tik(0.05, stil(...p)));
      return uit;
    };
  assert.deepEqual(K.tik(0.05, stil(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(-0.4, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);
  K.binnen = true;
  assert.equal(doe([1.2, 0]), null, 'voor de toonbank kun je niets');
  // een keer bakken, met zoveel tellen in de oven; geeft de sterren
  const bak = (tellen) => {
    const soort = K.maak,
      had = K.voorraad[soort];
    assert.deepEqual(doe(PLEK.kneder), ['kneed', soort]);
    assert.equal(doe(PLEK.kneder), null, 'het deeg is nog niet klaar');
    assert.ok(wacht(4).includes('deeg'));
    assert.equal(doe(PLEK.kneder)[0], 'deeg');
    assert.equal(doe(PLEK.bank)[0], 'leg');
    for (let i = 0; i < PLAAT; i++) assert.equal(doe(PLEK.bank)[0], 'vorm');
    assert.equal(doe(PLEK.bank)[0], 'plaat');
    assert.equal(doe(PLEK.oven)[0], 'erin');
    const w = wacht(tellen),
      [wat, s] = doe(PLEK.oven);
    assert.equal(wat, 'eruit');
    assert.equal(w.includes('ping'), tellen > 16);
    assert.equal(w.includes('rook'), tellen > 31);
    if (s) {
      assert.equal(doe(PLEK.vak[soort])[0], 'plank');
      assert.equal(K.voorraad[soort], had + PLAAT);
    } else assert.equal(K.hand, null, 'verbrand brood gaat weg');
    return s;
  };
  K.straks = 1e9;
  assert.equal(bak(8), 1);
  assert.equal(bak(18), 3);
  assert.equal(bak(26), 2);
  assert.equal(bak(33), 0);
  assert.equal(sterren(1), 3);
  // klanten helpen, ook als een plank leeg raakt
  K.voorraad = [2, 2, 2];
  K.straks = 0;
  let gebakken = 0;
  for (let i = 0; i < 12; i++) {
    let n = 0;
    const gebeurd = [];
    while (K.klant?.fase !== 'wacht' && ++n < 60) gebeurd.push(...wacht(0.5));
    assert.ok(n < 60, 'de klant komt niet aan');
    if (i) assert.ok(gebeurd.includes('bel') && gebeurd.includes('vraag'));
    const { lijst } = K.klant,
      stuks = lijst.reduce((a, b) => a + b, 0);
    assert.ok(stuks >= 1 && stuks <= 4);
    for (n = 0; K.taak[0] !== 'reken' && ++n < 40;) {
      const [wat, plek, soort] = K.taak;
      if (wat === 'pak') assert.deepEqual(doe(plek), ['pak', soort]);
      else {
        assert.equal(wat, 'kneed', 'plank leeg, dus bakken');
        assert.equal(lijst[soort] > 0, true, 'hij zegt dat je moet bakken wat de klant wil');
        assert.equal(bak(18), 3);
        gebakken++;
      }
    }
    assert.deepEqual(doe(PLEK.kassa).slice(0, 2), ['reken', stuks]);
    assert.equal(K.klant.fase, 'weg');
  }
  assert.ok(gebakken > 1);
  assert.equal(K.keer, 12);
  K.stop();
  assert.equal(K.klant, null);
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
    BEELD && (await p.screenshot({ path: path.join(WERK, `bakker_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.BA, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('bakker'), __md.MI.begin('bakker')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, BA, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await BA.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!BA.kapot,
      zin: BA.stap().zin,
      // het pad van de stoep naar de deur is vrij; links ervan staat een haag
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4, 2.8].map((d) => naarDorp(-d, (d - 0.8) * 0.8))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de bakkerij aan de Dorpsweg.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, BA } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!BA.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: BA.binnen, x: S.x, z: S.z };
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
        Object.assign(S, { kijk, hoogte: -0.32 });
        __frame(3);
        const q = document.querySelector('#k_bakker');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c)],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_bakker');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    const { BA } = __md;
    for (let i = 0; i < tel * 20; i++) BA.tik(0.05);
    __frame(2);
  }, tel);
await p.evaluate(() => (__md.BA.K.straks = 1e9));
await doe(PLEK.kneder, [5.1, -2.2], /^Maak deeg$/, 'kneder');
if (MOB) {
  const over = await p.evaluate(() => {
    const q = document.querySelector('#k_bakker');
    __md.BA.K.kneder.t = 9;
    __frame(2);
    const r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_bakker'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
await vooruit(4);
await doe(PLEK.kneder, [5.1, -2.2], /^Pak het deeg$/);
await doe(PLEK.bank, [6.8, 2.4], /^Leg het deeg neer$/, 'deeg');
for (let i = 1; i <= PLAAT; i++) await doe(PLEK.bank, [6.8, 2.4], /^Vorm een \S+$/, i === 4 && 'vormen');
await doe(PLEK.bank, [6.8, 2.4], /^Pak de bakplaat$/);
await doe(PLEK.oven, [8.6, -1.4], /^Schuif in de oven$/, 'plaat');
await vooruit(17);
await doe(PLEK.oven, [8.6, -1.4], /^Haal uit de oven$/, 'oven');
w = await p.evaluate(() => ({ ...__md.BA.K.hand, zin: document.querySelector('#melding')?.textContent }));
assert.equal(w.wat, 'vers');
await doe(PLEK.vak[w.soort], [4.4, PLEK.vak[w.soort][1]], /^Leg de .+ op de plank$/, 'vers');

const geld = await p.evaluate(() => __md.PR.geld);
await p.evaluate(() => (__md.BA.K.straks = 0));
await vooruit(7);
w = await p.evaluate(() => ({ fase: __md.BA.K.klant?.fase, lijst: __md.BA.K.klant?.lijst }));
assert.equal(w.fase, 'wacht');
for (const [i, n] of w.lijst.entries())
  for (let q = 0; q < n; q++) await doe(PLEK.vak[i], [4.4, PLEK.vak[i][1]], /^Pak een /, !q && 'pak' + i);
await doe(PLEK.kassa, [1.9, 0.5], /^Reken af$/, 'kassa');
w = await p.evaluate((geld) => ({ keer: __md.BA.K.keer, erbij: __md.PR.geld - geld }), geld);
assert.equal(w.keer, 1);
assert.ok(w.erbij > 100, `de eerste klant geeft €${w.erbij}`);
await vooruit(1);
await foto('weg');

// en weer naar buiten
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, BA } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (BA.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: BA.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_bakker').hidden,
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
