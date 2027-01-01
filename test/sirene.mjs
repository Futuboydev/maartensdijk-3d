// Gaat het verkeer opzij voor de brandweerwagen, zonder te botsen, en rijdt daarna alles weer door?
//   node test/sirene.mjs          ZAAD=2 = met ander toeval
import assert from 'node:assert/strict';
import { browser, luister, server } from './gereedschap.mjs';
import { maakPlaats, nadert } from '../src/sirene.js';

{
  const q = [{ x: 0, z: 0, kijk: 0 }]; // rijdt naar -z
  assert.ok(nadert(q, 2, -50) && nadert(q, 2, 4), 'ervoor of ernaast');
  assert.ok(!nadert(q, 2, 20) && !nadert(q, 2, -120) && !nadert(q, 40, -30), 'voorbij, te ver of een andere straat');
  assert.equal(nadert([], 0, 0), false);
  // een wagen die blijft staan houdt niemand eeuwig op
  const a = { x: 2, z: -30 };
  let n = 0;
  while (maakPlaats(a, q, 0.1) && n < 999) n++;
  assert.ok(n > 150 && n < 250, n + '');
  for (let i = 0; i < 60; i++) maakPlaats(a, [], 0.1);
  assert.ok(maakPlaats(a, q, 0.1), 'de volgende keer weer');
}
const s = await server(),
  b = await browser(),
  p = await b.newPage({ viewport: { width: 640, height: 360 } }),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
luister(p);
await p.addInitScript(
  (zaad) => {
    let q = zaad * 7919;
    Math.random = () => (q = (q * 48271) % 2147483647) / 2147483647;
  },
  +(process.env.ZAAD || 6),
);
await p.goto(`${s.url}test.html?k=midden&b=640&h=360&x=-1000&z=-10`);
await p.evaluate(async () => {
  await window.klaar;
  await haalLeven();
});
const r = await p.evaluate(() => {
  const K = V.verkeer,
    { L, lijn } = K,
    dt = 1 / 20,
    ligt = (a, b) => {
      // de middens van a en b in elkaars blok, met de hoeken erbij
      const c = Math.cos(b.kijk),
        s = Math.sin(b.kijk),
        [l, w] = [b.maat[0] / 2, b.maat[1] / 2];
      for (const [p, q] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
        [0, 1],
        [0, -1],
      ]) {
        const u = (a.maat[0] / 2 - 0.1) * p,
          v = (a.maat[1] / 2 - 0.05) * q,
          x = a.x - Math.sin(a.kijk) * u + Math.cos(a.kijk) * v - b.x,
          z = a.z - Math.cos(a.kijk) * u - Math.sin(a.kijk) * v - b.z;
        if (Math.abs(-s * x - c * z) < l && Math.abs(c * x - s * z) < w) return true;
      }
      return false;
    };
  /** de wagen rijdt over het midden van de Dorpsweg, zo hard als er plek is */
  const rit = (r, sirene) => {
    const w = { s: r > 0 ? 60 : lijn.lang - 20, v: 10, maat: [7.8, 2.5, 3.2] },
      u = { tijd: 0, opzij: 0, botst: [], stil: 0, rood: 0, uiterst: 0 },
      kant = new Set(),
      van = lijn.op(w.s, 0, {});
    // beginnen als er plek is
    for (let i = 0; i < 4000 && K.stukken.some((a) => Math.hypot(a.x - van.x, a.z - van.z) < 28); i++)
      K.tik(dt, null, []);
    for (; u.tijd < 300 && (r > 0 ? w.s < lijn.lang - 30 : w.s > 70); u.tijd += dt) {
      let gat = 60;
      const o = sirene ? 0 : r * 1.45; // met sirene over de streep
      for (const a of K.stukken) {
        // in een bocht is de eigen plek op de lijn nauwkeuriger dan de dichtstbijzijnde
        const [s, q, e] = a.s !== undefined && !a.route ? [a.s, a.o, 0] : lijn.bij(a.x, a.z);
        if (e > 6 || Math.abs(q - o) > (a.maat[1] + 2.5) / 2 + 0.1) continue;
        const d = (s - w.s) * r - (a.maat[0] + 7.8) / 2;
        if (d > -6) gat = Math.min(gat, d);
      }
      const mag = Math.min(17, Math.max(0, (gat - 1.5) * 0.8));
      w.v += Math.max(-9 * dt, Math.min(2.5 * dt, mag - w.v));
      if (gat < 0.8) w.v = 0;
      w.s += w.v * r * dt;
      const p = lijn.op(w.s, o, {}),
        kijk = Math.atan2(-p.dx * r, -p.dz * r),
        ik = { x: p.x, z: p.z, vx: p.dx * r * w.v, vz: p.dz * r * w.v, maat: w.maat, kijk, sirene, h: 0 };
      K.tik(dt, ik, []);
      if (w.v < 0.1) u.stil += dt;
      for (const a of L) {
        if (a.route) continue;
        if (!a.fiets && Math.abs(a.o) > 2.1) kant.add(a);
        u.uiterst = Math.max(u.uiterst, Math.abs(a.o));
      }
      // de trekker en zijn kipper zijn twee stukken die elkaar wel mogen raken
      for (const a of K.stukken) {
        if (Math.hypot(a.x - ik.x, a.z - ik.z) > 150) continue;
        if (ligt(a, ik)) u.botst.push(['wagen', a.nr, Math.round(u.tijd)]);
        for (const b of K.stukken)
          if (b.nr > a.nr && !(a.nr === 22 && b.nr === 23) && Math.hypot(a.x - b.x, a.z - b.z) < 8 && ligt(a, b))
            u.botst.push([a.nr, b.nr, Math.round(u.tijd), Math.round(a.x), Math.round(a.z)]);
      }
    }
    u.opzij = kant.size;
    u.tijd = Math.round(u.tijd);
    u.stil = Math.round(u.stil);
    u.aantal = u.botst.length;
    u.botst = u.botst.slice(0, 6);
    return u;
  };
  const uit = { met: [], zonder: [] };
  for (let i = 0; i < 8; i++) {
    for (let t = 0; t < 60; t += dt) K.tik(dt, null, []);
    if (i < 2) uit.zonder.push(rit(i % 2 ? 1 : -1, false));
    for (let t = 0; t < 60; t += dt) K.tik(dt, null, []);
    uit.met.push(rit(i % 2 ? 1 : -1, true));
  }
  // en daarna rijdt alles weer
  for (let t = 0; t < 25; t += dt) K.tik(dt, null, []);
  // wie gewoon heeft ingehaald is ook even onderweg naar zijn eigen plek, dus tien tellen kijken
  const recht = new Set();
  for (let t = 0; t < 10; t += dt) {
    K.tik(dt, null, []);
    for (const a of L)
      if (a.route || a.fiets || a.inhaal !== undefined || Math.abs(Math.abs(a.o) - 1.45) < 0.5) recht.add(a);
  }
  uit.scheef = L.length - recht.size;
  uit.rijdt = L.filter((a) => a.v > 1).length;
  uit.L = L.length;
  return uit;
});
console.log(JSON.stringify(r));
for (const u of r.met) {
  assert.equal(u.aantal, 0, 'er botst iets: ' + JSON.stringify(u.botst));
  assert.ok(u.opzij > 0, 'niemand gaat opzij');
  assert.ok(u.stil < 5, `je staat ${u.stil} tellen vast achter het verkeer`);
}
const snel = (L) => L.reduce((t, u) => t + u.tijd, 0) / L.length;
assert.ok(snel(r.met) < snel(r.zonder) * 0.8, 'met sirene ben je niet sneller');
assert.equal(r.scheef, 0, 'er blijft iemand aan de kant rijden');
assert.ok(r.rijdt > r.L * 0.7, 'het verkeer komt niet meer op gang');
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
