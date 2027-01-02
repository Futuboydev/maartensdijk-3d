// De opraapwagen: raapt hij de rij helemaal op, loopt hij vol, past hij tussen de wanden van de kuilplaat en ligt daarna precies
// die lading op de kuil? Eerst alleen rekenen, met alle trekkers en trage beelden. Daarna als bezoeker, met MOB=1 op een telefoon.
// Met beeld erachter komen er beelden in werk/opraap_*.jpg.
//   node test/opraapwagen.mjs          MOB=1 node test/opraapwagen.mjs beeld          REKEN=1 node test/opraapwagen.mjs
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { TREKKERS } from '../src/trekkerkeuze.js';
import { Boer, VORMEN } from '../src/boer.js';
import { naar, uit } from '../src/erf.js';
import { Gastwerktuigen, werktuigStand } from '../src/gastwerktuig.js';
import { Kuilplaat, losplek, PLAAT, VAK, wand } from '../src/kuilplaat.js';
import { Land, RIJ } from '../src/land.js';
import { Opraapwagen } from '../src/opraapwagen.js';
import { Rijdek } from '../src/rijdek.js';
import { keurLand } from '../src/samenland.js';
import { laadModel } from '../src/voertuig.js';
import { dorp, json } from './dorp.mjs';

const hoekje = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  dek = new Rijdek(json('a27.json').stroken, [-9e4, -9e4, 9e4, 9e4], () => false),
  M0 = dorp(),
  [mens, model] = await Promise.all(['leven', 'opraapwagen'].map((n) => laadModel(M0.L, n)));
// licht genoeg: niet zwaarder dan de gele kipper
const zwaar = Object.entries(json('opraapwagen.json').delen).reduce(
  (n, [d, v]) => n + (v[1] / 3) * (d === 'karwiel' ? 4 : 1),
  0,
);
assert.ok(zwaar < 17500, 'te zwaar: ' + zwaar);

for (const vorm of TREKKERS)
  for (const dt of vorm === 'klein' ? [1 / 60, 0.2] : [1 / 30]) {
    const M = dorp(),
      land = new Land(),
      gezegd = [],
      v = new Boer(M, await laadModel(M0.L, VORMEN[vorm].model), mens, vorm),
      W = new Opraapwagen(M, model, model, land, { zeg: (w) => gezegd.push(w) }),
      K = (M.kuilplaat = new Kuilplaat()),
      langs = Math.atan2(-land.langs[0], -land.langs[1]),
      tik = () => {
        v.tik(dt);
        W.tik(dt);
        K.tik(dt);
      };
    M.dek = dek;
    M.muurBij = wand;
    M.leven.push(W);
    K.wagens = () => [v, W];
    land.halverwege();
    // twee keer over een rij van 150 meter: na de eerste nog niet vol, in de tweede wel
    v.motor = v.aanwezig = true;
    const alles = land.tel().hooi;
    let geraapt = 0;
    for (const p of [2.5, 7.5]) {
      v.neerzetten(...land.uit(p, 14), langs);
      W.koppel(v);
      assert.ok(v.hang(W), 'de wagen past niet achter de trekker');
      const vol = W.vol;
      // opgetild raapt hij niets
      for (let i = 0; i < 1 / dt; i++) tik();
      assert.equal(W.vol, vol);
      W.wil = true;
      for (let n = 0; n < 6 && !W.maait; n += dt) tik();
      assert.ok(W.maait, 'de opraper komt niet op de grond');
      for (let n = 0; n < 80 && land.naar(v.x, v.z)[1] < 143 && !(W.vol === 1); n += dt) {
        const [a] = land.naar(v.x, v.z);
        v.in.stuur = klem(hoekje(v.kijk - langs + klem((p - a) * 0.16, -0.5, 0.5)) * 2.2, -1, 1);
        v.in.gas = 1;
        tik();
        assert.ok(v.v < 5.2, `te hard bij het oprapen: ${v.v}`);
      }
      Object.assign(v.in, { gas: 0, stuur: 0 });
      if (p === 2.5) {
        let over = 0;
        for (let q = 20; q < 125; q += 0.5) if (land.bij(...land.uit(p, q)).hooi > RIJ) over++;
        assert.equal(over, 0, `${vorm}: er blijft een stuk rij liggen: ${over}`);
        assert.ok(W.vol > 0.5 && W.vol < 1, `na een rij: ${W.vol}`);
        geraapt = W.vol;
      }
    }
    assert.equal(W.vol, 1, `${vorm}: na twee rijen niet vol, na de eerste ${geraapt}`);
    assert.equal(W.wil, false);
    assert.ok(gezegd.includes('vol'));
    const op = alles - land.tel().hooi;
    assert.ok(op >= 119000 && op < 130000, 'er raakt gras kwijt: ' + op);
    // midden in het land lossen kan niet
    v.v = 0;
    tik();
    assert.equal(W.waarom(), 'kuil');
    // naar de kuil: van het westen erop, tot de achterkant goed staat; ook als er al een dikke kuil ligt
    const { b } = VAK.gras;
    K.erbij('gras', 9);
    K.stand.gras.los = 0;
    K.wagens = () => [];
    for (let i = 0; i < 200; i++) K.tik(0.05);
    K.wagens = () => [v, W];
    W.koppel(null);
    v.zetKar(null);
    v.neerzetten(...uit(PLAAT.a0 - 14, b), losplek('gras').kijk);
    W.koppel(v);
    assert.ok(v.hang(W));
    assert.equal(W.vol, 1, 'na het aankoppelen is de lading weg');
    const achter = () => naar(...W.uit(W.los, 0))[0];
    for (let n = 0; n < 60 && achter() < 63; n += dt) {
      v.in.gas = v.v < 2.5 ? 0.6 : 0;
      tik();
    }
    assert.ok(achter() >= 63, `${vorm} komt niet over de kuil: ${achter()}`);
    Object.assign(v.in, { gas: 0, rem: 1 });
    for (let n = 0; n < 3 && v.v > 0.01; n += dt) tik();
    v.in.rem = 0;
    v.v = 0;
    assert.equal(W.waarom(), null);
    W.zetLos(true);
    let n = 0;
    // het gas erop helpt niet: hij blijft staan tot de klep weer dicht is
    v.in.gas = 1;
    const [x0, z0] = [v.x, v.z];
    for (; n < 20 && W.vol; n += dt) tik();
    assert.ok(n > 6 && n < 14, 'zo lang duurt het lossen: ' + n);
    assert.ok(Math.hypot(v.x - x0, v.z - z0) < 0.5, 'hij rijdt weg tijdens het lossen');
    assert.ok(Math.abs(K.stand.gras.vrachten - 10) < 1e-6, 'de lading telt niet mee: ' + K.stand.gras.vrachten);
    assert.equal(W.gebracht, 1);
    assert.ok(K.stand.gras.los > 0.9 && W.H.g.visible, 'er ligt geen losse berg');
    assert.ok(gezegd.includes('leeg'));
    for (n = 0; n < 40 && naar(v.x, v.z)[0] < PLAAT.a1 + 5; n += dt) {
      v.in.gas = v.v < 3 ? 1 : 0;
      tik();
    }
    assert.ok(naar(v.x, v.z)[0] > PLAAT.a1 + 3, `${vorm} komt er niet af`);
    assert.equal(W.klep, 0);
    console.log(`${vorm}, stappen van ${dt.toFixed(2)} s: na een rij ${(geraapt * 100).toFixed(0)}% vol, lossen goed`);
  }
// ---- die van een ander in de kamer: zelfde plek, klep en lading ----
{
  const M = dorp(),
    maak = () => new Opraapwagen(M, model, model, new Land(), {}),
    W = maak();
  M.kuilplaat = new Kuilplaat();
  W.toon(true);
  W.verzet({ x: -40, z: -150, kijk: 0.3 });
  Object.assign(W, { laag: 0, toeren: 0, klep: 0, vol: 1, poot: 0 });
  const G = new Gastwerktuigen(M, { maak, gast: () => null, vrij: () => [] });
  let nu = 1000;
  const door = (n, doe) => {
    for (let i = 0; i < n; i++, nu += 50) {
      doe?.();
      const s = werktuigStand(W, nu);
      assert.ok(keurLand({ t: Math.round(nu), w: s }), 'de stand komt niet door de keuring');
      G.stand('g1', JSON.parse(JSON.stringify(s)), nu);
      G.tik(0.05, nu, false);
    }
  };
  door(20);
  const g = G.werktuig('g1');
  assert.equal(g?.soort, 'opraapwagen');
  assert.ok(Math.hypot(g.x - W.x, g.z - W.z) < 0.05 && g.vol > 0.98 && g.klep < 0.02);
  W.klep = 1;
  door(60, () => (W.vol = Math.max(0.3, W.vol - 0.02)));
  assert.ok(g.klep > 0.98 && Math.abs(g.vol - 0.3) < 0.02, `bij de ander: klep ${g.klep}, vol ${g.vol}`);
  assert.ok(g.vracht.scale.z < 0.4 && g.vracht.scale.y > 0.9, 'bij de ander zakt de lading in plaats van te schuiven');
  G.werkte('g1', 'pers', nu);
  assert.equal(G.nu('g1').werkte, nu);
}
console.log('rekenen goed');
if (process.env.REKEN) process.exit();

// ---- als bezoeker ----
const { browser, luister, server, WERK } = await import('./gereedschap.mjs'),
  mob = !!process.env.MOB,
  s = await server(),
  br = await browser(),
  p = await (
    await br.newContext(
      mob
        ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }
        : { viewport: { width: 1200, height: 675 } },
    )
  ).newPage(),
  fouten = [],
  beelden = process.argv[2] === 'beeld';
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => {
  if (['error', 'warning'].includes(m.type()) && /shader|opraapwagen/i.test(m.text())) fouten.push(m.text());
});
luister(p);
await p.addInitScript(() => {
  let rij = [],
    t = 0;
  window.requestAnimationFrame = (f) => rij.push(f);
  window.__frame = (n = 1) => {
    for (let i = 0; i < n; i++) {
      t += 33;
      const l = rij;
      rij = [];
      for (const f of l) f(performance.now() + t);
      window.__md?.M.R.getContext().finish();
    }
  };
  try {
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem('md_geluid', 'false');
    localStorage.setItem('md_trekker', '"groot"');
  } catch {}
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.BK?.klaar && __md.R.vloot.chinook, null, { timeout: 90000, polling: 100 });
const naam = (n) => path.join(WERK, `opraap_${mob ? 'mob_' : ''}${n}.jpg`),
  beeld = (n) => p.evaluate((n) => __frame(n), n),
  foto = (n) => beelden && p.screenshot({ path: naam(n), quality: 90, type: 'jpeg', timeout: 120000 }),
  // rekenen zonder te tekenen
  tot = (tellen, klaar) =>
    p.evaluate(
      ([tellen, klaar]) => {
        const { R, BK } = __md,
          W = BK.RK.W,
          af = new Function('W', 'v', 'return ' + klaar);
        for (let i = 0; i < tellen * 30; i++) {
          if (af(W, R.v)) return true;
          R.tik(1 / 30);
          BK.beweeg(1 / 30);
        }
        return af(W, R.v);
      },
      [tellen, klaar],
    ),
  knop = async () => {
    await p.evaluate(() => (__md.R.v.v = 0));
    if (mob) await p.dispatchEvent('#d_laad', 'pointerdown');
    else await p.keyboard.press('e');
  },
  kiek = async (n, ...a) => {
    if (!beelden || mob) return;
    const u = await p.evaluate(([v, l, y, v1, y1, fov]) => {
      const { M, BK } = __md,
        W = BK.RK.W,
        [x, z] = W.uit(v, l),
        [a, b] = W.uit(v1, 0);
      y += W.p.y;
      for (let i = 0; i < 8; i++)
        M.teken(x, y, z, Math.atan2(x - a, z - b), Math.atan2(y1 + W.p.y - y, Math.hypot(a - x, b - z)), 0.03, { fov });
      M.R.getContext().finish();
      return document.querySelector('canvas').toDataURL('image/jpeg', 0.92);
    }, a);
    writeFileSync(naam(n), Buffer.from(u.split(',')[1], 'base64'));
  };
await p.evaluate(() => document.querySelector('#b_trekker').click());
await p.evaluate(() => document.querySelector('#draai button').click());
await p.waitForFunction(() => __md.R.v?.soort === 'trekker', null, { timeout: 60000, polling: 100 });
await beeld(2);
await p.waitForFunction(() => __md.BK.EK.klaar && __md.BK.RK.klaar, null, { timeout: 60000, polling: 100 });
// kiezen op het erf: de negende knop
await p.evaluate(() => __md.spring({ x: 195, y: -78.8, k: 197.5 }));
await p.waitForFunction(() => document.querySelector('#waas').className === 'weg', null, {
  timeout: 30000,
  polling: 100,
});
await beeld(10);
assert.equal(await p.textContent('#erfvak button:nth-child(9) b'), 'Opraapwagen');
assert.ok(
  await p.evaluate(() => [...document.querySelectorAll('#erfvak button')].every((k) => k.scrollWidth <= k.clientWidth)),
  'er valt een naam van een knop af',
);
await foto('erf');
if (mob) await p.evaluate(() => document.querySelector('#erfvak button:nth-child(9)').click());
else await p.keyboard.press('9');
assert.equal(await p.evaluate(() => __md.BK.werktuig?.W.soort), 'opraapwagen', 'hij komt er niet achter');
await beeld(4);
assert.ok(await p.isVisible('#m_raapvak'));
if (!mob) assert.match(await p.textContent('#rijhulp'), /oprapen, of lossen/);
assert.equal(await p.getAttribute('#d_laad', 'aria-label'), 'Oprapen of lossen');
await foto('achter');
await kiek('leeg', 10, 7.5, 3, 1, 1.6, 48);
await kiek('leeg_achter', -10, 7, 3.4, 0.5, 1.7, 45);
await kiek('leeg_zij', 1.6, 14, 2.4, 1.6, 1.8, 48);
// naar het begin van een rij, en erover
await p.evaluate(() => {
  const { R, LB, BK } = __md,
    { L } = LB,
    [x, z] = L.uit(7.5, 14);
  BK.los();
  R.v.neerzetten(x, z, Math.atan2(-L.langs[0], -L.langs[1]));
  R.R.begin(R.v);
  BK.hangAan('opraapwagen');
});
await beeld(4);
await knop();
assert.ok(await tot(4, 'W.maait'), 'de knop laat de opraper niet zakken');
await p.evaluate(() => (__md.R.v.in.gas = 1));
await p.keyboard.down('KeyW');
if (mob) {
  // op de telefoon rijdt de test zelf
  await p.evaluate(() => {
    const { v } = __md.R;
    v.neerzetten(v.x, v.z, v.kijk);
  });
}
await tot(4, 'W.vol > 0.2');
await beeld(3);
await foto('raapt');
await kiek('raapt', 8.5, 5, 2.3, 2.5, 1.1, 48);
await p.keyboard.up('KeyW');
await p.evaluate(() => {
  const { R, BK } = __md;
  BK.RK.W.vol = 0.9999;
  R.v.in.gas = 0;
  R.v.v = 0;
});
await tot(3, 'W.wil === false');
// vol: nu naar de kuil
await p.evaluate(() => {
  const { BK } = __md,
    { W } = BK.RK;
  W.wil = false;
  W.vol = 1;
  BK.RK.meet();
});
assert.match(await p.textContent('#m_raapvak small.baalmissie'), /naar de kuilplaat/);
const { x, z, kijk } = losplek('gras');
await p.evaluate(
  ([x, z, kijk]) => {
    const { R, BK } = __md,
      { v } = R;
    BK.los();
    v.neerzetten(195, 78.8, (162.5 * Math.PI) / 180);
    BK.hangAan('opraapwagen');
    const { W } = BK.RK;
    v.neerzetten(x, z, kijk);
    const [ax, az] = W.uit(W.los, 0);
    v.neerzetten(v.x + x - ax, v.z + z - az, kijk);
    R.R.begin(v);
  },
  [x, z, kijk],
);
await tot(1, 'false');
await beeld(4);
await p.evaluate(() => __md.BK.RK.meet());
assert.match(await p.textContent('#m_raapvak small.baalmissie'), /Sta stil. Lossen: druk op E/);
await foto('kuil');
await knop();
assert.ok(await tot(8, 'W.klep === 1 && W.vol < 0.6'), 'de knop lost niet');
await beeld(3);
await foto('lost');
await kiek('lost', -11, 1.8, 3.2, -2, 1.5, 50);
assert.ok(await tot(12, 'W.vol === 0 && W.klep === 0'), 'hij wordt niet leeg');
await beeld(12);
assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('md_erf')).opraapwagen), 1);
assert.ok(await p.evaluate(() => __md.M.kuilplaat.stand.gras.vrachten > 0.99));
// afkoppelen, en weer aan
await p.evaluate(() => (__md.R.v.v = 0));
await p.evaluate(() => __md.BK.wagen());
assert.deepEqual(await p.evaluate(() => [__md.BK.hangt, __md.BK.volgende]), [false, 'opraapwagen']);
assert.deepEqual(fouten, []);
await br.close();
s.stop();
console.log('goed');
