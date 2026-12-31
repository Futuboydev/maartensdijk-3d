// Rijhulp en schade: blijf je op de weg, rem je voor wat er staat, en wat gebeurt er als je toch iets raakt?
//   node test/schade.mjs            rekent eerst, en botst dan als bezoeker
//   MOB=1 node test/schade.mjs      als telefoon
//   BEELD=0 node test/schade.mjs    alleen rekenen
//   node test/schade.mjs beeld      met plaatjes in werk/schade_*.jpg
import path from 'path';
import assert from 'node:assert/strict';
import { dorp } from './dorp.mjs';
import { auto } from './coureur.mjs';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { SPORT } from '../src/auto.js';
import { Lijn, laadWegen } from '../src/weg.js';
import { Tempo } from '../src/tempo.js';
import { inloop } from '../src/rit.js';
import { Rijhulp } from '../src/rijhulp.js';
import { Schade, kosten, prijs, trek } from '../src/schade.js';

const DT = 1 / 60,
  { BEELD, MOB } = process.env,
  klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  hoekje = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const M = dorp();
Object.assign(M, { schans: () => 0, hinder: () => null });
const { wegen } = await laadWegen(M);
const wagen = () => Object.assign(auto({ schans: () => 0 }), { wat: SPORT, vlot: 0, M, soort: 'auto', in: {} });

// ---- een speler die wat laat en grof stuurt, over straten met geparkeerde auto's ----
function ritten(hulp) {
  const uit = { m: 0, stoten: 0, hard: 0 };
  for (const w of wegen.filter((q) => !q.s && q.h > 2.4)) {
    const L = new Lijn(w.P, 1, 6);
    if (L.lang < 110 || uit.m > 9000) continue;
    const a = wagen(),
      T = new Tempo({ stand: 'dorp' }),
      H = new Rijhulp(),
      p = L.op(6, 1);
    a.neerzetten(p.x, p.z, Math.atan2(-p.dx, -p.dz));
    if (!a.past(a.x, a.z, a.kijk)) continue;
    a.motor = true;
    a.opStoot = (k) => {
      uit.stoten++;
      if (k > 0.3) uit.hard++;
    };
    const rij = [];
    let s = 6,
      toets = 0,
      st = 0;
    for (let t = 0; t < 40 && s < L.lang - 14; t += DT) {
      let b = [1e9, s];
      for (let q = Math.max(0, s - 2); q < Math.min(L.lang, s + 8); q += 0.5) {
        const o = L.op(q, 1);
        b = Math.min(b[0], Math.hypot(o.x - a.x, o.z - a.z)) < b[0] ? [Math.hypot(o.x - a.x, o.z - a.z), q] : b;
      }
      s = b[1];
      const o = L.op(Math.min(L.lang - 1, s + 4 + a.v * 0.75), 1);
      rij.push(hoekje(Math.atan2(-(o.x - a.x), -(o.z - a.z)) - a.kijk));
      const f = rij[Math.max(0, rij.length - 16)];
      toets = Math.abs(f) > 0.09 ? -Math.sign(f) : Math.abs(f) < 0.035 ? 0 : toets;
      st = inloop(st, toets, DT);
      Object.assign(a.in, { stuur: st, gas: 1, rem: 0, hand: 0, turbo: 0 });
      T.stuur(a.in, a, DT);
      if (hulp) H.stuur(a.in, a, DT);
      const { x, z } = a;
      a.tik(DT);
      uit.m += Math.hypot(a.x - x, a.z - z);
    }
  }
  return uit;
}
{
  const [zonder, met] = [ritten(false), ritten(true)],
    per = (u) => (u.stoten / u.m) * 1000;
  console.log(
    `botsingen per km zonder hulp ${per(zonder).toFixed(1)}, met hulp ${per(met).toFixed(1)}; hard ${zonder.hard} en ${met.hard}`,
  );
  assert.ok(per(met) < per(zonder) * 0.45, 'de rijhulp scheelt te weinig botsingen');
  assert.ok(met.hard <= 1, 'met hulp nog harde klappen');
}
// ---- op een lege vlakte: een weg van zes meter in het gras ----
function weg({ muur = () => false, soort = 'auto', gras = false, stand = 'dorp' } = {}) {
  const a = wagen();
  a.soort = soort;
  a.M = {
    ...a.M,
    vast: muur,
    hinder: () => null,
    bodem: (x) => (!gras && Math.abs(x) < 3 ? 1 : 4),
    schans: () => 0,
    ophoging: () => 0,
  };
  a.neerzetten(0, 0, 0);
  a.motor = true;
  return { a, T: new Tempo({ stand }), H: new Rijhulp() };
}
function rij({ a, T, H }, tellen, pedalen, stop = () => false) {
  let t = 0;
  for (; t < tellen && !stop(a); t += DT) {
    Object.assign(a.in, { gas: 0, rem: 0, stuur: 0, hand: 0, turbo: 0 }, pedalen);
    T.stuur(a.in, a, DT);
    H.stuur(a.in, a, DT);
    a.tik(DT);
  }
  return t;
}
{
  const r = weg();
  rij(r, 5, { gas: 1 });
  rij(r, 0.25, { gas: 1, stuur: 0.8 });
  rij(r, 4, { gas: 1 });
  assert.ok(Math.abs(r.a.x) < 2.9, `na een tikje opzij van de weg: ${r.a.x.toFixed(1)}`);
  const t = rij(r, 6, { gas: 1, stuur: 1 }, (a) => Math.abs(a.x) > 4);
  assert.ok(t < 2.6, `je kunt niet meer expres van de weg: ${t.toFixed(1)} s`);
}
{
  // een muur dwars over de weg: hij remt, maar zet je niet stil
  const r = weg({ stand: 'vrij', muur: (x, z) => z < -60 });
  let klap = 0;
  r.a.opStoot = (k) => (klap = Math.max(klap, k));
  rij(r, 14, { gas: 0.6 });
  assert.ok(klap < 0.25, `te hard tegen de muur: ${klap.toFixed(2)}`);
  assert.ok(r.a.z < -55, 'hij stopt te vroeg');
  // uit is uit
  const u = weg({ stand: 'vrij', muur: (x, z) => z < -60 });
  u.H.aan = false;
  let harder = 0;
  u.a.opStoot = (k) => (harder = Math.max(harder, k));
  rij(u, 14, { gas: 0.6 });
  assert.ok(harder > 0.4, 'zonder hulp hoort dit een harde klap te zijn');
  // met een trekker in het land doet hij niets
  const l = weg({ soort: 'trekker', gras: true });
  l.a.v = 6;
  const i = { stuur: 0.4, gas: 1, rem: 0, hand: 0, turbo: 0 };
  l.H.stuur(i, l.a, DT);
  assert.equal(i.stuur, 0.4);
}
// ---- palen, borden en hekken ----
{
  const uit = [],
    { terrein } = M,
    // zes losse palen op een open stuk weiland
    zet = (x, z) => {
      const [x0, y0, w, h, r] = terrein.h || M.I.h,
        i = Math.floor((x - x0) / r),
        j = Math.floor((-z - y0) / r);
      terrein.bots[j * Math.ceil(w / 8) + (i >> 3)] |= 1 << (i & 7);
    };
  let plek;
  zoek: for (let x = -900; x < 300; x += 12)
    for (let z = -200; z < 700; z += 12) {
      let vrij = M.bodem(x, z) === 4;
      for (let a = -8; a <= 8 && vrij; a += 0.5)
        for (let b = -45; b <= 5 && vrij; b += 0.5) vrij = !M.vast(x + a, z + b);
      if (vrij) {
        plek = [x, z];
        break zoek;
      }
    }
  assert.ok(plek, 'geen open weiland gevonden');
  const [px, pz] = plek,
    lijst = (naam, l) => ({ naam, l, n: 0 }),
    paal = [px + 0.4, pz - 20, 0, 1, 0, 0];
  M.D = { L: [lijst('bord', [paal])], ververs() {} };
  zet(paal[0], paal[1]);
  assert.ok(M.vast(paal[0], paal[1]), 'de paal staat niet op de kaart');
  const S = new Schade(M, { om: (q) => uit.push(q.soort), op: (q) => uit.push('op ' + q.soort) }),
    a = wagen();
  a.opStoot = (k, om) => om || S.klap(a, k);
  const rijd = (v, tellen) => {
    a.neerzetten(px, pz, 0);
    a.motor = true;
    a.v = v;
    for (let t = 0; t < tellen; t += DT) {
      Object.assign(a.in, { gas: 0.5, rem: 0, stuur: 0, hand: 0, turbo: 0 });
      S.voor(a, DT);
      a.tik(DT);
    }
  };
  rijd(12, 2.5);
  assert.deepEqual(uit, ['bord']);
  assert.ok(a.z < pz - 21, 'hij rijdt niet door na het bord');
  assert.ok(!M.vast(paal[0], paal[1]), 'er blijft iets onzichtbaars staan');
  assert.equal(paal[3], 0);
  assert.equal(a.deuken.length, 1);
  assert.ok(a.schade > 0 && a.schade < 0.1);
  // dichtbij blijft hij liggen, ver weg komt hij terug
  for (let t = 0; t < 200; t++) S.tik(1, px, pz);
  assert.equal(S.stuk.length, 1);
  S.tik(1, px + 500, pz);
  assert.equal(paal[3], 1);
  assert.ok(M.vast(paal[0], paal[1]), 'de paal is niet terug op de kaart');
  assert.deepEqual(uit, ['bord', 'op bord']);
  // een schutting dwars: je gaat erdoorheen, en hij komt later ook terug
  for (let x = -4; x <= 4; x += 0.2) zet(px + x, pz - 30);
  M.W = { hekBij: (x, z, ruim) => (Math.abs(z - pz + 30) < ruim ? [x, pz - 30, 1, 0, false] : null) };
  paal[3] = 0;
  S.vrij(paal[0], paal[1], 0.3);
  rijd(13, 4);
  assert.equal(S.gaten.length, 1, 'geen gat in de schutting');
  assert.ok(a.z < pz - 33, `hij komt er niet doorheen: ${(a.z - pz).toFixed(1)}`);
  assert.ok(!M.vast(px, pz - 30) && M.vast(px + 3, pz - 30), 'het gat is te klein of te groot');
  for (let t = 0; t < 100; t++) S.tik(1, px, pz + 400);
  assert.ok(M.vast(px, pz - 30), 'de schutting is niet terug');
  // zachtjes: dan blijft hij heel
  rijd(3, 3);
  assert.equal(S.gaten.length, 0);
  // repareren
  assert.ok(a.schade > 0);
  S.heel(a);
  assert.deepEqual([a.schade, a.deuken.length], [0, 0]);
  assert.equal(kosten(0.1, 'auto'), 0);
  assert.ok(kosten(0.8, 'trekker') < kosten(0.8, 'auto'));
  assert.deepEqual([prijs(0), prijs(0.02), prijs(1)], [0, 5, 60]);
  assert.equal(trek(0.4), 1);
  assert.ok(trek(1) > 0.5, 'met alle schade moet hij nog rijden');
  // in een race blijft alles heel
  S.aan = false;
  S.klap(a, 1);
  assert.equal(a.schade, 0);
}
console.log('het rekenwerk klopt');
if (BEELD === '0') process.exit();

// ---- als bezoeker ----
const s = await server(),
  b = await browser(),
  p = await (
    await b.newContext(
      MOB
        ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
        : { viewport: { width: 1200, height: 675 } },
    )
  ).newPage(),
  fouten = [],
  beelden = process.argv.includes('beeld'),
  beeld = (n) => p.evaluate((n) => __frame(n), n),
  // van buiten: [vooruit, rechts, hoogte, kijkrichting vanaf de auto, omhoog]
  foto = async (naam, v, r, oog, draai, op) => {
    if (!beelden) return;
    const bewaar = {
      path: path.join(WERK, `schade_${MOB ? 'mob_' : ''}${naam}.jpg`),
      quality: 88,
      type: 'jpeg',
      timeout: 120000,
    };
    await beeld(10);
    if (v === undefined) return p.screenshot(bewaar);
    await p.evaluate(
      ([v, r, oog, draai, op]) => {
        const { M, R } = __md,
          k = R.v.kijk,
          x = R.v.x - Math.sin(k) * v + Math.cos(k) * r,
          z = R.v.z - Math.cos(k) * v - Math.sin(k) * r;
        for (let i = 0; i < 14; i++) M.teken(x, oog, z, k + draai, op, 0.03, { fov: 50 });
        M.R.getContext().finish();
      },
      [v, r, oog, draai, op],
    );
    await p.locator('canvas').first().screenshot(bewaar);
  },
  // rijden zonder te tekenen
  door = (tellen, in_ = {}) =>
    p.evaluate(
      ([tellen, in_]) => {
        const { R, SD } = __md;
        for (let t = 0; t < tellen; t += 1 / 60) {
          Object.assign(R.v.in, { gas: 0, rem: 0, stuur: 0, hand: 0, turbo: 0, tempo: null }, in_);
          SD.S.voor(R.v, 1 / 60);
          R.v.tik(1 / 60);
          SD.tik(1 / 60, R.v, R.v.x, R.v.z);
        }
        R.v.v = R.v.vz = R.v.draai = 0;
        Object.assign(R.v.in, { gas: 0, rem: 0, stuur: 0 });
        return [
          R.v.schade || 0,
          R.v.deuken?.length || 0,
          SD.S.stuk.map((q) => q.soort),
          SD.S.gaten.length,
          SD.blik.length,
        ];
      },
      [tellen, in_],
    );
p.on('pageerror', (e) => fouten.push(e.message));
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
  } catch {}
});
await p.goto(`${s.url}?modus=sandbox`);
await p.waitForFunction(() => window.__md?.SD && __md.M.compleet && __md.R.vloot.auto, null, {
  timeout: 90000,
  polling: 100,
});
await p.evaluate(() => document.querySelector('#b_auto').click());
await p.waitForFunction(() => __md.R.v?.soort === 'auto', null, { timeout: 60000, polling: 100 });
await beeld(2);
assert.equal(
  await p.evaluate(() => document.querySelector('#weghulp').ariaPressed === 'true'),
  true,
  'de rijhulp staat niet aan',
);
/** zet de auto klaar voor iets van deze soort, met een vrije aanloop, en geeft waar het staat */
const klaar = (soort) =>
  p.evaluate((soort) => {
    const { M, R, SD } = __md,
      { v } = R,
      hek = soort === 'hek',
      // een schutting met aan beide kanten ruimte
      L = hek
        ? [[-121.7, -49.2]]
        : M.D.alle(soort)
            .filter((i) => i[3] && Math.hypot(i[0], i[1]) < 700)
            .slice(5);
    for (const [x, z] of L)
      for (let n = 0; n < 16; n++) {
        const k = hek ? 1.23 : (n * Math.PI) / 8,
          op = (d) => [x + Math.sin(k) * d, z + Math.cos(k) * d];
        if (!hek && ![5, 7, 9, 11, 13].every((d) => v.past(...op(d), k))) continue;
        if (!hek && soort !== 'auto' && !v.past(...op(-5), k)) continue;
        v.neerzetten(...op(hek ? 8 : 12), k);
        SD.S.heel(v);
        return [x, z, k];
      }
    return null;
  }, soort);
const naar = async (soort, vaart) => {
  const plek = await klaar(soort);
  assert.ok(plek, 'geen plek gevonden voor ' + soort);
  await beeld(4);
  await p.evaluate((n) => ((__md.R.v.motor = true), (__md.R.v.v = n)), vaart);
};
const alleLampen = await p.evaluate(() => __md.M.D.lampen.length);
// een bord omver
await naar('bord', 12);
let r = await door(0.95);
assert.ok(r[2].includes('bord'), 'het bord staat nog');
await foto('bord_valt', 3, 7, 1.6, Math.PI / 2, -0.04);
r = await door(2);
assert.ok(r[0] > 0 && r[1] >= 1, 'geen deuk van het bord');
await foto('bord_om', 6, 5, 1.7, 2.4, -0.1);
// een lantaarn
await naar('lamp', 15);
const lampen = await p.evaluate(() => __md.M.D.lampen.length);
r = await door(2.6);
assert.ok(r[2].includes('lamp'), 'de lantaarn staat nog');
assert.ok((await p.evaluate(() => __md.M.D.lampen.length)) < lampen, 'de lantaarn geeft nog licht');
await foto('lamp_om', 7, 6, 1.9, 2.4, -0.1);
// een geparkeerde auto
await naar('auto', 11);
r = await door(1.6);
assert.ok(r[4] >= 1, 'de geparkeerde auto heeft geen deuk');
assert.ok(r[0] > 0.02);
await foto('auto', 2, 5, 1.6, 1.6, -0.12);
await door(1.2, { rem: 1 });
await foto('eigen_neus', 5, -1.8, 1.4, -2.8, -0.12);
// door een schutting
await naar('hek', 0);
await foto('hek_heel', 0, 0, 1.9, 0, -0.03);
await p.evaluate(() => (__md.R.v.v = 13));
r = await door(0.75);
assert.ok(r[3] >= 1, 'geen gat in de schutting');
await foto('hek_vliegt', 6, 4, 2, 2.5, -0.1);
await p.evaluate(() => {
  const { R, SD } = __md,
    g = SD.S.gaten[0];
  R.v.neerzetten(g.x - g.dx * 9 + g.dz * 5, g.z - g.dz * 9 - g.dx * 5, R.v.kijk);
});
await door(1.5);
await foto('hek_om', 2, 4.5, 1.8, 0, -0.08);
// veel schade: rook, een melding, en na opnieuw instappen is alles heel
await p.evaluate(() => (__md.R.v.schade = 0.92));
await beeld(4);
assert.match(await p.evaluate(() => document.querySelector('#melding').textContent), /Schade: 92%/);
await door(1);
await foto('rook', 5, 3, 1.5, 2.6, -0.08);
await p.evaluate(() => document.querySelector('#d_uit, #k_uit').click());
await beeld(4);
await p.evaluate(() => {
  const { R } = __md;
  if (R.v) R.stapUit();
});
await beeld(2);
await p.evaluate(() => document.querySelector('#b_auto').click());
await p.waitForFunction(() => __md.R.v?.soort === 'auto' && !__md.R.uit, null, { timeout: 60000, polling: 100 });
assert.deepEqual(await p.evaluate(() => [__md.R.v.schade, __md.R.v.deuken.length]), [0, 0], 'niet gerepareerd');
assert.match(await p.evaluate(() => document.querySelector('#melding').textContent), /Gerepareerd/);
// ver weg komt alles terug
await p.evaluate(() => __md.SD.tik(200, null, 5000, 5000));
assert.deepEqual(
  await p.evaluate(() => {
    const { SD, M } = __md;
    return [SD.S.stuk.length, SD.S.gaten.length, SD.om.size, M.D.lampen.length, M.U.uGaten.value];
  }),
  [0, 0, 0, alleLampen, 0],
);
await foto('scherm');
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
