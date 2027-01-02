// node test/bilt.mjs — grens, tegelnaden, de twee winkelstraten en de sprong vanaf de kaart.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pakUit } from '../src/buiten.js';
import { gunzipSync } from 'node:zlib';
import { BiltGrond, PLAATSEN, ASFALT, KLINKER } from '../src/biltgrond.js';
import { Bilt } from '../src/bilt.js';
import { Vooruit } from '../src/vooruit.js';
import { Wegennet } from '../src/wegennet.js';
import { browser, server, WORTEL } from './gereedschap.mjs';

const lees = (naam) => fs.readFileSync(path.join(WORTEL, 'public/data/bilt', naam));
const data = JSON.parse(lees('land.json'));
const grond = new BiltGrond(
  data.vakken,
  data.vakken.map(([x, y]) => Uint8Array.from(gunzipSync(lees(x + '_' + y + '.bin'))).buffer),
);
const net = new Wegennet(data, [-600, -500, 550, 450]);

// Zonder volgend beeld moet het laden uit de lucht doorgaan. Wie landt, haalt geen verdere vakken meer op.
{
  const vooruit = new Vooruit(),
    b = new Bilt({ vooruit, sc: { add() {} }, U: { uBilt: { value: {} } }, G: { krap: 1 } }),
    vakken = [5000, 4000, 3000, 2000, 1100].map((links) => ({ links, boven: 0, w: 100, h: 100 })),
    volgorde = [],
    klaar = [];
  b.grond = { vakken };
  b.vak = (q) => {
    volgorde.push(q.links);
    return new Promise((r) => {
      klaar.push(() => {
        q.staat = true;
        r(true);
      });
    });
  };
  const oog = { x: 0, y: 120, z: 0 };
  vooruit.tik(oog, 0);
  b.tik(oog, 2700);
  assert.deepEqual(volgorde, [1100, 2000, 3000]);
  klaar[0]();
  await vakken.at(-1).bezig;
  assert.deepEqual(volgorde, [1100, 2000, 3000, 4000]);
  vooruit.tik({ ...oog, y: 2 }, 100);
  for (const af of klaar.slice(1)) af();
  await Promise.all(vakken.map((q) => q.bezig));
  assert.equal(volgorde.length, 4);
  // De straatranden en tuinen komen alleen mee aan de kant waar je heen vliegt.
  const rand = [],
    tuin = [];
  b.randen = (q) => rand.push(q.links);
  b.tuin = (q) => tuin.push(q.links);
  for (let i = 1; i <= 20; i++) vooruit.tik({ ...oog, x: (i - 20) * 10 }, 100 + 50 * i);
  b.tik(oog, 2700);
  assert.deepEqual(rand, [1100]);
  assert.deepEqual(tuin, [1100]);
  klaar.at(-1)();
  await vakken[0].bezig;
}

for (const p of PLAATSEN) {
  const z = -p.y;
  assert.equal(grond.cel(p.x, z), p.x < 0 ? ASFALT : KLINKER);
  assert.equal(grond.vast(p.x, z), false);
  assert.equal(net.naam(p.x, z), p.naam.split(' · ')[1]);
  for (let i = 0; i < 18; i += 0.25) {
    const k = (p.k * Math.PI) / 180;
    assert.equal(
      grond.vast(p.x + Math.sin(k) * i, z - Math.cos(k) * i),
      false,
      p.naam + ' vrij voor de speler op ' + i + ' m',
    );
  }
}
for (const [x, z] of [
  [0, 0],
  [1526, 2285.9],
  [-1500, 3000],
  [1500, -6500],
  [-2500, 5250],
  [3200, 5500],
  [2000, 8150],
]) {
  assert.ok(!grond.heeft(x, z), 'buiten het nieuwe land of al bebouwd ' + x + ',' + z);
  const [a, b] = grond.klem(x, z, 20);
  for (const [u, v] of [
    [0, 0],
    [-20, 0],
    [20, 0],
    [0, -20],
    [0, 20],
  ])
    assert.ok(grond.heeft(a + u, b + v));
}
for (const x of [1526, 2047.9, 2048])
  for (const z of [2286, 3214, 4095.9, 4096]) assert.ok(grond.heeft(x, z), 'naad bij ' + x + ',' + z);
// TOP10NL laat bij beide spoortunnels de weg op maaiveldhoogte even weg.
for (const [x, z, naam] of [
  [551, 3472, 'Leyenseweg'],
  [1242, 3172, 'Soestdijkseweg Noord'],
]) {
  assert.equal(net.naam(x, z), naam);
  const weg = net.wegen.find(
    (w) => net.namen[w.naam - 1] === naam && w.P.some(([u, v]) => Math.hypot(u - x, v - z) < 22),
  );
  assert.ok(weg);
  for (let d = 0; d < weg.lang; d += 0.5) {
    const [u, v] = net.op(weg, d, 0, false);
    if (Math.hypot(u - x, v - z) < 21)
      assert.equal(grond.soort(u, v), 1, naam + ' moet over de hele breedte van het spoor doorlopen');
  }
}
let aantal = 0;
for (const q of grond.vakken) {
  assert.equal(q.bomen.byteLength % 8, 0);
  if (q.n) {
    const buf = gunzipSync(lees(q.x + '_' + q.y + '_huizen.bin'));
    const n = buf.readUInt32LE();
    let bytes = 4 + 16 * n;
    for (let i = 0; i < n; i++) bytes += 24 * buf.readUInt32LE(12 + i * 16) + 2 * buf.readUInt32LE(16 + i * 16);
    assert.equal(bytes, buf.byteLength);
    // uitgepakt wijst elke hoek naar een hoekpunt van zijn eigen vak
    const heel = pakUit(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)),
      kop = new Uint32Array(heel, 4, n * 4);
    let hoek = 4 + 16 * n;
    for (let i = 0; i < n; i++) hoek += 24 * kop[i * 4 + 2];
    for (let i = 0; i < n; i++) {
      const I = new Uint16Array(heel, hoek, kop[i * 4 + 3]);
      assert.ok(I.every((k) => k < kop[i * 4 + 2]));
      hoek += I.byteLength;
    }
  }
  aantal += q.n;
}
assert.ok(aantal > 17000, 'niet elk pand staat er');
console.log(aantal, 'panden in', data.vakken.length, 'vakken. Grens, aansluitingen en rijbaan goed.');
if (!process.argv.includes('kaart')) process.exit(0);

// Ook de echte kaart testen. Geen doorlopende beelden nodig voor springen, net als in kaart.mjs.
const s = await server(),
  b = await browser();
try {
  const p = await b.newPage({ viewport: { width: 980, height: 640 } });
  const fouten = [],
    verzoeken = [];
  p.on('pageerror', (e) => fouten.push(e.message));
  p.on('request', (r) => {
    if (r.url().includes('/data/bilt/')) verzoeken.push(r.url());
  });
  await p.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem('md_geluid', 'false');
  });
  await p.goto(s.url + '?modus=sandbox#-300,-430,90');
  const wacht = (fn, arg) => p.waitForFunction(fn, arg, { timeout: 120000, polling: 100 });
  await wacht(() => window.__md?.M.G?.P && __md.M.buitenKlaar);
  assert.deepEqual(verzoeken, []);
  for (const plaats of PLAATSEN) {
    await p.evaluate(() => document.querySelector('#k_kaart').click());
    await wacht(() => __md.M.bilt?.grond && document.querySelector('#kaart').open);
    const knop = p.locator('#plekken button').filter({ hasText: plaats.naam });
    assert.equal(await knop.count(), 1);
    assert.equal((await p.locator('#spelden button').filter({ visible: true }).count()) > 0, true);
    await knop.click();
    await wacht(
      ({ x, y }) => !document.querySelector('#kaart').open && Math.hypot(__md.S.x - x, __md.S.z + y) < 5,
      plaats,
    );
    const hier = await p.evaluate(() => {
      const { M, S } = __md;
      M.bilt.tik({ x: S.x, z: S.z, y: 2 }, 500);
      return [M.naam(S.x, S.z), M.vast(S.x, S.z), M.bilt.g.children.some((m) => m.visible), M.opLand(S.x, S.z, 15)];
    });
    assert.deepEqual(hier, [plaats.naam.split(' · ')[1], false, true, true]);
    console.log(plaats.naam, 'bereikbaar');
  }
  assert.deepEqual(fouten, []);
} finally {
  await b.close();
  s.stop();
}
