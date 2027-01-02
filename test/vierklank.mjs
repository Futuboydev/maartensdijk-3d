// De Vierklank: het recht om te bezorgen, de betaling en een ronde vanaf het missiemenu.
// node test/vierklank.mjs      MOB=1 node test/vierklank.mjs      REKEN=1 voor de rekenproeven
import assert from 'node:assert/strict';
import { KRANTLOON, leesKrant, route, WIJKEN } from '../src/vierklank.js';
import { Progressie, VOERTUIGEN } from '../src/progressie.js';
import { browser, server } from './gereedschap.mjs';

const fiets = (p) => ({ ...p, fiets: true, vaart: 0 });
assert.deepEqual(leesKrant({ rondes: -1, af: [0, 0, '2', -3, 99], mee: 1 }), { rondes: 0, af: [0], mee: false });
assert.deepEqual(leesKrant({ rondes: 2, af: [0, 1, 2], mee: true }), { rondes: 2, af: [], mee: false });
for (const sandbox of [false, true]) {
  const uit = new Map();
  const bewaar = { lees: (k) => uit.get(k), zet: (k, v) => uit.set(k, structuredClone(v)) };
  let pr = new Progressie({ bewaar, sandbox });
  if (!sandbox) {
    assert.equal(pr.krant(fiets(WIJKEN[0].winkel)), null);
    pr.loop(100);
    assert.ok(pr.koop('fiets'));
  }
  const was = pr.geld;
  for (const [i, { winkel, naar }] of WIJKEN.entries()) {
    assert.equal(pr.krant(fiets(naar[0])), null);
    assert.equal(pr.krant({ ...fiets(winkel), fiets: false }), null);
    assert.equal(pr.krant({ ...fiets(winkel), vaart: 6 }), null);
    assert.equal(pr.krant(fiets(winkel)), 'gehaald');
    assert.equal(pr.krant(fiets(winkel)), null);
    for (const n of [2, 0, 1]) {
      const p = fiets(naar[n]);
      assert.equal(pr.krant({ ...p, fiets: false }), null);
      assert.equal(pr.krant(p), n === 1 ? 'klaar' : 'bezorgd');
      pr = new Progressie({ bewaar, sandbox });
      assert.equal(pr.krant(p), null);
      assert.equal(pr.geld, was + (sandbox ? 0 : (i + (n === 1 ? 1 : 0)) * KRANTLOON));
      assert.ok(!route(pr.staat.vierklank, p).includes(naar[n]));
    }
  }
  assert.equal(pr.staat.vierklank.rondes, 2);
  pr.opnieuw();
  assert.deepEqual(pr.staat.vierklank, leesKrant(null));
}
console.log('Bezit, tempo, twee rondes, herladen, afrekening en Sandbox goed');
if (process.env.REKEN) process.exit(0);
const s = await server(),
  b = await browser({ leeg: true }),
  mob = !!process.env.MOB;
try {
  const p = await b.newPage(
    mob
      ? { viewport: { width: 667, height: 375 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 980, height: 590 } },
  );
  const fouten = [];
  p.on('pageerror', (e) => fouten.push(e.message));
  p.on('console', (m) => {
    if (m.text().includes('krantenronde gaat verder')) fouten.push(m.text());
  });
  await p.addInitScript(() => {
    let rij = [],
      tijd = 0;
    window.requestAnimationFrame = (f) => rij.push(f);
    window.beeld = (n = 1) => {
      for (let i = 0; i < n; i++) {
        tijd = Math.max(performance.now(), tijd + 34);
        const nu = rij;
        rij = [];
        for (const f of nu) f(tijd);
      }
    };
    Element.prototype.requestFullscreen = async () => {};
    if (window.ScreenOrientation) ScreenOrientation.prototype.lock = async () => {};
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem('md_geluid', 'false');
  });
  const wacht = (f) => p.waitForFunction(f, null, { polling: 150, timeout: 140000 });
  const klik = (sel) => (mob ? p.tap(sel) : p.click(sel));
  const open = async () => {
    await p.goto(s.url);
    await wacht(() => window.__md?.krant && __md.MI && __md.dorp);
    await klik('#loop');
    await p.evaluate(() => {
      document.querySelector('#draai button')?.click();
      __md.M.teken = () => {};
      beeld(2);
    });
  };
  const rij = async (plek) =>
    p.evaluate(({ x, z, kijk }) => {
      const { S } = __md;
      S.zet(x, z, kijk);
      beeld(25);
    }, plek);
  const stand = () =>
    p.evaluate(() => {
      const { PR, krant, MI } = __md;
      return {
        ...PR.staat.vierklank,
        geld: PR.geld,
        volgt: MI.volgt,
        stippen: krant.stippen().length,
        tas: !!krant.beeld?.tas?.visible,
        papier: krant.beeld?.papier?.filter((m) => m.visible).length || 0,
      };
    });
  await open();
  await klik('#k_missies');
  const sel = '[data-missie="vierklank"]';
  // de missies staan per soort in een la
  const kies = async () => {
    const la = p.locator(`details:has(${sel})`);
    if (!(await la.evaluate((d) => d.open))) await la.locator('summary').click();
    await klik(sel + ' button');
  };
  assert.match(await p.textContent(sel + ' .nodig'), /Fiets/);
  await kies();
  assert.ok(await p.isVisible('#shop[open]'));
  await klik('#shop .dicht');
  await p.evaluate(() => __md.PR.loop(100));
  assert.equal((await stand()).geld, VOERTUIGEN.fiets.prijs);
  await klik('#k_shop');
  await klik('[data-voertuig="fiets"]');
  await klik('#shopja');
  await klik('#shop .dicht');
  assert.equal((await stand()).geld, 0);
  console.log('Fiets uit de winkel na de loopbeloning');
  await klik('#k_missies');
  await kies();
  const { winkel, naar } = WIJKEN[0];
  await wacht(() => Math.hypot(__md.S.x - __md.krant.plekken[0].x, __md.S.z - __md.krant.plekken[0].z) < 6);
  await rij(winkel);
  assert.equal((await stand()).mee, false);
  await klik('#k_fiets');
  await wacht(() => __md.fiets());
  await rij(winkel);
  let w = await stand();
  assert.ok(w.tas && w.papier === 3 && w.stippen === 3, JSON.stringify(w) + ' ' + fouten.join());
  assert.equal(await p.evaluate(() => __md.krant.lijn.length), 4);
  for (const plek of [winkel, ...naar])
    assert.ok(await p.evaluate(({ x, z }) => !__md.S.raak(x, z), plek), 'ring in een muur bij ' + plek.naam);
  console.log('Fietstassen en drie adressen in beeld');
  await rij(naar[1]);
  await rij(naar[1]);
  w = await stand();
  assert.deepEqual(w.af, [1]);
  assert.equal(w.papier, 2);
  assert.equal(w.geld, 0);
  await open();
  w = await stand();
  console.log('Na opnieuw laden', w);
  assert.equal(w.volgt, 'vierklank');
  assert.deepEqual(w.af, [1]);
  assert.ok(w.mee);
  await klik('#k_fiets');
  await wacht(() => __md.fiets());
  await rij(naar[0]);
  assert.equal((await stand()).papier, 1);
  await p.evaluate(() => __md.krant.onderbreek());
  await rij(naar[2]);
  assert.equal((await stand()).geld, 0);
  await rij(winkel);
  await rij(naar[2]);
  await rij(naar[2]);
  w = await stand();
  assert.equal(w.geld, KRANTLOON);
  assert.ok(!w.tas && !w.mee && w.rondes === 1);
  await p.evaluate(() => {
    __md.MI.volg(null);
    beeld(2);
  });
  assert.equal((await stand()).stippen, 0);
  assert.deepEqual(fouten, []);
  console.log('De Vierklank bezorgd op ' + (mob ? 'telefoon' : 'computer'));
} finally {
  await b.close();
  s.stop();
}
