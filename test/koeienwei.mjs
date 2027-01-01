// Haalt als bezoeker de koeien uit de wei en geeft de kalfjes melk, met de twee opdrachten uit het menu.
// Met beeld erachter komen er plaatjes in werk/koeienwei_*.jpg.
//   node test/koeienwei.mjs            laptop
//   MOB=1 node test/koeienwei.mjs      telefoon
//   REKEN=1 node test/koeienwei.mjs    alleen rekenen, zonder browser
import path from 'path';
import assert from 'node:assert/strict';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { dorp } from './dorp.mjs';
import { HOUDER, IGLO, IGLOS, Kalfjes, KAR } from '../src/kalfjes.js';
import { AANTAL, Kudde, START, WEI } from '../src/kudde.js';
import { VEE } from '../src/progressie.js';

/** loopt met v meter per seconde om de kudde heen en dan erachter; geeft het einde van de ronde */
function drijf(K, v, vast, zie = () => {}) {
  let { x, z } = START,
    om = true;
  for (let t = 0; t < 400; t += 1 / 30) {
    const W = K.inWei,
      a = K.achter;
    if (a) {
      const west = Math.min(...W.map((k) => k.x)),
        noord = Math.min(...W.map((k) => k.z));
      if (x > west + 4 && W.every((k) => x > k.x - 2)) om = true;
      let g = [a.x, a.z];
      if (om) {
        g = z > noord - 9 && x > west - 3 ? [x - 1, noord - 11] : [west - 4, Math.min(z, noord - 10)];
        if (x < west - 3) om = false;
      }
      const ver = Math.hypot(g[0] - x, g[1] - z);
      if (ver > 0.3) {
        x += (((g[0] - x) / ver) * v) / 30;
        z += (((g[1] - z) / ver) * v) / 30;
      }
    }
    for (const w of K.tik(1 / 30, x, z, true)) if (w !== 'binnen') return w;
    for (const k of K.koeien)
      if (!k.binnen) assert.ok(!vast(k.x, k.z), `een koe loopt ergens doorheen: ${k.x}, ${k.z}`);
    zie(t);
  }
  return null;
}
// ---- rekenen ----
{
  const M = dorp(),
    vast = (x, z) => M.vast(x, z, 0) || Kalfjes.raak(x, z);
  // alles staat vrij: de hokken, de kar en het stuk ervoor
  for (const p of IGLOS)
    for (const a of [-IGLO.half, 0, IGLO.half])
      for (const b of [-IGLO.achter, 0, IGLO.hek, IGLO.hek + 1.5])
        assert.ok(!M.vast(p.x + a, p.z + b, 0), `hok bij ${p.x} staat ergens in`);
  for (const a of [-0.9, 0.9]) for (const b of [-0.5, 0.5, 1.5]) assert.ok(!M.vast(KAR.x + a, KAR.z + b, 0), 'de kar');
  assert.ok(Kalfjes.raak(KAR.x, KAR.z) && Kalfjes.raak(IGLOS[2].x, IGLOS[2].z) && !vast(START.x, START.z));
  // rustig, gewoon en vlot drijven: alle koeien komen binnen
  const sterren = [2, 3, 4.5].map((v) => {
    const K = new Kudde(vast),
      dicht = { n: 0 };
    for (const k of K.koeien)
      assert.ok(!vast(k.x, k.z) && k.x > WEI.x0 && k.x < WEI.x1, 'een koe begint buiten de wei');
    const uit = drijf(K, v, vast, () => {
      for (const a of K.koeien)
        for (const b of K.koeien)
          if (a !== b && !a.binnen && !b.binnen && Math.hypot(a.x - b.x, a.z - b.z) < 0.5) dicht.n++;
    });
    assert.ok(uit, `niet alle koeien komen binnen met ${v} m/s: nog ${K.over}`);
    assert.ok(dicht.n < 60, `koeien door elkaar: ${dicht.n}`);
    console.log(`drijven met ${v} m/s: ${K.tijd.toFixed(0)} s, ${uit[1]} sterren`);
    return uit[1];
  });
  assert.ok(sterren[2] === 3 && sterren[0] < 3, 'de sterren kloppen niet');
  // wie ver weg staat jaagt niets op, en zonder opdracht blijven ze in de wei
  const K = new Kudde(vast),
    was = JSON.stringify(K.koeien.map((k) => [k.x, k.z]));
  for (let i = 0; i < 300; i++) K.tik(1 / 30, 0, 0, true);
  assert.equal(JSON.stringify(K.koeien.map((k) => [k.x, k.z])), was);
  for (let i = 0; i < 3000; i++) K.tik(1 / 30, K.achter.x, K.achter.z, false);
  assert.ok(K.over === AANTAL && K.tijd === 0 && K.koeien.every((k) => k.x < WEI.x1));

  // de kalfjes: vlot en traag
  for (const [v, min] of [
    [4, 3],
    [0.6, 1],
  ]) {
    const L = new Kalfjes();
    let { x, z } = { x: KAR.x, z: KAR.z + 1.5 },
      uit;
    for (let t = 0; t < 300 && !uit; t += 1 / 30) {
      const [, naar] = L.taak(x, z);
      if (L.kan(x, z)) L.doe(x, z);
      else if (naar) {
        const d = Math.hypot(naar.x - x, naar.z + 1 - z) || 1;
        x += (((naar.x - x) / d) * v) / 30;
        z += (((naar.z + 1 - z) / d) * v) / 30;
      }
      uit = L.tik(1 / 30).find((w) => w[0] === 'klaar');
    }
    assert.equal(uit?.[1], min, `kalfjes met ${v} m/s in ${L.tijd.toFixed(0)} s`);
    assert.ok(!L.over && !L.kan(KAR.x, KAR.z + 1), 'alle kalfjes zijn vol');
  }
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
    const naam = path.join(WERK, `koeienwei_${mob ? 'mob_' : ''}${n}.jpg`);
    await p.screenshot({ path: naam, quality: 90, type: 'jpeg', timeout: 120000 });
  },
  zet = (x, z, k, h = 0) =>
    p.evaluate(
      ([x, z, k, h]) => {
        __md.S.zet(x, z, k);
        __md.S.hoogte = h;
      },
      [x, z, k, h],
    ),
  lees = () =>
    p.evaluate(() => ({
      koeien: __md.KE.kudde.over,
      kalfjes: __md.KE.kalfjes.over,
      geld: __md.PR.geld,
      x: __md.S.x,
      z: __md.S.z,
      kaart: document.querySelector('#missie').innerText,
      knop: document.querySelector('#k_kalf').hidden ? null : document.querySelector('#k_kalf span').textContent,
      meld: document.querySelector('#melding').textContent,
    })),
  druk = async () => {
    await (mob ? p.tap('#k_kalf') : p.keyboard.press('e'));
    await stap(1);
  },
  kies = async (id) => {
    await p.evaluate((id) => (__md.MI.volg(id), __md.MI.begin(id)), id);
    // je springt er met een korte overgang heen
    await p.waitForTimeout(1000);
    await stap(20);
  };
await p.goto(`${s.url}#-25,112,0`);
await p.waitForFunction(() => window.__md, null, { timeout: 60000, polling: 100 });
await (mob ? p.tap('#loop') : p.click('#loop'));
await p.waitForTimeout(260);
await stap(2, false);
await p.waitForFunction(() => (__stap(1, true), __md.KE && __md.MI), null, { timeout: 90000, polling: 100 });
// het beeld komt er pas bij het tekenen
await p.waitForFunction(() => (__stap(1, false), __md.KE.beeld), null, { timeout: 60000, polling: 200 });

await kies('kalfjes');
let q = await lees();
assert.ok(Math.hypot(q.x - KAR.x, q.z - KAR.z) < 8, 'je begint niet bij de melkkar');
assert.match(q.kaart, /melkkar/);
await foto('begin');
for (let n = 0; n < 12 && (q = await lees()).kalfjes; n++) {
  const naar = await p.evaluate(() => __md.KE.kalfjes.taak(__md.S.x, __md.S.z)[1]);
  if (!naar) {
    await stap(60);
    continue;
  }
  const kar = Math.hypot(naar.x - KAR.x, naar.z - KAR.z) < 0.1;
  await zet(naar.x + 0.3, naar.z + 1.1, 0.2, -0.2);
  await stap(2);
  assert.equal((await lees()).knop, kar ? 'Vul twee flessen melk' : 'Geef het kalfje melk');
  await druk();
  if (n === 0) await foto('kar');
  if (n === 1) {
    await stap(40);
    await foto('drinkt');
  }
}
await stap(520);
q = await lees();
assert.ok(q.kalfjes === 0 && !q.knop, `nog ${q.kalfjes} kalfjes met honger`);
// drie sterren, en iets extra's omdat het de eerste keer is
assert.equal(q.geld, 150 + 3 * VEE);
assert.match(q.kaart, /Klaar/);

await kies('ophalen');
q = await lees();
assert.ok(Math.hypot(q.x - START.x, q.z - START.z) < 2, 'je begint niet bij de wei');
assert.match(q.kaart, /Nog 8/);
await zet(-52, -113, 1.57, -0.05);
await foto('wei');
// steeds achter de achterste koe gaan staan
for (let n = 0; n < 200 && (q = await lees()).koeien; n++) {
  const a = await p.evaluate(() => __md.KE.kudde.achter);
  if (a) await zet(a.x, a.z, -1.6, -0.08);
  await stap(45);
  if (n === 14) await foto('drijven');
  if (metBeeld && n === 30) {
    await zet(-30, -106, 0.9, -0.05);
    await foto('erf');
  }
}
await stap(40);
q = await lees();
assert.equal(q.koeien, 0, 'niet alle koeien zijn binnen');
assert.ok([4, 5, 6].map((n) => 300 + n * VEE).includes(q.geld), `geld ${q.geld}`);
assert.match(q.meld, /koeien zijn binnen/);
// wie opnieuw kiest heeft de koeien weer in de wei
await kies('ophalen');
assert.equal((await lees()).koeien, AANTAL);
// door een hok lopen kan niet
await zet(IGLOS[2].x, IGLOS[2].z + HOUDER + 1.2, 0);
await p.evaluate(() => (__md.S.t.v = 1));
await stap(120);
await p.evaluate(() => (__md.S.t.v = 0));
assert.ok((await lees()).z > IGLOS[2].z + IGLO.hek - 0.1, 'je loopt door het hek');
assert.deepEqual(fouten, []);
console.log('goed');
await b.close();
s.stop();
