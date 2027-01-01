// Verkeer door de spoortunnels in Bilthoven: blijven auto's en fietsers op hun strook, volgen ze de helling, en rijden ze in het
// spel echt onder het spoor door zonder de speler op de brug te zien? Zie bouw/biltwegen.py en src/buitenverkeer.js.
//   node test/tunnelverkeer.mjs          beeld  maakt ook een plaatje in werk          REKEN=1  alleen het rekenwerk
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Tunnels } from '../src/tunnels.js';
import { Route, Wegennet } from '../src/wegennet.js';
import { browser, server, WERK, WORTEL } from './gereedschap.mjs';

const lees = (n) => JSON.parse(fs.readFileSync(path.join(WORTEL, 'public/data', n))),
  T = new Tunnels(lees('tunnels.json')),
  net = new Wegennet(lees('bilt/net.json'), [-800, -1500, 1000, 900]),
  onder = net.wegen.filter((q) => q.onder);
assert.equal(onder.length, 4);
assert.ok(onder.every((q) => q.richting !== 2));
for (const fiets of [false, true]) {
  let punten = 0,
    muur = 0,
    sprong = 0,
    diepst = 0,
    breed = fiets ? 0.35 : 0.9;
  for (const q of onder.filter((q) => fiets || !q.s))
    for (const om of [false, true])
      for (let keer = 0; keer < 4; keer++) {
        const r = new Route(net, { q, s: 3, om }, fiets);
        let y = null;
        for (let s = 1; s < q.lang + 60; s += 0.5) {
          r.verder(s, 60);
          if (s > r.tot - 1) break;
          const p = r.op(s),
            h = T.hoogte(p.x, p.z, r.onder(s) ? -9 : 0) ?? 0;
          diepst = Math.min(diepst, h);
          if (y !== null && Math.abs(h - y) > 0.15) sprong++;
          y = h;
          punten++;
          for (const o of [-breed, breed])
            if (h < -0.5 && T.vast(p.x + Math.cos(p.kijk) * o, p.z - Math.sin(p.kijk) * o, h)) muur++;
        }
      }
  console.log(
    fiets ? 'fietsers' : "auto's",
    punten,
    'punten,',
    muur,
    'in een muur,',
    sprong,
    'sprongen, diepst',
    diepst,
  );
  assert.ok(diepst < -5);
  assert.ok(muur / punten < 0.005, 'door een muur');
  assert.ok(sprong / punten < 0.002, 'de hoogte springt');
}
if (process.env.REKEN) process.exit(0);

const s = await server(),
  b = await browser(),
  p = await b.newPage({ viewport: { width: 1280, height: 720 } }),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
await p.addInitScript(() => {
  window.requestAnimationFrame = (f) => ((window.__f = f), 1);
  window.__stap = (n) => {
    window.__t ??= performance.now() + 1e4;
    for (let i = 0; i < n; i++) window.__f?.((window.__t += 1000 / 30));
  };
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
  localStorage.setItem('md_tijdstip', '"middag"');
});
await p.goto(s.url);
await p.click('#loop');
await p.waitForFunction(() => window.__md?.V?.klaar, null, { polling: 200, timeout: 120000 });
await p.evaluate(() => __stap(1));
await p.waitForFunction(() => __md.M.buitenKlaar, null, { polling: 200, timeout: 120000 });
for (const [naam, x, z, kijk] of [
  ['Leyenseweg', 558, 3477, 0],
  ['Soestdijkseweg Noord', 1256, 3166, 0],
]) {
  await p.evaluate(
    async ([x, z, kijk]) => {
      const { M, S, V } = __md;
      await M.rondom(x, z);
      await M.bilt.laad();
      S.zet(x + 20, z + 20, kijk);
      for (let i = 0; i < 200 && !V.buiten?.net.wegen.some((q) => q.onder); i++) {
        __stap(1);
        await new Promise((r) => setTimeout(r, 100));
      }
    },
    [x, z, kijk],
  );
  // een auto aan het begin van de tunnel, en kijken hoe hij eronderdoor gaat terwijl er iemand op de brug staat
  const r = await p.evaluate(
    async ([naam, x, z]) => {
      const { M, V } = __md,
        B = V.buiten,
        net = B.net,
        q = net.wegen.find((q) => q.onder && !q.s && net.namen[q.naam - 1] === naam),
        a = B.L.find((a) => a.auto),
        fout = [];
      for (const c of B.L) B.weghalen(c);
      const proef = B.net.plekken;
      B.net.plekken = () => [{ q, s: 12, om: false, x: 0, z: 0 }];
      const oog = M.cam.position,
        oud = oog.clone();
      oog.set(x, 2, z);
      B.nieuw(a, oog, true);
      B.net.plekken = proef;
      let diepst = 0,
        tijd = 0,
        botst = 0;
      const jij = { x, z, vx: 0, vz: 0, maat: [0.6, 0.6, 1.8], h: 0 };
      while (tijd < 60 && !a.weg && a.s < q.lang - 8) {
        B.rijd(a, [{ ...jij, eigen: true }], 1 / 30);
        tijd += 1 / 30;
        if (a.y < diepst) {
          diepst = a.y;
          if (a.y < -2.5 && B.raak(a.x, a.z, 0)) botst++;
          if (!B.raak(a.x, a.z, a.y)) fout.push('je rijdt in de tunnel door hem heen');
        }
      }
      oog.copy(oud);
      return [diepst.toFixed(2), tijd.toFixed(1), botst, fout[0] || 'goed', a.s > q.lang - 9].join();
    },
    [naam, x, z],
  );
  console.log(naam, r);
  const [diepst, tijd, botst, wat, door] = r.split(',');
  assert.ok(+diepst < -4.5 && +tijd < 59 && botst === '0' && wat === 'goed' && door === 'true', r);
}
if (process.argv[2] === 'beeld') {
  fs.mkdirSync(WERK, { recursive: true });
  await p.evaluate(async () => {
    const { M, V } = __md,
      B = V.buiten,
      q = B.net.wegen.find((q) => q.onder && !q.s && B.net.namen[q.naam - 1] === 'Leyenseweg'),
      f = B.net.wegen.find((q) => q.onder && q.s && B.net.namen[q.naam - 1] === 'Leyenseweg'),
      oud = B.net.plekken;
    await M.rondom(530, 3440);
    __md.S.zet(530, 3440, -0.4);
    for (const c of B.L) B.weghalen(c);
    let n = 0;
    for (const a of B.L) {
      const q0 = a.fiets ? f : q,
        s0 = a.fiets ? q0.lang - 95 - 9 * (n - 8) : 108 + 16 * n,
        om = n % 2 > 0;
      B.net.plekken = () => Array(20).fill({ q: q0, s: om ? q0.lang - s0 : s0, om, x: 1e5 + 99 * n, z: 0 });
      if (n < 5 || a.fiets) B.nieuw(a, M.cam.position, true);
      n++;
    }
    B.net.plekken = oud;
    for (let i = 0; i < 6; i++) M.teken(531, -1.2, 3434, Math.PI + 0.42, -0.08, 0.03);
    B.bij(M.cam.position, 1);
    for (let i = 0; i < 6; i++) M.teken(531, -1.2, 3434, Math.PI + 0.42, -0.08, 0.03);
  });
  await p.addStyleTag({ content: 'body > :not(canvas) { visibility: hidden }' });
  await p.screenshot({ path: path.join(WERK, 'tunnelverkeer.png') });
}
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
