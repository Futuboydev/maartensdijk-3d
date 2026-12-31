// Landhuis Eyckenstein van binnen: kom je overal waar je hoort te komen en nergens anders, klopt de speurtocht, en lukt het als
// bezoeker: naar binnen, de trap op, de klok, het rode boek, de schat, en een wijsje op de vleugel.
//   node test/landgoed.mjs          MOB=1 node test/landgoed.mjs          REKEN=1 alleen het rekenwerk
//   node test/landgoed.mjs beeld    met plaatjes in werk/landgoed_*.jpg
import assert from 'node:assert/strict';
import path from 'path';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { DEUR, HAL, KIJK, Landgoed, MEUBELS, naarDorp, naarHuis, PLEK, trap, vastIn } from '../src/landgoed.js';

{
  const [l, r] = naarHuis(...naarDorp(3, -2));
  assert.ok(Math.abs(l - 3) < 1e-9 && Math.abs(r + 2) < 1e-9, 'heen en terug klopt niet');
  // rechts is ook echt rechts als je naar binnen kijkt
  const [x, z] = naarDorp(0, 1);
  assert.ok((x - DEUR.x) * Math.cos(KIJK) - (z - DEUR.z) * Math.sin(KIJK) > 0.99, 'links en rechts zijn omgedraaid');
  // of je buiten tot de deur komt, staat in test/landhuizen.mjs
}
/** alle plekken waar je met een lijf van 27 centimeter komt: diep, rechts en hoogte */
function bereik(open) {
  const S = 0.1,
    k = (i, j, h) => `${i},${j},${h > 1.8 ? 1 : 0}`,
    rij = [[12, 0, 0]],
    gezien = new Map([[k(12, 0, 0), 0]]);
  const past = (l, r, h) => {
    for (let q = 0; q < 8; q++)
      if (vastIn(l + 0.27 * Math.cos(q * 0.7854), r + 0.27 * Math.sin(q * 0.7854), h, open)) return false;
    return !vastIn(l, r, h, open);
  };
  for (let n = 0; n < rij.length; n++) {
    const [i, j, h] = rij[n];
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const [l, r] = [(i + a) * S, (j + b) * S];
      if (l < 0.3 || !past(l, r, h)) continue;
      const t = trap(l, r),
        nu = t !== undefined && Math.abs(t - h) < 0.8 ? t : h > HAL.op / 2 ? HAL.op : 0;
      assert.ok(Math.abs(nu - h) < 0.35, `een sprong van ${(nu - h).toFixed(2)} meter op ${l}, ${r}`);
      if (gezien.has(k(i + a, j + b, nu))) continue;
      gezien.set(k(i + a, j + b, nu), nu);
      rij.push([i + a, j + b, nu]);
    }
  }
  return (l, r, boven) => gezien.has(k(Math.round(l / S), Math.round(r / S), boven ? 3 : 0));
}
{
  const dicht = bereik(false),
    open = bereik(true);
  /** kun je dicht genoeg bij iets komen om de knop te krijgen */
  const bij = (kan, [l, r, ver, op]) => {
    for (let a = -ver; a <= ver; a += 0.1)
      for (let b = -ver; b <= ver; b += 0.1) if (Math.hypot(a, b) < ver && kan(l + a, r + b, op)) return true;
  };
  for (const [wat, plek] of Object.entries(PLEK)) {
    assert.ok(bij(open, plek), `${wat} is niet te bereiken`);
    if (wat !== 'kist') assert.ok(bij(dicht, plek), `${wat} is niet te bereiken als de kast dicht is`);
  }
  assert.ok(open(9, 7.8) && !dicht(9, 7.8), 'de geheime kamer is niet geheim');
  // de hele galerij rond, en niet door de balustrade
  for (const [l, r] of [
    [0.9, 0],
    [6, 2.7],
    [6, -2.7],
    [11.6, 0],
  ])
    assert.ok(open(l, r, true), `je komt niet op de galerij bij ${l}, ${r}`);
  for (const [l, r] of [
    [3, 0],
    [6, 1.4],
    [3, -5],
  ])
    assert.ok(!open(l, r, true), `je zweeft boven ${l}, ${r}`);
  for (const [n, [a, b, c, d]] of Object.entries(MEUBELS))
    assert.ok(!open((a + b) / 2, (c + d) / 2), `je loopt door ${n} heen`);
  assert.ok(open(11.6, 0) && open(8, 2) && open(8, -2), 'onder de galerij kun je niet lopen');
}
{
  const K = new Landgoed(),
    sta = (l, r) => {
      const [x, z] = naarDorp(l, r);
      return { x, z, vx: 0, vz: 0 };
    },
    bij = (w) => sta(...PLEK[w]);
  K.binnen = true;
  const druk = (w) => {
    K.h = PLEK[w][3] ? HAL.op : 0;
    const s = bij(w);
    K.tik(0.01, s);
    return K.doe(s.x, s.z);
  };
  assert.equal(druk('boek'), 'dicht', 'de kast gaat zonder sleutel open');
  K.begin();
  K.binnen = true;
  assert.equal(druk('brief'), 'brief');
  assert.equal(K.stap, 1);
  K.h = 0;
  assert.equal(K.kan(...Object.values(sta(...PLEK.klok)).slice(0, 2)), null, 'je windt de klok van beneden op');
  assert.equal(druk('klok'), 'klok');
  let slag = 0;
  for (let i = 0; i < 400; i++) slag += K.tik(1 / 60, bij('klok')).filter((w) => w === 'slag').length;
  assert.equal(slag, 3);
  assert.equal(K.kan(bij('klok').x, bij('klok').z), null);
  assert.equal(druk('boek'), 'boek');
  const uit = [];
  for (let i = 0; i < 200; i++) uit.push(...K.tik(1 / 60, bij('boek')));
  assert.deepEqual(uit, ['kast']);
  assert.equal(druk('kist'), 'kist');
  assert.equal(K.stap, 4);
  assert.equal(druk('vleugel'), 'vleugel');
  assert.equal(druk('haard'), 'haard');
}
console.log('rekenen goed');
if (process.env.REKEN) process.exit();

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
    const naam = path.join(WERK, `landgoed_${mob ? 'mob_' : ''}${n}.jpg`);
    await p.screenshot({ path: naam, quality: 90, type: 'jpeg', timeout: 120000 });
  },
  zet = (l, r, k, h = 0, hoog = 0) =>
    p.evaluate(
      ([x, z, k, h, hoog]) => {
        // eerst de verdieping: daar hangt van af waar je mag staan
        if (__md.LG.K.binnen) __md.LG.K.h = hoog;
        __md.S.zet(x, z, k);
        __md.S.hoogte = h;
      },
      [...naarDorp(l, r), KIJK - k, h, hoog],
    ),
  loop = async (n) => {
    await p.evaluate(() => (__md.S.t.v = 1));
    await stap(n);
    await p.evaluate(() => (__md.S.t.v = 0));
  },
  lees = () =>
    p.evaluate(() => ({
      binnen: __md.LG.binnen,
      zaal: !!__md.M.zaal,
      h: __md.LG.K.h,
      stap: __md.LG.K.stap,
      open: __md.LG.K.open,
      geld: __md.PR.geld,
      x: __md.S.x,
      z: __md.S.z,
      knop: document.querySelector('#k_landgoed').hidden
        ? null
        : document.querySelector('#k_landgoed span').textContent,
      meld: document.querySelector('#melding').textContent,
    })),
  druk = async () => {
    await (mob ? p.tap('#k_landgoed') : p.keyboard.press('e'));
    await stap(1);
  };
const [bx, bz] = naarDorp(-6, 0);
await p.goto(`${s.url}#${bx.toFixed(0)},${(-bz).toFixed(0)},17`);
await p.waitForFunction(() => window.__md, null, { timeout: 60000, polling: 100 });
await (mob ? p.tap('#loop') : p.click('#loop'));
await p.waitForTimeout(260);
await stap(2, false);
await p.waitForFunction(() => (__stap(1, true), __md.LG && __md.M.landhuis), null, { timeout: 240000, polling: 100 });
// zelf over het bordes naar de deur lopen
await zet(-4, 0, 0);
await stap(3);
assert.match((await lees()).meld, /landhuis/);
await loop(170);
let q = await lees();
assert.ok(q.binnen && q.zaal, 'je komt niet binnen');
await stap(60);
await foto('hal');
if (process.argv.includes('alles')) {
  for (const [n, ...plek] of [
    ['hal2', 2.2, 2.6, -0.5, 0.12],
    ['deur', 4.6, 0.3, Math.PI, 0.1],
    ['salon', 1, -4, -1.15, -0.05],
    ['salon2', 6.9, -9.4, 2.35, -0.05],
    ['haard', 3.8, -7.9, -Math.PI / 2, -0.12],
    ['bieb', 0.9, 4, 0.85, -0.02],
    ['bieb2', 6.7, 9.2, -2.4, -0.05],
    ['onder', 9.5, 2.6, -2.6, 0.05],
    ['boven', 0.8, -0.9, 0.06, -0.2, HAL.op],
    ['boven2', 11.6, -0.9, 2.95, -0.18, HAL.op],
    ['galerij', 2, 2.65, 0.04, -0.02, HAL.op],
  ]) {
    await zet(...plek);
    await foto(n);
  }
}
/** ga ergens staan en druk op de knop */
const doe = async (wat, tekst, k, h = -0.2) => {
  const [l, r, , boven] = PLEK[wat];
  await zet(l, r, k, h, boven ? HAL.op : 0);
  await stap(2);
  assert.equal((await lees()).knop, tekst);
  await foto('knop_' + wat);
  await druk();
};
await doe('boek', 'Trek aan het rode boek', 0);
assert.match((await lees()).meld, /slot/, 'zonder sleutel zegt hij niets');
assert.equal((await lees()).stap, 0);
await doe('brief', 'Lees de brief', 0, -0.9);
assert.match((await lees()).meld, /klok/);
// zelf de trap op
await zet(4.6, 0, 0);
await loop(190);
q = await lees();
assert.ok(Math.abs(q.h - HAL.op) < 0.01, `na de trap sta je op ${q.h.toFixed(2)} meter`);
await foto('trap');
await doe('klok', 'Wind de klok op', 0, 0.05);
await stap(300);
await foto('klok');
await doe('boek', 'Trek aan het rode boek', 0);
await stap(80);
await foto('kast');
await stap(120);
q = await lees();
assert.ok(q.open === 1 && /geheime/.test(q.meld), q.meld);
const { geld } = q;
// door de opening naar de kist lopen
await zet(6.9, PLEK.kist[1], 0, -0.1);
await foto('open');
await loop(60);
q = await lees();
assert.ok(naarHuis(q.x, q.z)[0] > 8.4, 'je komt niet in de geheime kamer');
await doe('kist', 'Open de kist', 0, -0.6);
await stap(110);
await foto('schat');
q = await lees();
assert.equal(q.stap, 4);
assert.equal(q.geld - geld, 250, 'de schat levert niets op');
await doe('haard', 'Pook het vuur op', -Math.PI / 2);
await stap(40);
await foto('vuur');
// een wijsje op de vleugel
await doe('vleugel', 'Speel op de vleugel', 0);
await stap(2);
q = await p.evaluate(() => ({
  open: __md.OS.open,
  kerk: !document.querySelector('#orgel .registers').hidden,
  knop: document.querySelector('#k_landgoed').hidden,
}));
assert.deepEqual(q, { open: true, kerk: false, knop: true });
await foto('vleugel');
if (mob) await p.tap('#orgel .klavier button >> nth=0');
else await p.keyboard.press('q');
await stap(3);
await (mob ? p.tap('#orgel .af') : p.keyboard.press('Escape'));
await stap(2);
assert.equal(await p.evaluate(() => __md.OS.open), false);
// zelf weer naar buiten, en dan ligt de schat er nog maar krijg je hem niet nog eens
await zet(1.5, 0, Math.PI);
await loop(110);
q = await lees();
assert.ok(!q.binnen && !q.zaal && !q.knop && naarHuis(q.x, q.z)[0] < -0.9, 'je komt niet buiten');
await zet(-2.4, 0, 0);
await loop(110);
assert.ok((await lees()).binnen, 'de tweede keer kom je er niet in');
await p.evaluate(() => Object.assign(__md.LG.K, { kast: true, open: 1 }));
const eerst = (await lees()).geld;
await doe('kist', 'Open de kist', 0, -0.6);
q = await lees();
assert.ok(q.geld === eerst && /al gevonden/.test(q.meld), q.meld);
// met de kaart weg
await (mob ? p.tap('#k_kaart') : p.keyboard.press('m'));
await p.locator('#plekken button').nth(1).click();
await p.waitForFunction(() => !__md.LG.binnen, null, { timeout: 5000, polling: 50 });
await stap(3);
q = await lees();
assert.ok(!q.zaal && !q.knop && Math.hypot(...naarHuis(q.x, q.z)) > 40, 'de kaart brengt je niet weg');
assert.deepEqual(fouten, []);
console.log('goed');
await b.close();
s.stop();
