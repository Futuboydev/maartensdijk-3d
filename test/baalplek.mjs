// Balen inleveren bij de boerderijen: ligt er bij elke boerderij een vloer waar je bij kunt, blijven de balen erop liggen en krijg
// je precies een keer geld? Daarna als bezoeker. Met beeld erachter komen er beelden in werk/baalplek_*.jpg.
//   node test/baalplek.mjs          node test/baalplek.mjs beeld          REKEN=1 node test/baalplek.mjs
import path from 'path';
import assert from 'node:assert/strict';
import { dorp, metStal } from './dorp.mjs';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { Baalplekken, blokkenVast, BLOK, loon, naar, opVloer, PLEKKEN, uit, VLOER } from '../src/baalplek.js';
import { Balen } from '../src/balen.js';
import { beton } from '../src/erfvloer.js';
import { Progressie } from '../src/progressie.js';
import { Rit } from '../src/rit.js';
import { laadModel } from '../src/voertuig.js';

const DT = 1 / 30,
  M = dorp(),
  S = { x: 0, z: 0, kijk: 0, t: {}, joy: [0, 0], zet: (x, z, kijk) => Object.assign(S, { x, z, kijk }) },
  R = Object.assign(new Rit({ M, S, kaart: null, naam: () => '' }), { vorm: 'groot' }),
  t = await R.haal('trekker'),
  B = new Balen(M, {});
metStal(M);
B.begin(await laadModel(M.L, 'balen'), await laadModel(M.L, 'trekker'), { schaduw() {}, bij() {} });
t.motor = true;
t.toon(true);

// ---- ligging ----
assert.equal(new Set(PLEKKEN.map((p) => p.id)).size, PLEKKEN.length);
for (const p of PLEKKEN) {
  const [v, l] = naar(p, ...uit(p, 2.5, -1.5));
  assert.ok(Math.abs(v - 2.5) < 1e-9 && Math.abs(l + 1.5) < 1e-9);
  for (let v = BLOK.v - BLOK.half; v <= VLOER.voor; v += 0.25)
    for (let l = -VLOER.half; l <= 5.4; l += 0.25)
      if (l <= VLOER.half || v < -3.4) assert.ok(!M.vast(...uit(p, v, l)), `${p.id}: er staat iets op ${v}, ${l}`);
  assert.ok(beton(p.x, p.z), 'er groeit gras op de vloer');
  for (const q of B.L) assert.ok(opVloer(q.p.x, q.p.z, 1.5) < 0, `${p.id}: er ligt al een baal`);
}
assert.ok(loon(3, true) > loon(6, true) && loon(6, false) >= 25);

// kun je er vanaf de Dorpsweg heen rijden, ook met de blokken op hun plek?
blokkenVast(M.terrein);
{
  const s = 0.5,
    [x0, z0, w, h] = [-1378, -350, 4090, 2530],
    vast = new Uint8Array(w * h),
    vrij = new Uint8Array(w * h),
    plek = (x, z) => Math.floor((z - z0) / s) * w + Math.floor((x - x0) / s),
    n = 4;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) vast[j * w + i] = +M.vast(x0 + (i + 0.5) * s, z0 + (j + 0.5) * s);
  // twee meter vrij naar elke kant
  const som = new Int32Array((w + 1) * (h + 1));
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++)
      som[(j + 1) * (w + 1) + i + 1] =
        vast[j * w + i] + som[j * (w + 1) + i + 1] + som[(j + 1) * (w + 1) + i] - som[j * (w + 1) + i];
  for (let j = n; j < h - n; j++)
    for (let i = n; i < w - n; i++) {
      const [a, b, c, d] = [j - n + 1, j + n, i - n + 1, i + n].map((q, k) => (k < 2 ? q * (w + 1) : q));
      vrij[j * w + i] = +(som[b + d] - som[a + d] - som[b + c] + som[a + c] === 0);
    }
  const rij = [plek(-20, 6)];
  assert.ok(vrij[rij[0]]);
  vrij[rij[0]] = 2;
  for (let k = 0; k < rij.length; k++)
    for (const q of [1, -1, w, -w])
      if (vrij[rij[k] + q] === 1) {
        vrij[rij[k] + q] = 2;
        rij.push(rij[k] + q);
      }
  for (const p of PLEKKEN) assert.equal(vrij[plek(...uit(p, 7, 0))], 2, `${p.id}: je kunt er vanaf de weg niet komen`);
}
console.log('ligging goed');

// ---- lossen ----
const P = new Baalplekken(B),
  kas = new Progressie(),
  { wagen: w } = B,
  stap = () => {
    t.tik(DT);
    B.tik(DT);
    P.tik(DT);
  },
  wacht = (tellen, klaar = () => false) => {
    let n = 0;
    for (; n < tellen && !klaar(); n += DT) stap();
    return n < tellen;
  };
for (const [i, p] of PLEKKEN.entries()) {
  B.opnieuw();
  if (!w.trekker) {
    B.koppel(t);
    assert.ok(t.hang(w));
  }
  // de trekker zo dat de achterkant van de wagen op de vloer staat
  const [hx, hz] = uit(p, 13.8, 0);
  t.neerzetten(hx, hz, p.kijk);
  B.tik(0);
  assert.ok(t.past(t.x, t.z, t.kijk), `${p.id}: de trekker met de wagen past niet voor de vloer`);
  const bij = P.bij(w);
  assert.ok(
    bij.i === i && bij.goed,
    `${p.id}: (${naar(p, ...w.uit(-3.2, 0))}) hij zegt niet dat je kunt lossen: ${JSON.stringify(bij)}`,
  );
  for (const [k, b] of B.L.slice(0, 8).entries()) {
    b.zet('kar');
    b.vak = k;
    B.vakken[k] = b;
  }
  stap();
  assert.equal(B.aantal, 8);
  B.lossen();
  assert.ok(w.wilKiep, `${p.id}: hij wil hier niet kiepen`);
  // leunt de laatste baal nog tegen de wagen, dan rijd je een stukje naar voren
  wacht(12, () => !B.aantal);
  t.in.gas = 0.5;
  assert.ok(
    wacht(8, () => !B.aantal),
    `${p.id}: de wagen komt niet leeg`,
  );
  wacht(2);
  t.in.gas = 0;
  assert.ok(
    wacht(30, () => P.verdiend.length),
    `${p.id}: er komt geen baal op de vloer terecht`,
  );
  wacht(3);
  const n = P.verdiend.splice(0).reduce((som, [q, n]) => (assert.equal(q, i), som + n), 0);
  assert.ok(n >= 6, `${p.id}: maar ${n} van de 8 balen liggen op de vloer`);
  for (const b of B.L.slice(0, 8))
    assert.ok(naar(p, b.p.x, b.p.z)[0] > BLOK.v, `${p.id}: een baal rolt door de blokken`);
  // geen tweede keer, en ze tellen niet als balen in het land
  wacht(3);
  assert.equal(P.verdiend.length, 0, 'dezelfde baal levert twee keer geld op');
  assert.ok(!B.pakbaar().some((b) => b.geleverd));
  assert.equal(B.gebracht, 0, 'hij telt ook voor de schuur');
  console.log(p.id.padEnd(10), n, 'van 8 balen, per baal', loon(i, true));
}
// wat een ander brengt levert jou niets op, en een baal erop duwen ook niet
{
  B.opnieuw();
  const [a, b] = B.L,
    [x, z] = uit(PLEKKEN[0], 0, 0),
    leg = (q, l) => {
      [q.p.x, q.p.z] = uit(PLEKKEN[0], 0, l);
      q.zet('rolt');
      B.neer(q);
    };
  a.zet('ver');
  P.tik(DT);
  a.n = 1;
  leg(a, 0);
  leg(b, 2);
  for (let k = 0; k < 90; k++) P.tik(DT);
  assert.ok(a.geleverd && b.geleverd && opVloer(x, z) === 0);
  assert.equal(P.verdiend.length, 0);
}
// de eerste keer bij een boerderij krijg je iets extra
assert.equal(kas.beloon(2 * loon(0, false), 'boer_x'), 2 * loon(0, false) + 150);
assert.equal(kas.beloon(2 * loon(0, false), 'boer_x'), 2 * loon(0, false));
console.log('lossen goed');
if (process.env.REKEN) process.exit(0);

// ---- als bezoeker ----
const s = await server(),
  b = await browser(),
  fouten = [],
  beelden = process.argv[2] === 'beeld';
async function bezoek(opties, vorm, taal = 'nl') {
  const c = await b.newContext(opties),
    p = await c.newPage();
  p.on('pageerror', (e) => fouten.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error' && /shader|baalplek/i.test(m.text())) fouten.push(m.text());
  });
  luister(p);
  await p.addInitScript(
    ([vorm, taal]) => {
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
        localStorage.setItem('md_taal', JSON.stringify(taal));
        localStorage.setItem('md_trekker', JSON.stringify(vorm));
      } catch {}
    },
    [vorm, taal],
  );
  await p.goto(s.url);
  await p.waitForFunction(() => window.__md?.BK?.klaar && __md.R.vloot.chinook, null, { timeout: 90000, polling: 100 });
  await p.evaluate(() => document.querySelector('#b_trekker').click());
  await p.evaluate(() => document.querySelector('#draai button').click());
  await p.waitForFunction(() => __md.R.v?.soort === 'trekker', null, { timeout: 60000, polling: 100 });
  await p.evaluate(() => __frame(2));
  await p.waitForFunction(() => __md.BK.EK.klaar, null, { timeout: 60000, polling: 100 });
  return p;
}
async function proef(telefoon) {
  const p = await bezoek(
      telefoon
        ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }
        : { viewport: { width: 1200, height: 675 } },
      'groot',
      telefoon ? 'en' : 'nl',
    ),
    beeld = (n) => p.evaluate((n) => __frame(n), n),
    tekst = (k) => p.evaluate((k) => document.querySelector(k).textContent, k),
    foto = async (naam) => {
      if (!beelden) return;
      await beeld(12);
      await p.screenshot({
        path: path.join(WERK, `baalplek_${telefoon ? 'tel' : 'pc'}_${naam}.jpg`),
        quality: 90,
        type: 'jpeg',
        timeout: 120000,
      });
    },
    door = (tellen, gas = 0) =>
      p.evaluate(
        ([tellen, gas]) => {
          const { R, BK } = __md;
          for (let i = 0; i < tellen * 30; i++) {
            Object.assign(R.v.in, { gas, rem: 0, stuur: 0 });
            R.v.tik(1 / 30);
            BK.beweeg(1 / 30);
          }
          R.v.in.gas = 0;
          R.v.v = 0;
        },
        [tellen, gas],
      ),
    geld = () => p.evaluate(() => JSON.parse(localStorage.getItem('md_progressie') || '{"geld":0}').geld),
    { x, z, kijk } = PLEKKEN[1],
    [tx, tz] = uit(PLEKKEN[1], 13.8, 0);
  await p.evaluate(([x, y, k]) => __md.spring({ x, y, k }), [tx, -tz, (-kijk * 180) / Math.PI]);
  await p.waitForFunction(() => document.querySelector('#waas').className === 'weg', null, {
    timeout: 30000,
    polling: 100,
  });
  await beeld(6);
  await p.evaluate(() => __md.BK.hangt || __md.BK.wagen());
  await p.evaluate(
    ([x, z, k]) => {
      const { R, BK } = __md,
        { B } = BK;
      R.v.neerzetten(x, z, k);
      R.v.v = 0;
      BK.beweeg(0.1);
      B.L.slice(0, 8).forEach((b, i) => {
        b.zet('kar');
        b.vak = i;
        B.vakken[i] = b;
      });
      BK.beweeg(0.1);
    },
    [tx, tz, kijk],
  );
  await beeld(4);
  assert.match(await tekst('#m_baalvak .baalmissie'), telefoon ? /Tap Tip/ : /Kiepen: druk op Q/);
  await foto('voor');
  const eerst = await geld();
  if (telefoon) await p.evaluate(() => document.querySelector('#d_los').dispatchEvent(new PointerEvent('pointerdown')));
  else await p.keyboard.press('q');
  await door(14);
  await door(3, 0.5);
  await door(12);
  await beeld(3);
  assert.match(
    await tekst('#melding'),
    telefoon ? /[6-8] bales delivered to the farm with/ : /[6-8] balen afgeleverd bij de boerderij met/,
  );
  assert.ok((await geld()) >= eerst + 150 + 6 * 25, 'er komt geen geld bij: ' + (await geld()));
  await foto('na');
  if (beelden && !telefoon) {
    await p.evaluate(
      ([x, z, k]) => {
        for (let i = 0; i < 14; i++) __md.M.teken(x, 2.6, z, k + Math.PI + 0.35, -0.12, 0.03, { fov: 55 });
        __md.M.R.getContext().finish();
      },
      [...uit(PLEKKEN[1], 11, 5), kijk],
    );
    await p
      .locator('canvas')
      .first()
      .screenshot({ path: path.join(WERK, 'baalplek_vloer.jpg'), quality: 90, type: 'jpeg', timeout: 120000 });
  }
  console.log(telefoon ? 'telefoon goed' : 'computer goed', x, z);
  await p.context().close();
}
for (const telefoon of process.env.MOB ? [true] : [false, true]) await proef(telefoon);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
