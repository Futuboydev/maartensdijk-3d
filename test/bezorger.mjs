// Pakjes bezorgen: begint met niets, loopt alle rondes en rekent na dat je daarna een trekker kunt kopen. Kijkt ook of je overal lopend
// kunt komen, of een pakje nooit twee keer geld geeft, en wat er gebeurt na opnieuw laden, met een sprong via de kaart en op de fiets.
//   node test/bezorger.mjs          MOB=1 node test/bezorger.mjs
import assert from 'node:assert/strict';
import { BIJ, lees, PAKJES, RONDES } from '../src/bezorger.js';
import { PAKJE, Progressie, VOERTUIGEN } from '../src/progressie.js';
import { browser, luister, server } from './gereedschap.mjs';

// ---- het rekenwerk ----
assert.equal(PAKJES, 9);
assert.ok(PAKJE * PAKJES >= VOERTUIGEN.trekker.prijs, 'na alle pakjes kun je een trekker kopen');
assert.ok(PAKJE * (PAKJES - 1) < VOERTUIGEN.trekker.prijs, 'maar niet veel eerder');
for (const fout of [null, 3, {}, { ronde: 9 }, { ronde: 1.5 }, { ronde: -1, af: 'x' }, { af: [0, 1, 2] }])
  assert.deepEqual(lees(fout), { ronde: 0, af: [] }, JSON.stringify(fout));
assert.deepEqual(lees({ ronde: 1, af: [2, 2, 7, -1, '0'] }), { ronde: 1, af: [2] });
{
  // in de sandbox telt het wel, maar levert het niets op
  const pr = new Progressie({ zet() {} }, null);
  pr.staat.bezorger.af.push(0);
  assert.equal(pr.pakje(), PAKJE);
  assert.equal(pr.geld, PAKJE);
}

const MOB = !!process.env.MOB,
  s = await server(),
  b = await browser({ leeg: true }),
  p = await b.newPage(
    MOB
      ? { viewport: { width: 393, height: 851 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 900, height: 560 } },
  );
luister(p);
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
  window.__toets = true;
  localStorage.setItem('md_kw', JSON.stringify('laag'));
  localStorage.setItem('md_geluid', 'false');
});
const open = async () => {
  await p.goto(s.url);
  await p.waitForFunction(() => window.__md?.MI && __md.BZ && __md.dorp, null, { timeout: 100000, polling: 200 });
  await p.evaluate(() => document.querySelector('#loop').click());
  await p.evaluate(() => document.querySelector('#draai button')?.click());
  await p.waitForTimeout(1000);
  // tekenen hoeft niet, dat scheelt de helft van de tijd
  await p.evaluate(() => {
    __md.M.teken = () => {};
    __frame(2);
  });
};
const stand = () =>
  p.evaluate(() => {
    const { BZ, PR, S, MI } = __md,
      B = BZ.beeld;
    return {
      mee: BZ.B.mee,
      ...JSON.parse(JSON.stringify(BZ.B.staat)),
      geld: PR.geld,
      pos: [S.x, S.z],
      zin: MI.volgt === 'bezorger' ? BZ.stap().zin : null,
      ringen: B?.R.filter((v) => v.g.visible).length ?? 0,
      ligt: B?.L.map((v) => +v.g.visible).join('') ?? '',
      arm: B?.H.g.visible ? B.arm.filter((m) => m.visible).length : 0,
      stippen: BZ.stippen().length,
    };
  });
/** in kleine stappen erheen, zodat het lopen is en geen sprong */
const loop = (x, z) =>
  p.evaluate(
    ([x, z]) => {
      const { S } = __md;
      for (let ver; (ver = Math.hypot(x - S.x, z - S.z)) > 0.05;) {
        const f = Math.min(1, 45 / ver);
        S.zet(S.x + (x - S.x) * f, S.z + (z - S.z) * f, S.kijk);
        __frame(1);
      }
      __frame(2);
    },
    [x, z],
  );
const start = async () => {
  await p.evaluate(() => {
    __md.MI.volg('bezorger');
    __md.MI.begin('bezorger');
  });
  // het beeld wordt eerst even wit
  for (let i = 0; i < 12; i++) {
    await p.waitForTimeout(150);
    await p.evaluate(() => __frame(2));
  }
};

await open();
let w = await stand();
assert.deepEqual([w.geld, w.ringen, w.stippen, w.arm], [0, 0, 0, 0], 'zonder missie zie je niets');

// ---- je begint bij de winkel, net buiten de ring ----
await start();
w = await stand();
const W = RONDES[0].winkel,
  ver = Math.hypot(w.pos[0] - W.x, w.pos[1] - W.z);
assert.ok(ver > BIJ && ver < 6, 'vlak bij de winkel: ' + ver);
assert.deepEqual([w.mee, w.ringen, w.ligt, w.stippen], [false, 1, '000111', 1]);
assert.match(w.zin, /bakkerij/);

// ---- alles is lopend te bereiken, en de ring ligt nergens in een muur ----
const wegen = await p.evaluate(
  ({ rondes, BIJ }) =>
    rondes.map(({ winkel, naar }) => {
      const { S } = __md,
        ST = 0.5,
        R = 420 / ST,
        K = (i, j) => (i + 2000) * 5000 + j + 2000,
        rij = [[0, 0]],
        af = new Map([[K(0, 0), 0]]),
        uit = naar.map(() => null);
      if (S.raak(winkel.x, winkel.z)) return 'winkel in een muur';
      for (let h = 0; h < rij.length && uit.includes(null); h++) {
        const [i, j] = rij[h],
          x = winkel.x + i * ST,
          z = winkel.z + j * ST,
          d = af.get(K(i, j));
        naar.forEach((q, n) => {
          if (uit[n] === null && Math.hypot(q.x - x, q.z - z) < BIJ - 0.5) uit[n] = d * ST;
        });
        for (const [a, c] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const k = K(i + a, j + c);
          if (af.has(k) || Math.abs(i + a) > R || Math.abs(j + c) > R) continue;
          const X = x + a * ST,
            Z = z + c * ST;
          if (S.raak(X, Z) || S.stoot(X, Z)) continue;
          af.set(k, d + 1);
          rij.push([i + a, j + c]);
        }
      }
      return uit;
    }),
  { rondes: RONDES, BIJ },
);
console.log('lopen in meters', JSON.stringify(wegen));
for (const r of wegen) for (const d of r) assert.ok(d > 5 && d < 700, 'niet te bereiken: ' + JSON.stringify(wegen));

// ---- ronde 1: ophalen en twee keer afgeven ----
await loop(W.x, W.z);
w = await stand();
assert.deepEqual([w.mee, w.ringen, w.arm, w.stippen, w.ligt, w.geld], [true, 3, 3, 3, '000000', 0]);
const [een, twee, drie] = RONDES[0].naar;
await loop(een.x, een.z);
w = await stand();
assert.deepEqual([w.af, w.geld, w.arm, w.ringen, w.ligt], [[0], PAKJE, 2, 2, '100000']);
// blijven staan en nog eens langs lopen geeft niets
await p.evaluate(() => __frame(30));
await loop(een.x + 8, een.z - 8);
await loop(een.x, een.z);
assert.equal((await stand()).geld, PAKJE, 'een pakje betaalt een keer');

// ---- op de fiets telt het niet ----
await p.evaluate(() => {
  __md.PR.eigen = () => true; // alleen voor deze proef een eigen fiets
  __md.S.fiets = true;
});
await loop(twee.x, twee.z);
w = await stand();
assert.deepEqual([w.geld, w.arm], [PAKJE, 0]);
assert.match(w.zin, /Stap uit/);
await p.evaluate(() => {
  __md.S.fiets = false;
  delete __md.PR.eigen;
  __frame(3);
});
assert.equal((await stand()).geld, 2 * PAKJE, 'afgestapt in de ring telt wel');

// ---- een sprong via de kaart is geen lopen ----
await p.evaluate(
  ([x, z]) => {
    __md.S.zet(x, z, 0);
    __frame(3);
  },
  [drie.x, drie.z],
);
w = await stand();
assert.deepEqual([w.mee, w.geld, w.af], [false, 2 * PAKJE, [0, 1]], 'de pakjes liggen weer bij de winkel');

// ---- opnieuw laden: het geld en wat al weg is blijven ----
await p.waitForTimeout(600);
await open();
w = await stand();
assert.deepEqual([w.mee, w.geld, w.ronde, w.af], [false, 2 * PAKJE, 0, [0, 1]]);
await start();
assert.equal((await stand()).ligt, '000001', 'alleen het laatste pakje ligt er nog');
await loop(W.x, W.z);
// opnieuw kiezen in de lijst brengt je niet terug
const voor = (await stand()).pos;
await start();
assert.deepEqual((await stand()).pos, voor);
await loop(drie.x, drie.z);
w = await stand();
// de volgende winkel is ver weg: nog geen ring in beeld, wel een stip op de kaart
assert.deepEqual([w.mee, w.geld, w.ronde, w.af, w.stippen], [false, 3 * PAKJE, 1, [], 1]);

// ---- de andere rondes ----
for (const r of [1, 2]) {
  const { winkel, naar } = RONDES[r];
  await loop(winkel.x, winkel.z);
  assert.equal((await stand()).mee, true, 'ophalen in ronde ' + r);
  for (const q of naar) await loop(q.x, q.z);
}
w = await stand();
assert.deepEqual(
  [w.geld, w.ronde, w.af, w.mee],
  [PAKJES * PAKJE, 0, [], false],
  'alles bezorgd, en weer van voren af aan',
);

// ---- en daarvan koop je een trekker ----
assert.ok(await p.evaluate(() => __md.PR.koop('trekker')), 'de trekker is te betalen');
assert.ok((await stand()).geld >= 0);

// ---- een andere missie: alles weg ----
await p.evaluate(() => {
  __md.MI.volg(null);
  __frame(3);
});
w = await stand();
assert.deepEqual([w.ringen, w.stippen, w.arm, w.ligt], [0, 0, 0, '000000']);
await b.close();
s.stop();
console.log('pakjes bezorgen klopt' + (MOB ? ' op een telefoon' : ''));
