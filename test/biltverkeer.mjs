// Het verkeer in Bilthoven en De Bilt: zitten de straten aan elkaar, blijft iedereen op de weg, en rijdt er echt iemand?
// Zie bouw/biltwegen.py.
//   node test/biltverkeer.mjs          REKEN=1  alleen het rekenwerk
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { ASFALT, BiltGrond } from '../src/biltgrond.js';
import { Route, Wegennet } from '../src/wegennet.js';
import { browser, server, WERK, WORTEL } from './gereedschap.mjs';

const lees = (n) => fs.readFileSync(path.join(WORTEL, 'public/data', n)),
  json = (n) => JSON.parse(lees(n)),
  land = json('bilt/land.json'),
  grond = new BiltGrond(
    land.vakken,
    land.vakken.map(([x, y]) => Uint8Array.from(gunzipSync(lees(`bilt/${x}_${y}.bin`))).buffer),
  ),
  maak = () => new Wegennet(json('buiten_wegen.json'), [-600, -500, 550, 450]),
  kern = { los: true, ...json('kern/land.json') },
  bilt = json('bilt/net.json');

// in welke volgorde het land ook komt, er gaan evenveel wegen open
const open = (L) => {
  const W = maak();
  for (const w of L) W.erbij(w);
  return W.wegen.filter((q) => q.richting !== 2).length;
};
assert.equal(open([kern, bilt]), open([bilt, kern]));
const W = maak(),
  los = W.wegen.length;
W.erbij(kern);
const n = W.wegen.length;
W.erbij(bilt);
const van = W.wegen.slice(n),
  auto = van.filter((q) => W.mag(q, false));
console.log(
  `${van.length} wegen erbij, ${auto.length} voor auto's; aan elkaar ${Math.round(Math.max(...auto.map((q) => W.samen(q, false))) / 1000)} km`,
);
const aan = Math.max(...auto.map((q) => W.samen(q, false)));
assert.ok(aan > 90000, 'de straten zitten niet aan elkaar');
// je komt er vanaf Maartensdijk
assert.ok(
  W.wegen.slice(0, los).some((q) => W.mag(q, false) && W.samen(q, false) === aan),
  'geen weg naar Maartensdijk',
);

// op elke plek waar iemand kan beginnen, ook vlak voor een doodlopend eind, ligt meteen een route
let begin = 0;
for (const fiets of [false, true])
  for (const q of W.wegen) {
    if (!W.mag(q, fiets) || q.lang < 24) continue;
    const eind = q.lang - W.hap(q, q.e);
    for (const s of [12, eind - 0.02, eind, eind + 0.02, q.lang - 6])
      for (const om of q.richting ? [false] : [false, true]) {
        const r = new Route(W, { q, s, om }, fiets);
        r.verder(0, 60);
        const p = r.op(0);
        assert.ok(Number.isFinite(p.x + p.z) && r.P.length > 1, 'geen route');
        begin++;
      }
  }
console.log(begin, 'beginplekken goed');

// ritten op goed geluk: bijna nooit van de weg, nooit door een huis
let zaad = 7;
const gok = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647;
for (const fiets of [false, true]) {
  let punten = 0,
    berm = 0,
    huis = 0,
    vast = 0,
    keer = 0;
  const p = {};
  for (let i = 0; i < 400; i++) {
    const q = van[Math.floor(gok() * van.length)];
    if (!W.mag(q, fiets) || q.lang < 24 || W.samen(q, fiets) < 700) continue;
    const r = new Route(W, { q, s: q.lang / 2, om: q.richting ? false : gok() < 0.5 }, fiets, gok);
    keer++;
    for (let s = 2; s < 400 && !(r.eind && s > r.tot - 3); s += 2) {
      r.verder(s, 60);
      r.op(s, p);
      const c = grond.cel(p.x, p.z);
      if (!c) continue;
      punten++;
      if (c < ASFALT) berm++;
      if (c >= 64 && c < ASFALT) huis++;
      if (c >= ASFALT && c & 1) vast++;
    }
  }
  console.log(
    fiets ? 'fietsers' : "auto's",
    keer,
    'ritten,',
    punten,
    'punten,',
    berm,
    'in de berm,',
    huis,
    'in een huis,',
    vast,
    'tegen iets aan',
  );
  assert.ok(keer > 60);
  assert.ok(berm / punten < 0.03, 'te vaak van de weg');
  assert.ok(huis / punten < 0.002, 'door een huis');
  assert.ok(vast / punten < 0.01, 'tegen een paal of een geparkeerde auto');
}
if (process.env.REKEN) process.exit(0);

const s = await server(),
  b = await browser(),
  mob = !!process.env.MOB,
  p = await (
    await b.newContext(
      mob
        ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
        : { viewport: { width: 1280, height: 720 } },
    )
  ).newPage(),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
await p.addInitScript(() => {
  window.requestAnimationFrame = (f) => {
    window.__f = f;
    return 1;
  };
  window.__stap = (n, blind) => {
    const { M } = window.__md,
      teken = M.teken;
    window.__t ??= performance.now() + 1e4;
    for (let i = 0; i < n; i++) {
      if (blind && i % 10) M.teken = () => {};
      window.__f?.((window.__t += 1000 / 30));
      M.teken = teken;
    }
  };
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.click('#loop');
await p.waitForFunction(() => window.__md?.V?.klaar && !!__md.M.wegennet, null, { polling: 200 });
await p.evaluate(() => __stap(1));
await p.waitForFunction(() => __md.M.buitenKlaar, null, { polling: 300, timeout: 120000 });
for (const [naam, x, z, kijk] of [
  ['bilthoven', 1060, 3560, 0.3],
  ['debilt', -300, 5250, 0.4],
]) {
  await p.evaluate(
    async ([x, z, kijk]) => {
      await __md.M.rondom(x, z);
      __md.S.zet(x, z, kijk);
    },
    [x, z, kijk],
  );
  const r = await p.evaluate(() => {
    __stap(600, true);
    const L = __md.V.buiten.stukken,
      voor = L.map((a) => [a.x, a.z]),
      rijdt = new Map(L.map((a) => [a, 0]));
    __stap(240, true);
    let weg = 0,
      op = 0;
    L.forEach((a, i) => {
      if (a.weg) return;
      rijdt.set(a, Math.hypot(a.x - voor[i][0], a.z - voor[i][1]));
      op++;
      if (__md.M.buiten.op(a.x, a.z)?.soort(a.x, a.z) !== 1) weg++;
    });
    return { n: L.length, op, weg, rijden: [...rijdt.values()].filter((d) => d > 5).length };
  });
  console.log(naam, JSON.stringify(r));
  assert.ok(r.n >= (mob ? 3 : 6), 'te weinig verkeer');
  assert.ok(r.rijden >= (mob ? 1 : 3), 'ze staan stil');
  assert.ok(r.weg <= 1, 'naast de weg');
  await p.evaluate(() => __stap(3));
  await p.screenshot({ path: path.join(WERK, `biltverkeer_${naam}${mob ? '_mob' : ''}.png`) });
}
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
