// De tunnels onder het spoor in Bilthoven: kloppen de hoogtes en de muren, en kun je er in het spel onderdoor lopen en rijden
// terwijl de trein eroverheen gaat? Met beeld erachter komen er plaatjes in werk/tunnel_*.jpg.
//   node test/tunnel.mjs          node test/tunnel.mjs beeld
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { Tunnels } from '../src/tunnels.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const BEELD = process.argv.includes('beeld'),
  W = new Tunnels(JSON.parse(fs.readFileSync('public/data/tunnels.json', 'utf8')));
{
  // ---- rekenen ----
  assert.deepEqual(
    W.T.map((t) => t.naam),
    ['Leyenseweg', 'Soestdijkseweg Noord', 'Emmaplein'],
  );
  for (const t of W.T) {
    // onder de brug kan een vrachtwagen door, en bij de fietsers iemand te paard
    const diepst = Math.min(...t.P.map((p) => p.y));
    assert.ok(t.soort ? diepst < -3 && diepst > -4 : diepst < -5 && diepst > -6.5, `${t.naam} is ${diepst} diep`);
    assert.equal(t.P[0].y, 0);
    assert.equal(t.P.at(-1).y, 0);
    let onder = 0,
      vorig = 0;
    for (let s = 0.5; s < t.lang - 0.5; s += 0.5) {
      const p = W.snede(t, s),
        op = (o) => [p.x - p.dz * o, p.z + p.dx * o],
        m = (p.l + p.g) / 2,
        [x, z] = op(m),
        y = W.hoogte(x, z, p.y);
      assert.ok(Math.abs(y - p.y) < 0.12, `${t.naam} ${s}: ${y} in plaats van ${p.y}`);
      assert.ok(Math.abs(y - vorig) < 0.09, `${t.naam} ${s}: de helling is te steil`);
      vorig = y;
      assert.equal(W.vast(x, z, y), false, `${t.naam} ${s}: er staat iets op de weg`);
      if (p.y > -1.6) continue;
      // de muren houden je tegen, en van boven val je er niet in
      for (const o of [p.l - 0.3, p.r + 0.3]) assert.equal(W.vast(...op(o), y), true, `${t.naam} ${s}: geen muur`);
      const boven = W.bij(x, z).dek;
      if (boven) {
        onder++;
        assert.equal(W.hoogte(x, z, 0), undefined, 'op de brug sta je op de gewone grond');
        assert.equal(W.vast(x, z, 0), undefined);
      } else {
        assert.equal(W.vast(x, z, 0), true, `${t.naam} ${s}: je valt erin`);
        assert.equal(W.hoogte(x, z, 0), y);
      }
      if (p.r - p.g > 2 && p.yf - p.y > 0.6) {
        assert.equal(W.vast(...op(p.g), y), true, 'je rijdt zo het pad op');
        assert.equal(W.vast(...op((p.g + p.r) / 2), p.yf), false, 'het pad is dicht');
      }
    }
    assert.ok(onder > 10, t.naam + ' heeft geen brug');
  }
  assert.equal(W.hoogte(1300, 3180, 0), undefined);
  assert.equal(W.naam(1242.5, 3172, -5.5), 'Soestdijkseweg Noord');
  assert.equal(W.naam(1242.5, 3172, 0), '');
  console.log('rekenen goed');
}

// ---- in het spel ----
const s = await server(),
  b = await browser(),
  p = await b.newPage({ viewport: { width: 1280, height: 720 } }),
  fouten = [];
luister(p);
p.on('pageerror', (e) => fouten.push(e.message));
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
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.M.klaar !== false, null, {
  timeout: 90000,
  polling: 200,
});
await p.evaluate(() => document.querySelector('#loop').click());
await p.waitForTimeout(1500);
const foto = async (naam) =>
  BEELD && p.screenshot({ path: path.join(WERK, `tunnel_${naam}.jpg`), type: 'jpeg', quality: 90 });
const klaar = await p.evaluate(async () => {
  const { M, S } = __md;
  S.zet(1300, 3240, 0);
  __frame(3);
  await M.laadBuiten();
  await M.rondom(1300, 3240);
  await __md.V.laadSpoor();
  __frame(5);
  return [M.bilt.tunnels?.T.length, __md.V.spoorlijn.overwegen.length, Math.round(M.bilt.tunnelbeeld.driehoeken)];
});
assert.equal(klaar[0], 3);
assert.equal(klaar[1], 1, 'alleen de Groenekanseweg houdt slagbomen');
assert.ok(klaar[2] < 80000, 'te veel driehoeken: ' + klaar[2]);

/** loop of rijd met W ingedrukt over de as van een tunnel; het stuur volgt de weg */
const door = (nr, auto, om, foto) =>
  p.evaluate(
    async ([nr, auto, om, foto]) => {
      const { M, S, R } = __md,
        W = M.bilt.tunnels,
        t = W.T[nr],
        midden = (s) => {
          const q = W.snede(t, om ? t.lang - s : s),
            o = (q.l + q.g) / 2;
          return [q.x - q.dz * o, q.z + q.dx * o];
        },
        kijk = ([x, z], [a, c]) => Math.atan2(x - a, z - c),
        [x, z] = midden(1),
        k = kijk([x, z], midden(6)),
        v = auto ? R.vloot.auto : S;
      if (auto) {
        v.toon(true);
        R.stapOver(v);
        v.neerzetten(x, z, k);
      } else {
        if (R.v) R.stapUit();
        S.zet(x, z, k);
      }
      // het beeld is hier niet nodig, dat scheelt minuten
      const teken = M.R.render;
      M.R.render = () => {};
      const toets = (soort, code) =>
        window.dispatchEvent(new KeyboardEvent(soort, { code, key: code.slice(-1).toLowerCase() }));
      toets('keydown', 'KeyW');
      let diep = 0,
        plek = 1,
        n = 0,
        onder = 0;
      while (plek < t.lang - 3 && ++n < 4500) {
        const q = W.bij(v.x, v.z, 3);
        if (q) plek = om ? t.lang - q.s : q.s;
        const doel = midden(Math.min(t.lang, plek + (auto ? 7 : 3)));
        v.kijk = kijk([v.x, v.z], doel);
        if (auto && v.v > 9) v.v = 9;
        __frame(1);
        diep = Math.min(diep, v.h);
        if (W.bij(v.x, v.z)?.dek && v.h < -2) onder++;
        if (foto && onder === 3) break;
      }
      toets('keyup', 'KeyW');
      M.R.render = teken;
      __frame(foto ? 14 : 1);
      return {
        in: auto ? R.v === v : !R.v,
        plek,
        lang: t.lang,
        diep,
        onder,
        n,
        h: v.h,
        naam: document.querySelector('#straat')?.textContent,
      };
    },
    [nr, auto, om, foto],
  );
for (const [nr, auto, om] of [
  [0, false, false],
  [1, false, true],
  [2, false, false],
  [0, true, false],
  [0, true, true],
  [1, true, false],
  [1, true, true],
]) {
  const u = await door(nr, auto, om);
  console.log(W.T[nr].naam, auto ? 'auto' : 'te voet', JSON.stringify(u));
  assert.ok(u.in, 'je zit niet in de auto');
  assert.ok(u.plek > u.lang - 4, 'je komt er niet doorheen');
  assert.ok(u.diep < (nr === 2 ? -3 : -5) && u.onder > 3 && u.h > -0.6, JSON.stringify(u));
}
if (BEELD) {
  await door(1, true, false, true);
  await foto('auto');
  await door(0, false, false, true);
  await foto('lopen');
}
// van boven loop je er niet in: niet vanaf het gras en niet vanaf de brug
const val = await p.evaluate(() => {
  const { M, S } = __md,
    W = M.bilt.tunnels,
    uit = [];
  for (const t of W.T)
    for (let s = 0; s < t.lang; s += 7) {
      const q = W.snede(t, s);
      if (q.y > -1) continue;
      for (const o of [q.l - 1.5, q.r + 1.5]) {
        // waar het fietspad nog bijna gelijk ligt met de straat, is er niets om in te vallen
        if (o > 0 && q.r - q.g > 0.5 && q.yf > -0.45) continue;
        const x = q.x - q.dz * o,
          z = q.z + q.dx * o;
        if (M.vast(x, z, 0)) continue;
        let r = false;
        for (let d = 0; d < 3; d += 0.1) r ||= M.vast(x + Math.sign(o) * q.dz * d, z - Math.sign(o) * q.dx * d, 0);
        if (!r && !W.bij(x, z, 3)?.dek) uit.push([t.naam, s, o]);
      }
    }
  return uit;
});
assert.deepEqual(val, []);
// de trein rijdt over je heen zonder te remmen en zonder je te raken
const trein = await p.evaluate(() => {
  const { M, V } = __md,
    L = V.spoorlijn,
    q = L.lijn[0].bij(1243, 3172),
    u = L.lijn[0].op(q[0], 0, {}),
    jij = { x: u.x, z: u.z, vx: 0, vz: 0, maat: [0.6, 0.6, 1.8], h: M.ophoging(u.x, u.z, -5) },
    t = L.stellen[0];
  L.toon(true);
  M.cam.position.set(u.x, -3, u.z);
  Object.assign(t, { s: q[0] - 260, v: 20, geweest: true, open: false, deur: 0 });
  let over = 0,
    raak = 0,
    boven = 0,
    fluit = 0;
  L.opFluit = () => fluit++;
  for (let i = 0; i < 600; i++) {
    V.tik(0.05, jij, []);
    if (t.s > q[0] && t.s - t.n * 25 < q[0]) {
      over++;
      if (L.raak(u.x, u.z, jij.h)) raak++;
      if (L.raak(u.x, u.z, 0)) boven++;
    }
  }
  return { h: jij.h, over, raak, boven, fluit };
});
console.log(JSON.stringify(trein));
assert.ok(trein.h < -5 && trein.over > 20 && trein.boven > 10);
assert.equal(trein.raak + trein.fluit, 0);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
