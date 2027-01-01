// Loopt als bezoeker de melkstal in, melkt alle koeien, tapt een glas melk en loopt weer naar buiten.
// Met beeld erachter komen er plaatjes in werk/koeienstal_*.jpg.
//   node test/koeienstal.mjs            laptop
//   MOB=1 node test/koeienstal.mjs      telefoon
import path from 'path';
import assert from 'node:assert/strict';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { dorp } from './dorp.mjs';
import {
  DEUR,
  KAST,
  KIJK,
  KOEIEN,
  MAAT,
  naarDorp,
  naarStal,
  plekL,
  PLEKKEN,
  PUT,
  SPUL,
  Stal,
  TAP,
  vastIn,
} from '../src/stal.js';

const naar = (l, r, kijk) => {
  const [x, z] = naarDorp(l, r);
  return { x, z, kijk, vx: 0, vz: 0 };
};
// ---- rekenen, zonder browser ----
{
  const [l, r] = naarStal(...naarDorp(7, -1));
  assert.ok(Math.hypot(l - 7, r + 1) < 1e-3);
  assert.ok(Math.abs(-Math.sin(KIJK) - DEUR.u[0]) < 1e-3);
  for (const [n, [a, b, c, d]] of Object.entries(SPUL)) assert.ok(vastIn((a + b) / 2, (c + d) / 2), n);
  // van buiten tot achterin de put is het vrij, op de verhoging kom je niet
  for (let l = -0.5; l < PUT.tot - 0.4; l += 0.1) assert.ok(!vastIn(l, 0), `vast op ${l}`);
  assert.ok(vastIn(8, 1.2) && vastIn(PUT.tot, 0) && vastIn(0, 3) && vastIn(2, MAAT.half) && !vastIn(2, 2.5));
  // je kunt overal bij, zonder door iets heen te lopen
  const vak = 0.15,
    gezien = new Set(),
    rij = [[1.4, 0]];
  while (rij.length) {
    const [a, b] = rij.pop(),
      s = `${Math.round(a / vak)},${Math.round(b / vak)}`;
    if (gezien.has(s) || a < 0.3 || vastIn(a, b)) continue;
    gezien.add(s);
    rij.push([a + vak, b], [a - vak, b], [a, b + vak], [a, b - vak]);
  }
  for (const [n, [a, b, d]] of Object.entries({ TAP, KAST, achterin: [PUT.tot - 0.5, 0, 0.8] }))
    assert.ok(
      [...gezien].some((s) => Math.hypot(...s.split(',').map((e, i) => e * vak - (i ? b : a))) < d - 0.5),
      `je kunt niet bij: ${n}`,
    );
  // een hele ronde, door een vlotte speler
  const K = new Stal(),
    tel = {};
  assert.equal(K.kan(naar(plekL(1), 0, KIJK)), null, 'buiten valt er niets te melken');
  K.binnen = true;
  assert.equal(K.kan(naar(1.5, 0, KIJK)), null);
  assert.equal(K.kan(naar(TAP[0] + 0.5, TAP[1], KIJK)), null, 'zonder melk geen glas');
  let klaar = null,
    volgende = 0,
    was = K.koeien.map((k) => [k.l, k.r]);
  for (let t = 0; !klaar && t < 300; t += 1 / 60) {
    for (const w of K.tik(1 / 60, naar(8, 0, 0))) {
      const n = typeof w === 'string' ? w : w[0];
      tel[n] = (tel[n] || 0) + 1;
      if (n === 'klaar') klaar = w;
    }
    // geen koe springt, en twee koeien lopen niet door elkaar heen
    K.koeien.forEach((k, i) => {
      assert.ok(Math.hypot(k.l - was[i][0], k.r - was[i][1]) < 0.05, `koe ${i} springt bij ${t.toFixed(1)}`);
      was[i] = [k.l, k.r];
      if (k.staat === 'weg') return;
      for (const q of K.koeien.slice(i + 1))
        assert.ok(
          q.staat === 'weg' || Math.hypot(k.l - q.l, k.r - q.r) > 0.8,
          `koeien door elkaar bij ${t.toFixed(1)}`,
        );
    });
    const k = K.koeien.find((k) => k.staat === 'vies' || k.staat === 'schoon');
    if (k && t > volgende) {
      const wil = k.staat === 'vies' ? 'was' : 'melk';
      assert.equal(K.doe(naar(plekL(k.i), 0, KIJK - (k.kant * Math.PI) / 2)), wil);
      volgende = t + 1.6;
    }
  }
  assert.deepEqual(tel, { trap: 4, leeg: KOEIEN, hek: 4, klaar: 1 });
  assert.ok(klaar[1] > 50 && klaar[1] < 130 && klaar[3] && K.best === klaar[1], `ronde van ${klaar[1]} seconden`);
  assert.ok(klaar[2] >= 11 * KOEIEN && klaar[2] <= 16 * KOEIEN, `${klaar[2]} liter`);
  assert.equal(K.doe(naar(...TAP.slice(0, 2), KIJK)), 'tap');
  assert.equal(K.doe(naar(KAST[0] - 0.3, KAST[1], KIJK)), 'opnieuw');
  assert.ok(K.liter === 0 && K.fase === 'rust' && K.koeien.filter((k) => k.staat === 'vies').length === 2 * PLEKKEN);
  // voor de echte deur kun je lopen
  const M = dorp();
  for (const l of [-4, -3, -2, -1]) assert.ok(!M.vast(...naarDorp(l, 0), 0), `buiten vast op ${l}`);
  assert.ok(M.vast(...naarDorp(0.6, 0), 0));
}
console.log('rekenen goed');

// ---- als bezoeker ----
const mob = !!process.env.MOB,
  metBeeld = process.argv.includes('beeld'),
  s = await server(),
  b = await browser(),
  p = await (
    await b.newContext(
      mob
        ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
        : { viewport: { width: 960, height: 540 } },
    )
  ).newPage(),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => /THREE.*(Shader|Program)|ERROR:/.test(m.text()) && fouten.push(m.text().slice(0, 900)));
luister(p);
await p.addInitScript(() => {
  window.requestAnimationFrame = (f) => {
    window.__f = f;
    return 1;
  };
  window.__stap = (n, blind) => {
    const { M } = window.__md,
      teken = M.teken;
    if (blind) M.teken = () => {};
    window.__t ??= performance.now() + 1e4;
    for (let i = 0; i < n; i++) window.__f?.((window.__t += 1000 / 60));
    M.teken = teken;
  };
  try {
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem('md_geluid', 'true');
  } catch {}
});
const stap = (n, blind = true) => p.evaluate(([n, b]) => __stap(n, b), [n, blind]),
  foto = async (n) => {
    // ook zonder foto's een keer tekenen: zo valt een kapotte shader op
    await stap(metBeeld ? 10 : 1, false);
    if (!metBeeld) return;
    await p.evaluate(() => __md.M.R.getContext().finish());
    const naam = path.join(WERK, `koeienstal_${mob ? 'mob_' : ''}${n}.jpg`);
    await p.screenshot({ path: naam, quality: 90, type: 'jpeg', timeout: 120000 });
  },
  zet = (l, r, k, h = 0) =>
    p.evaluate(
      ([x, z, k, h]) => {
        __md.S.zet(x, z, k);
        __md.S.hoogte = h;
      },
      [...naarDorp(l, r), KIJK - k, h],
    ),
  loop = async (n) => {
    await p.evaluate(() => (__md.S.t.v = 1));
    await stap(n);
    await p.evaluate(() => (__md.S.t.v = 0));
  },
  lees = () =>
    p.evaluate(() => ({
      binnen: __md.ST.binnen,
      zaal: !!__md.M.zaal,
      fase: __md.ST.K.fase,
      liter: __md.ST.K.liter,
      over: 16 - __md.ST.K.klaar,
      best: __md.ST.K.best,
      x: __md.S.x,
      z: __md.S.z,
      knop: document.querySelector('#k_stal').hidden ? null : document.querySelector('#k_stal span').textContent,
      meld: document.querySelector('#melding').textContent,
    })),
  druk = async () => {
    await (mob ? p.tap('#k_stal') : p.keyboard.press('e'));
    await stap(1);
  };
const [bx, bz] = naarDorp(-6, 0);
await p.goto(`${s.url}#${bx.toFixed(0)},${(-bz).toFixed(0)},${Math.round((-KIJK * 180) / Math.PI)}`);
await p.waitForFunction(() => window.__md, null, { timeout: 60000, polling: 100 });
await (mob ? p.tap('#loop') : p.click('#loop'));
await p.waitForTimeout(260);
await stap(2, false);
await p.waitForFunction(() => (__stap(1, true), __md.ST), null, { timeout: 240000, polling: 100 });
await zet(-5, 0, 0);
await stap(3);
assert.match((await lees()).meld, /melkstal/);
await foto('buiten');
await zet(-2.6, 0, 0);
await loop(75);
let q = await lees();
assert.ok(q.binnen && q.zaal, 'je komt niet binnen');
await stap(60);
await foto('binnen');
if (metBeeld) {
  await zet(13.7, 0, 0.25, 0.04);
  await foto('wachten');
}
/** ga voor een koe staan en druk op de knop */
const koe = async (kant, i, tekst) => {
  await zet(plekL(i), 0, (kant * Math.PI) / 2);
  await stap(2);
  assert.equal((await lees()).knop, tekst);
  await druk();
};
await koe(1, 0, 'Maak het uier schoon');
assert.match((await lees()).meld, /oranje/);
// het kaartje van de opdracht loopt vanzelf mee
assert.match(await p.evaluate(() => document.querySelector('#missie').innerText), /Melk de koeien|lamp/);
await koe(1, 0, 'Hang het melkstel eraan');
await stap(150);
await zet(5.6, -0.5, 1.1);
await foto('melken');
await zet(plekL(0) - 0.1, 0.1, Math.PI / 2 - 0.1, -0.05);
await foto('uier');
// en dan de rest; tussendoor een beeld van koeien die wisselen
let gewisseld = !metBeeld;
for (let n = 0; n < 160 && (q = await lees()).over; n++) {
  const k = await p.evaluate(() => {
    const k = __md.ST.K.koeien.find((k) => k.staat === 'vies' || k.staat === 'schoon');
    return k && [k.kant, k.i, k.staat];
  });
  if (k) await koe(k[0], k[1], k[2] === 'vies' ? 'Maak het uier schoon' : 'Hang het melkstel eraan');
  else await stap(60);
  if (gewisseld || !(await p.evaluate(() => __md.ST.K.koeien.some((k) => k.staat === 'gaat')))) continue;
  gewisseld = true;
  await stap(170);
  await zet(4.6, 0, 0.35, 0.06);
  await foto('wissel');
  await zet(13.6, 0, Math.PI, 0.08);
  await foto('terug');
}
await stap(900);
q = await lees();
assert.equal(q.fase, 'klaar');
assert.ok([190, 230, 270].includes(await p.evaluate(() => __md.PR.geld)), 'melken levert niets op');
assert.ok(q.best > 10 && q.liter > 170, `${q.best} seconden, ${q.liter} liter`);
assert.equal(Number(await p.evaluate(() => localStorage.getItem('md_melkstal'))), q.best);
await zet(TAP[0] + 0.5, TAP[1] + 0.7, -Math.PI / 2 - 0.9);
await stap(2);
await foto('tank');
assert.equal((await lees()).knop, 'Tap een glas melk');
await druk();
assert.match((await lees()).meld, /melksnor/);
await zet(KAST[0] - 0.7, KAST[1] + 0.2, 0);
await stap(2);
assert.equal((await lees()).knop, 'Nieuwe melkronde');
await druk();
assert.equal((await lees()).over, KOEIEN);
// zelf weer naar buiten lopen
await zet(1.6, 0, Math.PI);
await loop(110);
q = await lees();
assert.ok(!q.binnen && !q.zaal && !q.knop && naarStal(q.x, q.z)[0] < -1, 'je komt niet buiten');
// weer naar binnen, en dan met de kaart weg
await zet(-2.6, 0, 0);
await loop(75);
assert.ok((await lees()).binnen);
await (mob ? p.tap('#k_kaart') : p.keyboard.press('m'));
await p.locator('#plekken button').nth(1).click();
await p.waitForFunction(() => !__md.ST.binnen, null, { timeout: 5000, polling: 50 });
await stap(3);
q = await lees();
assert.ok(!q.zaal && !q.knop && Math.hypot(...naarStal(q.x, q.z)) > 40, 'de kaart brengt je niet weg');
assert.deepEqual(fouten, []);
console.log('goed');
await b.close();
s.stop();
