// De snackbar aan de Dorpsweg: klopt het werk (vriezer, vet, vitrine, saus en kassa), en kun je in het spel naar binnen, friet bakken en
// een klant helpen? Met beeld erachter komen er plaatjes in werk/snackbar_*.jpg.
//   node test/snackbar.mjs        MOB=1 node test/snackbar.mjs        node test/snackbar.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import { DEUR, KIJK, lijst, MEUBELS, naarDorp, naarZaal, PLEK, Snackbar, sterren, vastIn } from '../src/snackbar.js';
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
  for (const [a, b] of [PLEK.vriezer, PLEK.bak, PLEK.saus, PLEK.kassa, ...PLEK.pan, ...PLEK.rek])
    assert.ok(
      hier.some(([l, r]) => Math.hypot(l - a, r - b) < 0.12),
      `je komt niet bij ${a}, ${b}`,
    );
  assert.deepEqual([0.5, 1, 1.5, 2.2].map(sterren), [1, 3, 2, 0]);
  for (let i = 0; i < 300; i++) assert.ok(lijst(i)[0] >= 1 && som(lijst(i)) <= 5, `bestelling ${i}`);

  const K = new Snackbar(),
    doe = (p) => K.doe(...naarDorp(p[0], p[1])),
    wacht = (tel) => {
      const uit = [];
      for (let i = 0; i < tel * 20; i++) uit.push(...K.tik(0.05, stil(4.6, 0)));
      return uit;
    };
  assert.deepEqual(K.tik(0.05, stil(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(-0.4, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);
  K.binnen = true;
  assert.equal(doe([2.2, 0]), null, 'voor de toonbank kun je niets');
  // een mandje friet, met zoveel tellen in het vet
  const bak = (tellen) => {
    K.voorraad[0] = 0;
    K.hand = K.pan[0] = null;
    K.straks = 1e9;
    assert.deepEqual(doe(PLEK.vriezer), ['haal', 0]);
    assert.deepEqual(doe(PLEK.pan[0]), ['erin', 0]);
    assert.equal(doe(PLEK.pan[0]), null, 'het zit er net in');
    const w = wacht(tellen);
    assert.equal(w.includes('klaar'), tellen > 15);
    assert.equal(w.includes('rook'), tellen > 26);
    const s = doe(PLEK.pan[0])[1];
    if (s) {
      assert.equal(doe(PLEK.bak)[0], 'stort');
      assert.equal(K.voorraad[0], 4);
    }
    assert.equal(K.hand, null);
    return s;
  };
  assert.deepEqual([8, 16, 25, 31].map(bak), [1, 3, 2, 0]);
  // doe steeds wat het kaartje zegt; dan wordt elke klant geholpen, en is alles goudbruin
  K.voorraad = [3, 1, 1, 1];
  K.gaar = [1, 1, 1, 1];
  K.straks = 0;
  const gedaan = {};
  let vlugge = 0;
  for (let i = 0; K.keer < 30; i++) {
    assert.ok(i < 20000, 'het werk loopt vast: ' + JSON.stringify(K.taak));
    const [wat, plek, soort] = K.taak;
    if (!plek || wat === 'bakt' || wat === 'bezet') {
      K.tik(0.2, stil(4.6, 0));
      continue;
    }
    K.tik(0.8, stil(4.6, 0));
    const w = doe(plek);
    assert.equal(w?.[0], wat, `${wat} kan niet`);
    if (soort !== undefined && !['eruit', 'schep', 'stort'].includes(wat)) assert.equal(w[1], soort);
    if (wat === 'eruit') assert.equal(w[1], 3);
    if (wat === 'geef') {
      assert.equal(w[3], 3);
      vlugge += w[2];
    }
    gedaan[wat] = (gedaan[wat] || 0) + 1;
  }
  assert.ok(gedaan.geef === 30 && gedaan.haal > 10 && gedaan.saus === 20 && gedaan.zet > 3, JSON.stringify(gedaan));
  assert.ok(vlugge > 8, `vlug: ${vlugge}`);
  // weglopen met een blad in je hand: het eten ligt daarna weer op zijn plek
  const L = new Snackbar(),
    begin = som(L.voorraad);
  L.binnen = true;
  while (L.klant?.fase !== 'wacht') L.tik(0.1, stil(4.6, 0));
  assert.equal(L.doe(...naarDorp(...PLEK.bak.slice(0, 2)))[0], 'schep');
  L.stop();
  assert.equal(som(L.voorraad), begin);
  assert.ok(!L.klant && !L.hand && !L.blad);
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
    BEELD && (await p.screenshot({ path: path.join(WERK, `snackbar_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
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
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.SN, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('snackbar'), __md.MI.begin('snackbar')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, SN, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await SN.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!SN.kapot,
      zin: SN.stap().zin,
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4].map((d) => naarDorp(-d, 0))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de snackbar aan de Dorpsweg.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, SN } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!SN.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: SN.binnen, x: S.x, z: S.z };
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
        const q = document.querySelector('#k_snackbar');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c)],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_snackbar');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    const { SN } = __md;
    for (let i = 0; i < tel * 20; i++) SN.tik(0.05);
    __frame(2);
  }, tel);
await p.evaluate(() => (__md.SN.K.straks = 1e9));
// een mandje friet bakken, van vriezer tot schepbak
await p.evaluate(() => (__md.SN.K.voorraad[0] = 0));
await doe(PLEK.vriezer, [6.2, -2.85], /^Pak friet uit de vriezer$/, 'vriezer');
await doe(PLEK.pan[0], [6.2, PLEK.pan[0][1]], /^Laat in het vet zakken$/, 'rauw');
if (MOB) {
  await vooruit(7);
  const over = await p.evaluate(() => {
    const q = document.querySelector('#k_snackbar'),
      r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_snackbar'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
await vooruit(MOB ? 8.5 : 15.5);
await doe(PLEK.pan[0], [6.2, PLEK.pan[0][1]], /^Haal uit het vet$/, 'vet');
await doe(PLEK.bak, [6.2, 0.6], /^Stort in de bak$/, 'gebakken');
assert.equal(await p.evaluate(() => __md.SN.K.voorraad[0]), 4);
// een klant die friet met mayonaise wil
const geld = await p.evaluate(() => (Object.assign(__md.SN.K, { straks: 0, hand: null }), __md.PR.geld));
await vooruit(7);
assert.equal(await p.evaluate(() => __md.SN.K.klant?.fase), 'wacht');
await doe(PLEK.bak, [6.2, 0.6], /^Schep een friet$/, 'bak');
await doe(PLEK.saus, [3.2, -0.9], /^Doe er mayonaise op$/, 'saus');
await doe(PLEK.kassa, [3.0, 0.75], /^Reken af$/, 'kassa');
w = await p.evaluate((geld) => ({ keer: __md.SN.K.keer, erbij: __md.PR.geld - geld }), geld);
assert.equal(w.keer, 1);
assert.ok(w.erbij >= 9, `de eerste klant geeft €${w.erbij}`);
await vooruit(1);
await foto('weg');
if (BEELD)
  for (const [naam, plek, kijk, nacht] of [
    ['rek', [5.0, 2.1], [6.2, 2.1]],
    ['voor', [2.4, 2.9], [0.9, -3]],
    ['achter', [4.7, 2.9], [5.6, -3.4]],
    ['nacht', [0.9, 0.2], [6, -0.3], true],
  ]) {
    const [x, z] = naarDorp(...plek),
      [a, c] = naarDorp(...kijk);
    await p.evaluate(
      ([x, z, kijk, nacht, rek]) => {
        const { S, SN } = __md;
        if (nacht) document.querySelector('#tijdstip input[value="nacht"]').click();
        else SN.K.voorraad = [7, 5, 5, 5];
        SN.K.geenKlant(1e9);
        SN.K.pan[1] = { soort: 1, t: 11 };
        if (!nacht && !rek) SN.K.hand = { wat: 'blad', n: [2, 1, 1, 1], saus: 2, ster: 3 };
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte: rek ? -0.35 : -0.15 });
        __frame(6);
        SN.K.hand = null;
      },
      [x, z, Math.atan2(x - a, z - c), nacht, naam === 'rek'],
    );
    await foto(naam);
  }

// en weer naar buiten
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, SN } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (SN.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: SN.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_snackbar').hidden,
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
