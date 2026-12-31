// De boekwinkel aan de Dorpsweg: klopt het werk (zoeken, geven, inpakken, afrekenen en bijvullen), en kun je in het spel naar binnen en een
// klant helpen? Met beeld erachter komen er plaatjes in werk/boek_*.jpg.
//   node test/boekwinkel.mjs        MOB=1 node test/boekwinkel.mjs        node test/boekwinkel.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  Boekwinkel,
  DEUR,
  HINT,
  KIJK,
  kleur,
  MEUBELS,
  naarDorp,
  naarZaal,
  onderwerp,
  PLEK,
  vastIn,
  wens,
} from '../src/boekwinkel.js';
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
  for (const [a, b] of [PLEK.kassa, PLEK.inpak, PLEK.doos, ...PLEK.boek])
    assert.ok(
      hier.some(([l, r]) => Math.hypot(l - a, r - b) < 0.12),
      `je komt niet bij ${a}, ${b}`,
    );
  // wat de klant zegt past op precies een boek, en elk boek komt aan de beurt
  assert.equal(new Set(PLEK.boek.map((_, i) => onderwerp(i) + '/' + kleur(i))).size, 24);
  assert.equal(new Set(PLEK.boek.map((_, i) => wens(i).boek)).size, 24);

  const K = new Boekwinkel(),
    doe = (p) => K.doe(...naarDorp(p[0], p[1])),
    wacht = () => {
      const uit = [];
      for (let i = 0; K.klant?.fase !== 'wacht'; i++) {
        assert.ok(i < 2000, 'de klant komt niet');
        uit.push(...K.tik(0.05, stil(3, 1)));
      }
      return uit;
    };
  assert.deepEqual(K.tik(0.05, stil(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(-0.4, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);
  K.binnen = true;
  assert.equal(doe(PLEK.boek[3]), null, 'er is nog niemand');
  assert.deepEqual(wacht(), ['bel', 'vraag']);
  // het verkeerde boek: dat kost een ster, en het moet terug voordat je een ander pakt
  const goed = K.klant.boek,
    fout = (goed + 5) % 24;
  assert.equal(K.taak[1], null, 'eerst zelf zoeken');
  assert.deepEqual(doe(PLEK.boek[fout]), ['pak', fout]);
  assert.deepEqual(doe(PLEK.kassa), ['toon', false]);
  assert.equal(doe(PLEK.boek[goed]), null, 'je hebt je hand vol');
  assert.deepEqual(K.taak, ['terug', PLEK.boek[fout], fout]);
  assert.deepEqual(doe(PLEK.boek[fout]), ['terug', fout]);
  for (let i = 0; i < 20 * (HINT + 1); i++) K.tik(0.05, stil(3, 1));
  assert.deepEqual(K.taak[1], PLEK.boek[goed], 'na een tijdje wijst de pijl de kast aan');
  assert.deepEqual(doe(PLEK.boek[goed]), ['pak', goed]);
  assert.deepEqual(doe(PLEK.kassa), ['toon', true]);
  assert.equal(doe(PLEK.kassa)[1], 2);
  assert.deepEqual(K.doos, [goed]);

  // doe steeds wat het kaartje zegt
  const G = new Boekwinkel(),
    gedaan = {};
  G.binnen = true;
  for (let i = 0; G.keer < 30; i++) {
    assert.ok(i < 20000, 'het werk loopt vast: ' + JSON.stringify(G.taak));
    const [wat, plek, soort] = G.taak,
      naar = wat === 'pak' ? PLEK.boek[soort] : plek;
    if (!naar) {
      G.tik(0.1, stil(3, 1));
      continue;
    }
    G.tik(1.5, stil(3, 1));
    const w = G.doe(...naarDorp(naar[0], naar[1]));
    assert.equal(w?.[0], wat, `${wat} kan niet`);
    if (wat === 'reken') assert.deepEqual([w[2], w[3], w[4]], [true, 3, G.keer % 2 === 0]);
    gedaan[wat] = (gedaan[wat] || 0) + 1;
  }
  assert.ok(gedaan.reken === 30 && gedaan.strik === 15 && gedaan.doos >= 28, JSON.stringify(gedaan));
  G.stop();
  assert.ok(!G.klant && G.hand === null && G.kast.every((q) => q) && !G.doos.length);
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
    BEELD && (await p.screenshot({ path: path.join(WERK, `boek_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.LZ, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('boekwinkel'), __md.MI.begin('boekwinkel')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, LZ, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await LZ.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!LZ.kapot,
      zin: LZ.stap().zin,
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4].map((d) => naarDorp(-d, 0))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de boekwinkel aan de Dorpsweg.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, LZ } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!LZ.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: LZ.binnen, x: S.x, z: S.z };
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
        const q = document.querySelector('#k_boek');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c), hoogte],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_boek');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    const { LZ } = __md;
    for (let i = 0; i < tel * 20; i++) LZ.tik(0.05);
    __frame(2);
  }, tel);
// de tweede klant wil een cadeau
await p.evaluate(() => Object.assign(__md.LZ.K, { straks: 0, keer: 1 }));
await vooruit(8);
const { K: stand, geld } = await p.evaluate(() => ({ K: __md.LZ.K.klant, geld: __md.PR.geld }));
assert.equal(stand?.fase, 'wacht');
assert.ok(stand.cadeau);
const B = PLEK.boek[stand.boek];
assert.match(await p.evaluate(() => __md.LZ.stap().zin), /^Zoek het \w+ boek over /);
await doe(B, [B[0], B[1] * 2], /^Pak: /, 'kast');
await doe(PLEK.kassa, [4.6, 0.5], /^Geef het boek$/, 'geef');
if (MOB) {
  await vooruit(0.1);
  await p.evaluate(([x, z]) => (__md.S.zet(x, z, 0), __frame(3)), naarDorp(...PLEK.inpak));
  const over = await p.evaluate(() => {
    const q = document.querySelector('#k_boek'),
      r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_boek'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
for (const [zin, naam] of [
  [/^Leg het papier neer$/, 'boek'],
  [/^Vouw het papier dicht$/, 'papier'],
  [/^Doe er een strik om$/, 'gevouwen'],
]) {
  await vooruit(0.7);
  await doe(PLEK.inpak, [5.3, -0.52], zin, naam, -0.75);
}
await vooruit(0.7);
await foto('strik');
await doe(PLEK.kassa, [4.6, 0.5], /^Reken af$/, 'kassa', -0.2);
w = await p.evaluate((geld) => ({ keer: __md.LZ.K.keer, erbij: __md.PR.geld - geld }), geld);
assert.equal(w.keer, 2);
assert.ok(w.erbij >= 40, `de klant geeft €${w.erbij}`);
await vooruit(0.6);
await foto('weg');
await doe(PLEK.doos, [6.7, 1.85], /^Pak een nieuw boek$/, 'doos', -0.6);
await doe(B, [B[0], B[1] * 2], /^Zet het boek in de kast$/, 'vol');
assert.ok(await p.evaluate(() => __md.LZ.K.kast.every((q) => q)));
if (BEELD)
  for (const [naam, plek, kijk, nacht] of [
    ['voor', [6.1, -1.3], [0.5, 0.6]],
    ['links', [1.1, 1.0], [4.4, -2.4]],
    ['rechts', [4.4, -1.4], [2.6, 2.4]],
    ['nacht', [0.95, 0], [6, 0], true],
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
    const { S, LZ } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (LZ.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: LZ.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_boek').hidden,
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
