// node test/kernen.mjs — Westbroek, Groenekan en Hollandsche Rading: ligt het land binnen de grens, sluit het aan op het land dat er
// al lag, staat er niets op de weg of het spoor, en kloppen de bestanden met huizen?
// Met `kaart` erachter springt een bezoeker via de grote kaart naar elke plek, met MOB=1 als telefoon.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GRAS, Vlakte, WEG } from '../src/buiten.js';
import { KernGrond, leesVak, PLAATSEN } from '../src/kerngrond.js';
import { Rijdek } from '../src/rijdek.js';
import { Wegennet } from '../src/wegennet.js';
import { kudde } from '../src/weidevee.js';
import { browser, server, WORTEL } from './gereedschap.mjs';

const lees = (n) => fs.readFileSync(path.join(WORTEL, 'public/data', n)),
  json = (n) => JSON.parse(lees(n)),
  bin = (n) => Uint8Array.from(gunzipSync(lees(n))),
  land = json('kern/land.json'),
  rand = json('dorp.json').rand,
  G = new KernGrond(land.hoek, land.vakken, bin('kern/grens.bin')),
  dak = new Uint8Array(1024 ** 2),
  stof = new Uint8Array(1),
  // het oude land, ruimer dan normaal: tot aan de rand waar het nieuwe begint
  buiten = new Vlakte(-2324, 1770, [-2324, -2326, 1772, 1770], bin('buiten_grond.bin').buffer, dak, stof),
  noord = new Vlakte(-1250, 5826, [-1250, 1730, 2846, 5826], bin('noord_grond.bin').buffer, dak, stof),
  oud = (x, z) => (noord.heeft(x, z) ? noord : buiten.heeft(x, z) ? buiten : null);
for (const q of G.vakken) q.d = leesVak(bin(`kern/l_${q.i}_${q.j}.bin`).buffer, G.maat);
const net = new Wegennet(json('buiten_wegen.json'), rand);
net.erbij(json('noord_wegen.json'));
const eigen = net.wegen.length; // vanaf dit nummer zijn de wegen van het nieuwe land
net.erbij({ ...land, los: true });

// ---- de grens ----
/** ligt een punt binnen de gemeentegrens; de lijn op de kaart is tot op vier meter recht getrokken */
const P = land.gemeente,
  binnen = (x, y) => {
    let in_ = false;
    for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2)
      if (P[i + 1] > y !== P[j + 1] > y && x < P[i] + ((P[j] - P[i]) * (y - P[i + 1])) / (P[j + 1] - P[i + 1]))
        in_ = !in_;
    return in_;
  },
  rondom = (x, y, d) =>
    [0, 1, 2, 3, 4, 5, 6, 7].some((k) => binnen(x + d * Math.cos(k * 0.785), y + d * Math.sin(k * 0.785)));
let opp = 0;
for (let z = G.rand[1] * -1 - G.hoog * G.maat; z < -G.rand[1]; z += 16)
  for (let x = G.rand[0]; x < G.rand[2]; x += 16) {
    if (!G.heeft(x, z)) continue;
    opp += 256;
    assert.ok(binnen(x, -z) || rondom(x, -z, 9), `land buiten de gemeente bij ${x}, ${-z}`);
  }
assert.ok(opp > 23e6 && opp < 25e6, 'het land is ' + (opp / 1e6).toFixed(1) + ' km2 groot');
for (const [x, z] of [
  [0, 0],
  [-6300, 3500],
  [-3500, 6000],
  [500, 4000],
]) {
  assert.ok(!G.heeft(x, z));
  const [a, b] = G.klem(x, z, 20);
  assert.ok(G.heeft(a, b) && G.heeft(a - 20, b) && G.heeft(a, b + 20));
}

// ---- de naden: nergens een kier, en een weg die over de rand loopt gaat aan de andere kant verder ----
for (const [x, z, dx, dz] of [
  ...Array.from({ length: 4096 }, (_, i) => [-2324, i - 1770 + 0.5, 1, 0]),
  ...Array.from({ length: 2040 }, (_, i) => [i - 2324 + 0.5, 2326, 0, -1]),
  ...Array.from({ length: 1060 }, (_, i) => [i - 2324 + 0.5, -1770, 0, 1]),
  ...Array.from({ length: 1020 }, (_, i) => [-1250, i - 2790 + 0.5, 1, 0]),
]) {
  if (!G.heeft(x - dx * 1.5, z - dz * 1.5)) continue;
  for (const d of [-1, -0.1, 0, 0.1, 1]) {
    const [u, v] = [x + dx * d, z + dz * d];
    assert.ok(G.heeft(u, v) || oud(u, v), `een kier bij ${u}, ${-v}`);
  }
}
let naden = 0;
for (const L of net.knoop.values()) {
  if (!L.some((q) => q.i < eigen) || !L.some((q) => q.i >= eigen)) continue;
  naden++;
  for (const q of L.filter((w) => !w.s && w.lang > 24)) {
    const om = net.knoop.get(q.a) !== L,
      op = [2, 4, 6, 8, 10, 12].map((d) => net.op(q, d, 0, om)).filter(([x, z]) => G.heeft(x, z) || oud(x, z)),
      weg = op.filter(([x, z]) => (G.heeft(x, z) ? G : oud(x, z)).soort(x, z) === WEG);
    assert.ok(op.length < 6 || weg.length > 2, `${net.namen[q.naam - 1]} houdt op bij ${op[0]?.map(Math.round)}`);
  }
}
assert.ok(naden >= 8, 'te weinig wegen gaan over de naad: ' + naden);

// ---- op de weg en het spoor staat niets ----
const dek = new Rijdek(json('a27.json').stroken, [-9e4, -9e4, 9e4, 9e4], () => false),
  spoor = json('spoor.json').sporen.map((l) => {
    let x = 0,
      y = 0;
    const uit = [];
    for (let i = 0; i < l.length; i += 2) uit.push([(x += l[i]) / 100, -(y += l[i + 1]) / 100]);
    return uit;
  }),
  tot = (L, x, z) =>
    Math.min(
      ...L.slice(1).map(([bx, bz], i) => {
        const [ax, az] = L[i],
          ux = bx - ax,
          uz = bz - az,
          t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1)));
        return Math.hypot(x - ax - ux * t, z - az - uz * t);
      }),
    );
let bomen = 0;
for (const q of G.vakken) {
  assert.equal(q.d.bomen.byteLength % 8, 0);
  const b = new DataView(q.d.bomen);
  for (let i = 0; i < b.byteLength; i += 8) {
    const x = b.getInt16(i, true) / 4,
      z = -b.getInt16(i + 2, true) / 4;
    bomen++;
    assert.ok(!dek.bij(x, z).some((p) => p.d < p.b), `een boom op de A27 bij ${x}, ${-z}`);
    if (x > -3400 && x < -2000)
      assert.ok(
        spoor.every((L) => tot(L, x, z) > 2.5),
        `een boom op het spoor bij ${x}, ${-z}`,
      );
  }
}
assert.ok(bomen > 25000 && bomen < 90000, bomen + ' bomen');
// tussen de rails ligt ballast, en je kunt er alleen op de overweg langs
let bedding = 0;
for (const L of spoor)
  for (const [x, z] of L) {
    if (!G.heeft(x, z) || G.soort(x, z) === WEG) continue;
    bedding++;
    assert.equal(G.stof(x, z) >> 4, 7, `geen ballast op het spoor bij ${x}, ${-z}`);
    assert.ok(G.vast(x, z), `je kunt over het spoor lopen bij ${x}, ${-z}`);
  }
assert.ok(bedding > 30, 'er ligt geen spoor in Groenekan');
// in het midden van een rijbaan loop je nergens tegenaan
let meters = 0,
  vast = 0;
for (const w of net.wegen) {
  if (w.s || w.richting === 2) continue;
  for (let s = 6; s < w.lang - 6; s += 4) {
    const [x, z] = net.op(w, s, 0, false);
    if (!G.heeft(x, z)) continue;
    meters += 4;
    if (G.vast(x, z)) vast += 4;
  }
}
assert.ok(meters > 25000, 'er ligt maar ' + meters + ' m weg');
assert.ok(vast / meters < 0.004, `op ${vast} van de ${meters} m weg staat iets in het midden`);

// ---- koeien en schapen, ook in de smalle weilanden ----
let kuddes = 0;
const alles = {
  soort: (x, z) => (G.heeft(x, z) ? G : oud(x, z))?.soort(x, z),
  stof: (x, z) => (G.heeft(x, z) ? G.stof(x, z) : 0),
  smal: () => G.smal,
};
for (let i = Math.floor(G.rand[0] / 170); i < 0; i++)
  for (let j = Math.floor(-G.rand[3] / 170); j < -G.rand[1] / 170; j++) {
    if (!G.heeft((i + 0.5) * 170, (j + 0.5) * 170)) continue;
    const L = kudde(i, j, alles, (x, z) => G.heeft(x, z) && !G.vast(x, z));
    if (L.length) kuddes++;
    for (const d of L) assert.ok(!G.vast(d.x, d.z) && G.soort(d.x, d.z) === GRAS, `een dier in de sloot of op de weg`);
  }
assert.ok(kuddes > 200 && kuddes < 400, kuddes + ' kuddes');

// ---- de plekken op de kaart ----
for (const p of PLAATSEN) {
  const z = -p.y,
    k = (p.k * Math.PI) / 180,
    bij = G.heeft(p.x, z) ? G : oud(p.x, z);
  assert.ok(bij, p.naam + ' ligt nergens op');
  for (let i = 0; i < 8; i += 0.25)
    assert.ok(!bij.vast(p.x + Math.sin(k) * i, z - Math.cos(k) * i), `${p.naam}: je loopt na ${i} m ergens tegenaan`);
}

// ---- de huizen ----
const lijst = json('kern/huizen.json');
let driehoeken = 0;
for (const [naam, delen] of Object.entries(lijst)) {
  const maat = fs.statSync(path.join(WORTEL, 'public/data/kern', naam + '.bin')).size;
  assert.equal(delen.at(-1)[0] + delen.at(-1)[1], maat, naam + ' is niet zo lang als in de lijst staat');
  driehoeken += delen.length;
}
for (const dorp of ['westbroek', 'groenekan', 'rading']) assert.ok(Object.keys(lijst).some((n) => n.startsWith(dorp)));
// teksten op de borden
const teksten = ['dorp', 'buiten_ding', 'noord_ding', 'wijzers', 'kern/ding'].flatMap((n) => json(n + '.json').namen),
  ding = json('kern/ding.json');
for (const n of ['naambord', 'kombord'])
  for (let i = 3; i < ding[n].length; i += 4) assert.ok(teksten[ding[n][i]], 'een bord zonder tekst');
console.log(
  `${(opp / 1e6).toFixed(1)} km2 land, ${naden} wegen over de naden, ${Math.round(meters / 1000)} km weg, ${bomen} bomen, ${kuddes} kuddes, ${driehoeken} blokken huizen: klopt`,
);
if (!process.argv.includes('kaart')) process.exit(0);

// ---- via de grote kaart naar elke plek ----
const s = await server(),
  b = await browser();
try {
  const p = await b.newPage({ viewport: process.env.MOB ? { width: 844, height: 390 } : { width: 980, height: 640 } }),
    fouten = [],
    gehaald = [];
  p.on('pageerror', (e) => fouten.push(e.message));
  p.on('request', (r) => r.url().includes('/data/kern/') && gehaald.push(r.url().split('/').pop()));
  await p.addInitScript(() => {
    window.requestAnimationFrame = () => 0;
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem('md_geluid', 'false');
  });
  await p.goto(s.url + '?modus=sandbox#-300,-430,90');
  const wacht = (fn, arg) => p.waitForFunction(fn, arg, { timeout: 120000, polling: 100 });
  await wacht(() => window.__md?.M.G?.P && __md.M.buitenKlaar);
  assert.deepEqual(gehaald, [], 'in het dorp hoeft het andere land niet opgehaald te worden');
  for (const plaats of PLAATSEN) {
    await p.evaluate(() => document.querySelector('#k_kaart').click());
    await wacht(() => __md.M.kernland?.klaar && document.querySelector('#kaart').open);
    await p.locator('#plekken button').filter({ hasText: plaats.naam }).click();
    await wacht(
      ({ x, y }) => !document.querySelector('#kaart').open && Math.hypot(__md.S.x - x, __md.S.z + y) < 5,
      plaats,
    );
    const hier = await p.evaluate(() => {
      const { M, S } = __md;
      return [M.vast(S.x, S.z), M.opLand(S.x, S.z, 15), M.naam(S.x, S.z)];
    });
    assert.deepEqual(hier.slice(0, 2), [false, true], plaats.naam);
    console.log(plaats.naam, 'bereikbaar;', hier[2]);
  }
  assert.equal(await p.locator('#gemeente path').count(), 1, 'de gemeentegrens staat niet op de kaart');
  assert.deepEqual(fouten, []);
} finally {
  await b.close();
  s.stop();
}
