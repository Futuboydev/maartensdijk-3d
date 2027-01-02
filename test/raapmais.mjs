// Maïs rijden met de opraapwagen: naast de hakselaar loopt hij vol, hij lost alleen in het vak met maïs, en gras en maïs gaan niet
// door elkaar. Eerst alleen rekenen, daarna in het spel zelf.
//   node test/raapmais.mjs        REKEN=1 alleen rekenen, MOB=1 op een telefoon, UIT=map voor plaatjes
import assert from 'node:assert/strict';
import { browser, server } from './gereedschap.mjs';
import { dorp } from './dorp.mjs';
import { Bijrijder } from '../src/bijrijder.js';
import { Gastwerktuigen, werktuigStand } from '../src/gastwerktuig.js';
import { Hakselaar } from '../src/hakselaar.js';
import { Kuilplaat, VAK, wand } from '../src/kuilplaat.js';
import { uit } from '../src/erf.js';
import { Land } from '../src/land.js';
import { Maiskipper } from '../src/maiskipper.js';
import { KUIL, LAADPLEK } from '../src/maisplek.js';
import { Maiswerk } from '../src/maiswerk.js';
import { Opraapwagen } from '../src/opraapwagen.js';
import { Rit } from '../src/rit.js';
import { laadModel } from '../src/voertuig.js';

for (const vorm of ['klein', 'groot']) {
  const M = dorp(),
    S = { x: 0, z: 0, kijk: 0, t: {}, joy: [0, 0], zet: (x, z, kijk) => Object.assign(S, { x, z, kijk }) },
    t = await Object.assign(new Rit({ M, S, kaart: null, naam: () => '' }), { vorm }).haal('trekker'),
    [k, h, o] = await Promise.all(['gelekipper', 'hakselaar', 'opraapwagen'].map((n) => laadModel(M.L, n))),
    gezegd = [],
    W = new Maiskipper(M, k, null, new Land(), {}),
    H = new Hakselaar(M, h),
    A = new Maiswerk(H, W),
    O = new Opraapwagen(M, o, o, new Land(), { zeg: (w) => gezegd.push(w), mais: (n) => W.telMee(n) }),
    plaat = (M.kuilplaat = new Kuilplaat()),
    B = new Bijrijder(M, O, H, A),
    DT = 1 / 30,
    stap = (rijdt) => {
      if (rijdt) B.tik(DT);
      t.tik(DT);
      O.tik(DT);
      A.tik(DT);
      plaat.tik(DT);
    };
  M.leven = [O, H];
  M.vloot = [t];
  M.muurBij = wand;
  plaat.wagens = () => [t, O];
  A.raap = O;
  assert.equal(A.wagen, W, 'zonder opraapwagen vult hij de kipper');
  t.motor = true;
  t.toon(true);
  t.neerzetten(LAADPLEK.x, LAADPLEK.z, LAADPLEK.kijk);
  O.koppel(t);
  assert.ok(t.hang(O), 'de opraapwagen past niet naast de hakselaar');
  assert.equal(A.wagen, O);
  // met de opraper omlaag blijft de hakselaar wachten
  O.wil = true;
  for (let i = 0; i < 90; i++) stap(false);
  assert.equal(O.vol, 0);
  O.wil = false;
  let tijd = 0;
  for (; tijd < 400 && O.vol < 1; tijd += DT) stap(true);
  assert.equal(O.vol, 1, `${vorm}: niet vol, ${O.vol}`);
  assert.equal(O.inhoud, 'mais');
  assert.equal(W.vol, 0, 'de maïs ging in de kipper');
  assert.ok(gezegd.includes('vol'));
  const over = A.veld.over;
  for (let i = 0; i < 300; i++) stap(false);
  assert.equal(A.veld.over, over, 'hij hakselt door terwijl de wagen vol is');
  // gras oprapen gaat niet zolang er maïs in zit
  O.land.halverwege();
  assert.equal(O.werk([O.land.uit(1, 20), O.land.uit(4, 20)], [O.land.uit(1, 21), O.land.uit(4, 21)]), 0);
  // in het vak met gras mag hij niet lossen, in dat met maïs wel
  const naar = (b) => {
    O.koppel(null);
    t.zetKar(null);
    for (let a = 70; a < 90; a += 0.25) {
      t.neerzetten(...uit(a, b), KUIL.kijk);
      O.koppel(t);
      if (t.hang(O) && M.kuilplaat.boven(b === VAK.mais.b ? 'mais' : 'gras', ...O.uit(O.los, 0))) break;
    }
    B.stop();
    t.v = O.v = 0;
  };
  naar(VAK.gras.b);
  assert.equal(O.waarom(), 'kuil', 'maïs bij het gras');
  naar(VAK.mais.b);
  assert.equal(O.waarom(), null, 'hij kan zijn maïs niet kwijt');
  O.zetLos(true);
  for (let i = 0; i < 600 && O.vol; i++) stap(false);
  assert.equal(O.vol, 0);
  assert.ok(Math.abs(plaat.stand.mais.vrachten - 1) < 1e-6 && !plaat.stand.gras.vrachten);
  assert.ok(Math.abs(W.opslag - 1) < 1e-6 && W.vrachten === 1, 'de vracht telt niet mee');
  assert.equal(O.gebracht, 0, 'maïs telt als gras');
  assert.equal(O.inhoud, 'gras');
  // weer de kipper eraan: dan gaat de maïs daar weer in
  O.koppel(null);
  assert.equal(A.wagen, W);
  // een ander ziet dat er maïs in zit, en laadt hem ook als hij de hakselaar rijdt
  O.toon(true);
  O.verzet({ x: -40, z: -150, kijk: 0.3 });
  const G = new Gastwerktuigen(M, {
    maak: () => new Opraapwagen(M, o, o, new Land(), {}),
    gast: () => null,
    vrij: () => [],
  });
  for (const [inhoud, vol] of [
    ['mais', 0.5],
    ['gras', 0.25],
  ]) {
    Object.assign(O, { inhoud, vol, laag: 0 });
    for (let nu = vol * 1e5, tot = nu + 2000; nu < tot; nu += 50) {
      G.stand(1, werktuigStand(O, nu), nu);
      G.tik(0.05, nu, false);
    }
    const q = G.werktuig(1);
    assert.ok(q.inhoud === inhoud && Math.abs(q.vol - vol) < 0.01 && !q.laag, 'een ander ziet iets anders');
  }
  console.log(`${vorm}: vol in ${tijd.toFixed(0)} s, gelost bij de maïs`);
}
if (process.env.REKEN) process.exit();

const s = await server(),
  b = await browser(),
  MOB = !!process.env.MOB,
  p = await b.newPage(
    MOB
      ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1280, height: 720 } },
  ),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
await p.addInitScript(() => {
  window.requestAnimationFrame = (f) => ((window.__f = f), 1);
  window.__stap = (n, blind) => {
    const { M } = window.__md,
      t = M.teken;
    if (blind) M.teken = () => {};
    window.__t ??= performance.now() + 1e4;
    for (let i = 0; i < n; i++) window.__f?.((window.__t += 1000 / 30));
    M.teken = t;
  };
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md && !document.querySelector('#loop').disabled, null, { polling: 100 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.waitForFunction(() => window.__md?.V?.klaar, null, { polling: 200 });
await p.waitForFunction(() => (__stap(1, true), __md.BK.GK?.mais?.raap && __md.BK.EK.klaar), null, { polling: 300 });
const foto = async (naam) => {
    await p.evaluate(() => __stap(3));
    if (process.env.UIT) await p.screenshot({ path: `${process.env.UIT}/${naam}.png` });
  },
  lees = () =>
    p.evaluate(() => {
      const { RK, GK } = __md.BK;
      return {
        vol: RK.W.vol,
        zin: RK.missie.textContent,
        stroom: GK.mais.stroom,
        vrachten: GK.W.vrachten,
        kuil: __md.M.kuilplaat.stand.mais.vrachten,
      };
    });
await p.evaluate(
  async ([x, z, kijk]) => {
    const { R, BK, S } = __md;
    S.zet(x, z, kijk);
    await R.neem('trekker');
    R.v.neerzetten(x, z, kijk);
    BK.hangAan('opraapwagen');
    // naast de hakselaar blijven rijden
    window.__mee = (v) => {
      const { H } = BK.GK,
        voor = -Math.sin(H.kijk) * (v.x - H.x) - Math.cos(H.kijk) * (v.z - H.z),
        wil = H.v + (4.5 - voor) * 0.6 - v.v;
      return { gas: Math.max(0, Math.min(1, wil)), rem: Math.max(0, Math.min(1, -wil)), stuur: 0, hand: 0, turbo: 0 };
    };
    __stap(20, true);
  },
  [LAADPLEK.x, LAADPLEK.z, LAADPLEK.kijk],
);
let q = await lees();
assert.match(q.zin, /hakselaar/, q.zin);
for (let i = 0; i < 20 && q.vol < 0.12; i++) {
  await p.evaluate(() => ((__md.R.zelf = __mee), __stap(30, true)));
  q = await lees();
}
assert.ok(q.vol > 0.1, 'er komt geen maïs in: ' + JSON.stringify(q));
assert.ok(q.stroom && /Maïs laden/.test(q.zin), q.zin);
await foto('laden');
// vol naar de kuil
await p.evaluate(
  ([plekken, kijk]) => {
    const { R, BK, M } = __md,
      { W } = BK.RK;
    W.krijg(1);
    R.zelf = null;
    W.koppel(null);
    R.v.zetKar(null);
    for (const [x, z] of plekken) {
      R.v.neerzetten(x, z, kijk);
      W.koppel(R.v);
      if (R.v.hang(W) && M.kuilplaat.boven('mais', ...W.uit(W.los, 0))) break;
    }
    R.v.v = 0;
    __stap(20, true);
  },
  [Array.from({ length: 80 }, (_, i) => uit(70 + i / 4, VAK.mais.b)), KUIL.kijk],
);
q = await lees();
assert.match(q.zin, MOB ? /Tik op Lossen/ : /Lossen: druk op E/, q.zin);
if (MOB) await p.evaluate(() => document.querySelector('#d_laad').dispatchEvent(new PointerEvent('pointerdown')));
else await p.keyboard.press('KeyE');
await p.evaluate(() => __stap(150, true));
await foto('lossen');
for (let i = 0; i < 20 && (q = await lees()).vol; i++) await p.evaluate(() => __stap(30, true));
assert.equal(q.vol, 0);
assert.ok(q.vrachten === 1 && Math.abs(q.kuil - 1) < 1e-6, JSON.stringify(q));
await foto('klaar');
assert.deepEqual(fouten, []);
console.log('maïs rijden met de opraapwagen klopt', MOB ? '(telefoon)' : '');
await b.close();
s.stop();
process.exit();
