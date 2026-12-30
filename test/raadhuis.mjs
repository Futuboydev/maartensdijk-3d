// Loopt als bezoeker het oude raadhuis in, trouwt twee bruidsparen, zoekt de ring die wegrolt en loopt weer naar buiten.
// Met beeld erachter komen er plaatjes in werk/raadhuis_*.jpg.
//   node test/raadhuis.mjs            laptop
//   MOB=1 node test/raadhuis.mjs      telefoon
import path from 'path';
import assert from 'node:assert/strict';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { dorp } from './dorp.mjs';
import {
  DEUR,
  KETEN,
  KIJK,
  KOORD,
  MEUBELS,
  naarDorp,
  naarZaal,
  Raadhuis,
  RINGPLEK,
  STOELEN,
  TAFEL,
  vastIn,
} from '../src/raadhuis.js';

const naar = (l, r) => {
  const [x, z] = naarDorp(l, r);
  return { x, z, kijk: KIJK, vx: 0, vz: 0 };
};
// ---- rekenen, zonder browser ----
{
  const [l, r] = naarZaal(...naarDorp(7, -1));
  assert.ok(Math.hypot(l - 7, r + 1) < 1e-3);
  assert.ok(Math.abs(-Math.sin(KIJK) - DEUR.u[0]) < 1e-3);
  for (const [n, [a, b, c, d]] of Object.entries(MEUBELS)) assert.ok(vastIn((a + b) / 2, (c + d) / 2), n);
  for (const s of STOELEN) assert.ok(vastIn(s.l, s.r), `je loopt door de stoel op ${s.l}, ${s.r}`);
  for (let l = -0.5; l < 9.4; l += 0.1) assert.ok(!vastIn(l, 0), `vast op ${l}`);
  // je kunt overal bij, zonder door iets heen te lopen
  const vak = 0.15,
    gezien = new Set(),
    rij = [[1.2, 0]];
  while (rij.length) {
    const [a, b] = rij.pop(),
      s = `${Math.round(a / vak)},${Math.round(b / vak)}`;
    if (gezien.has(s) || a < 0.3 || vastIn(a, b)) continue;
    gezien.add(s);
    rij.push([a + vak, b], [a - vak, b], [a, b + vak], [a, b - vak]);
  }
  const plekken = { KETEN, KOORD, TAFEL, ...Object.fromEntries(RINGPLEK.map((q, i) => [`ring ${i}`, [...q, 0.9]])) };
  for (const [n, [a, b, d]] of Object.entries(plekken))
    assert.ok(
      [...gezien].some((s) => Math.hypot(...s.split(',').map((e, i) => e * vak - (i ? b : a))) < d - 0.4),
      `je kunt niet bij: ${n}`,
    );
  // twaalf bruidsparen achter elkaar, door een vlotte speler
  const K = new Raadhuis(),
    tel = {},
    achter = naar(...TAFEL.slice(0, 2)),
    // wachten tot het weer jouw beurt is; niemand springt
    verder = (klaar) => {
      for (let t = 0; t < 30; t += 1 / 60) {
        const was = K.paar.map((p) => [p.l, p.r]);
        for (const w of K.tik(1 / 60, achter)) tel[w] = (tel[w] || 0) + 1;
        K.paar.forEach((p, i) => assert.ok(Math.hypot(p.l - was[i][0], p.r - was[i][1]) < 0.05, 'iemand springt'));
        if (klaar()) return;
      }
      assert.fail(`blijft hangen bij ${K.fase} ${K.bezig}`);
    };
  assert.equal(K.kan(naar(...KETEN)), null, 'buiten valt er niets te trouwen');
  K.binnen = true;
  assert.equal(K.kan(naar(...KOORD)), null, 'zonder ambtsketen geen bel');
  assert.equal(K.doe(naar(KETEN[0] - 0.9, KETEN[1])), 'keten');
  assert.equal(K.doe(achter), 'stil');
  for (let n = 0; n < 12; n++) {
    assert.equal(K.doe(naar(KOORD[0] - 0.4, KOORD[1])), 'bel');
    assert.equal(K.nummer, n);
    verder(() => K.fase === 'ja');
    assert.equal(K.kan(naar(5, 0)), null, 'trouwen doe je achter de tafel');
    for (const wat of ['ja', 'ja2']) {
      assert.equal(K.doe(achter), wat);
      assert.equal(K.doe(achter), null, 'twee keer drukken telt niet');
      verder(() => !K.bezig);
    }
    const wat = K.doe(achter);
    assert.equal(wat, n % 2 ? 'valt' : 'ringen');
    verder(() => !K.bezig);
    if (n % 2) {
      const q = RINGPLEK[(n >> 1) % RINGPLEK.length];
      assert.equal(K.kan(achter), Math.hypot(q[0] - TAFEL[0], q[1]) < 1.1 ? 'raap' : null);
      assert.ok(Math.hypot(K.ring.l - q[0], K.ring.r - q[1]) < 0.01, 'de ring ligt op de verkeerde plek');
      assert.equal(K.doe(naar(q[0], q[1])), 'raap');
      assert.equal(K.doe(achter), 'ringen');
      verder(() => !K.bezig);
    }
    for (const wat of ['hamer', 'akte']) {
      assert.equal(K.doe(achter), wat);
      verder(() => !K.bezig);
    }
    assert.equal(K.nummer, n, 'het paar verkleedt zich onder het weglopen');
    verder(() => K.fase === 'leeg');
    assert.equal(K.keer, n + 1);
  }
  assert.ok(tel.staan === 12 && tel.zegja === 24 && tel.zoek === 6 && tel.weg === 12, JSON.stringify(tel));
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
    const naam = path.join(WERK, `raadhuis_${mob ? 'mob_' : ''}${n}.jpg`);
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
      binnen: __md.RH.binnen,
      zaal: !!__md.M.zaal,
      fase: __md.RH.K.fase,
      bezig: __md.RH.K.bezig,
      keer: __md.RH.K.keer,
      ring: __md.RH.K.ring && [__md.RH.K.ring.l, __md.RH.K.ring.r],
      x: __md.S.x,
      z: __md.S.z,
      knop: document.querySelector('#k_raadhuis').hidden
        ? null
        : document.querySelector('#k_raadhuis span').textContent,
      meld: document.querySelector('#melding').textContent,
    })),
  druk = async () => {
    await (mob ? p.tap('#k_raadhuis') : p.keyboard.press('e'));
    await stap(1);
  };
const [bx, bz] = naarDorp(-6, 0);
await p.goto(`${s.url}#${bx.toFixed(0)},${(-bz).toFixed(0)},66`);
await p.waitForFunction(() => window.__md, null, { timeout: 60000, polling: 100 });
await (mob ? p.tap('#loop') : p.click('#loop'));
await p.waitForTimeout(260);
await stap(2, false);
await p.waitForFunction(() => (__stap(1, true), __md.RH), null, { timeout: 240000, polling: 100 });
await zet(-4, 0, 0);
await stap(3);
assert.match((await lees()).meld, /raadhuis/);
await p.waitForFunction(() => __md.RH.beeld, null, { timeout: 60000, polling: 100 });
await zet(-2.4, 0, 0);
await loop(75);
let q = await lees();
assert.ok(q.binnen && q.zaal, 'je komt niet binnen');
await stap(60);
await foto('binnen');
if (metBeeld) {
  await zet(8.7, 3.2, Math.PI + 0.55, -0.05);
  await foto('zaal');
  await zet(8.9, 0.4, -2.15, 0);
  await foto('haard');
}
/** ga ergens staan en druk op de knop */
const doe = async (l, r, tekst, k = Math.PI) => {
  await zet(l, r, k, -0.12);
  await stap(2);
  assert.equal((await lees()).knop, tekst);
  await druk();
};
if (metBeeld) {
  await zet(11.9, 2.45, 0.8, -0.45);
  await foto('keten');
}
await doe(KETEN[0] - 1.1, KETEN[1], 'Doe de ambtsketen om', 0);
/** een hele trouwerij */
const trouw = async (beeld) => {
  const beeldje = async (n) => beeld && (await foto(n));
  await doe(KOORD[0] - 0.7, KOORD[1], 'Luid de bel', 0);
  await stap(300);
  await zet(TAFEL[0], 0, Math.PI, -0.05);
  await beeldje('komt');
  await stap(400);
  assert.equal((await lees()).fase, 'ja');
  await doe(TAFEL[0], 0, 'Vraag het ja-woord');
  await stap(85);
  await beeldje('ja');
  await stap(80);
  await doe(TAFEL[0], 0, 'Vraag het de ander ook');
  await stap(165);
  await doe(TAFEL[0], 0, 'Laat ze de ringen geven');
  if ((await lees()).bezig === 'valt') {
    await stap(200);
    const { ring } = await lees();
    if (metBeeld) {
      await zet(ring[0] - 1.6, ring[1] * 0.7, 0.55, -0.6);
      await foto('zoek');
    }
    await doe(ring[0] - 0.3, ring[1], 'Raap de ring op');
    await doe(TAFEL[0], 0, 'Laat ze de ringen geven');
  }
  await stap(60);
  await beeldje('ringen');
  await stap(210);
  await doe(TAFEL[0], 0, 'Sla met de hamer');
  if (beeld && metBeeld) {
    await zet(TAFEL[0], 0.1, Math.PI - 0.3, -0.6);
    await foto('hamer');
    await zet(TAFEL[0], 0, Math.PI, -0.05);
  }
  await stap(100);
  await beeldje('getrouwd');
  await stap(110);
  await doe(TAFEL[0], 0, 'Laat ze de akte tekenen');
  await zet(TAFEL[0], 0, Math.PI, -0.6);
  await stap(40);
  await beeldje('akte');
  await zet(TAFEL[0], 0, Math.PI, -0.05);
  await stap(190);
  await beeldje('weg');
  await stap(800);
};
await trouw(true);
q = await lees();
assert.ok(q.fase === 'leeg' && q.keer === 1, `${q.fase}, ${q.keer} getrouwd`);
await trouw(false);
assert.equal((await lees()).keer, 2);
assert.equal(await p.evaluate(() => localStorage.getItem('md_bruidsparen')), '2');
if (metBeeld) {
  await doe(KOORD[0] - 0.7, KOORD[1], 'Luid de bel', 0);
  await stap(700);
  await zet(TAFEL[0], 0, Math.PI, -0.05);
  await foto('derde');
}
// zelf weer naar buiten lopen
await zet(1.5, 0, Math.PI);
await loop(110);
q = await lees();
assert.ok(!q.binnen && !q.zaal && !q.knop && naarZaal(q.x, q.z)[0] < -0.9, 'je komt niet buiten');
// weer naar binnen, en dan met de kaart weg
await zet(-2.4, 0, 0);
await loop(75);
assert.ok((await lees()).binnen);
await (mob ? p.tap('#k_kaart') : p.keyboard.press('m'));
await p.locator('#plekken button').nth(1).click();
await p.waitForFunction(() => !__md.RH.binnen, null, { timeout: 5000, polling: 50 });
await stap(3);
q = await lees();
assert.ok(!q.zaal && !q.knop && Math.hypot(...naarZaal(q.x, q.z)) > 40, 'de kaart brengt je niet weg');
assert.deepEqual(fouten, []);
console.log('goed');
await b.close();
s.stop();
