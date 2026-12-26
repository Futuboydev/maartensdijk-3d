// Stopt de stoptrein bij station Hollandsche Rading, gaan de deuren open en stappen de reizigers in en uit?
//   node test/halte.mjs          alleen de controles, zonder te tekenen
//   node test/halte.mjs beeld    ook beelden in werk/halte_*.jpg
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const s = await server(),
  b = await browser(),
  p = await b.newPage({ viewport: { width: 960, height: 540 } }),
  beelden = process.argv[2] === 'beeld';
let fouten = 0;
p.on('pageerror', () => fouten++);
p.on('console', (m) => /Shader Error/.test(m.text()) && fouten++);
luister(p);
await p.goto(`${s.url}test.html?k=laag&b=960&h=540&x=-366&z=-2217&veld=0&alles=1`);
await p.evaluate(async () => {
  await window.klaar;
  await haalLeven();
  await M.noord.laad();
});
const r = await p.evaluate(() => {
  const TR = V.trein,
    H = TR.halte,
    dt = 1 / 30,
    uit = [],
    tel = (b) => H.mensen[b].reduce((n, m) => ((n[m.fase] = (n[m.fase] || 0) + 1), n), {});
  // niemand kijkt
  M.cam.position.set(0, 2, 0);
  TR.oog.set(0, 2, 0);
  for (const b of [0, 1]) {
    const t = TR.stellen[b],
      p = TR.perron.L[b],
      u = { b, voor: tel(b), hard: 0, raak: 0, los: 0 };
    t.vorige = 0;
    TR.begin(t);
    t.s = p.s0 - 900;
    let vorig = t.v,
      vast = 0;
    for (let k = 0; k < 400 / dt; k++) {
      V.tik(dt, null, []);
      if (vorig > 0.2 && Math.abs(t.v - vorig) / dt > 1.5) u.hard++;
      vorig = t.v;
      if (t.deur > 0 && t.v > 0) u.los++;
      if (t.v === 0) vast += dt;
      if (t.deur === 1 && u.over === undefined) {
        u.over = +(TR.perron.doel(p, t.n) - t.s).toFixed(2);
        u.overweg = TR.overwegen[1].rood;
      }
      for (const m of H.mensen[b]) {
        // wie op de rand of verder staat, hoort in een open deur te lopen
        if (!m.weg && m.o < 1.7 && !(t.deur > 0.5 && t.v === 0)) u.raak++;
        if (!m.weg && m.o < 1.44) {
          const k = t.bak.findIndex((k) => Math.hypot(k.x - m.x, k.z - m.z) < 12.5);
          if (k < 0) u.raak++;
        }
      }
      if (t.geweest && !u.weg) u.weg = tel(b);
      if (t.geweest && t.v > 15 && !u.vertrek) u.vertrek = true;
    }
    u.vast = Math.round(vast);
    u.straks = tel(b);
    uit.push(u);
  }
  // de lange trein rijdt door
  const t = TR.stellen[0];
  t.vorige = 1;
  TR.begin(t);
  t.s = TR.perron.L[0].s0 - 900;
  let traag = 99;
  for (let k = 0; k < 60 / dt; k++) {
    V.tik(dt, null, []);
    traag = Math.min(traag, t.v);
  }
  // sta je op het perron te kijken, dan verschijnt er niemand uit het niets
  const L = TR.perron.L[0],
    u = L.l.op(L.s0 + 30, 3, {});
  M.cam.position.set(u.x, 2.7, u.z);
  M.cam.rotation.set(0, Math.atan2(u.dx, u.dz), 0);
  M.cam.updateMatrixWorld();
  TR.oog.copy(M.cam.position);
  return { uit, bakken: t.n, traag, kijkt: H.ziet(...['x', 'z'].map((k) => L.l.op(L.s0 - 10, 3, {})[k])) };
});
console.log(JSON.stringify(r));
if (beelden)
  for (const [naam, wacht, s, o, draai, h, oog] of [
    ['aankomst', -6, 60, 3.4, 0.05, -2, 1.7],
    ['deuren', 3, 96, 4.3, 0.55, -4, 1.7],
    ['instappen', 7.5, 92, 4.2, 0.4, -4, 1.7],
    ['dichtbij', 20, 0, 4.2, 1.35, -6, 1.6],
    ['achter', 9, 96, 4.4, 2.6, -4, 1.7],
  ]) {
    const j = await p.evaluate(
      ([wacht, s, o, draai, h, oog]) => {
        const TR = V.trein,
          H = TR.halte,
          t = TR.stellen[0],
          p = TR.perron.L[0],
          dt = 1 / 30;
        for (const m of H.mensen[0])
          if (m.thuis) Object.assign(m, { fase: 'staat', s: m.thuis[0], o: m.thuis[1], pad: null, rust: 0 });
          else Object.assign(m, { fase: 'weg', rust: 1e9 });
        t.vorige = 0;
        TR.begin(t);
        t.s = p.s0 - 500;
        t.v = 24;
        for (
          let k = 0;
          k < 200 / dt && !(t.v === 0 && t.klok > 0) && !(wacht < 0 && TR.perron.doel(p, 4) - t.s < 60);
          k++
        )
          V.tik(dt, null, []);
        for (let k = 0; k < wacht / dt; k++) V.tik(dt, null, []);
        const q = s ? p.s0 + s : H.deurBij(t, p.hok + 10),
          u = p.l.op(q, o, {}),
          kijk = Math.atan2(-u.dx, -u.dz) + draai;
        straatbeeld([u.x, u.z, kijk, (h * Math.PI) / 180, 1.09 + oog], 8);
        return document.getElementById('doek').toDataURL('image/jpeg', 0.92);
      },
      [wacht, s, o, draai, h, oog],
    );
    fs.writeFileSync(path.join(WERK, `halte_${naam}.jpg`), Buffer.from(j.split(',')[1], 'base64'));
  }
for (const u of r.uit) {
  assert.ok(Math.abs(u.over) < 0.5, 'De trein stopt niet op zijn plek');
  assert.ok(u.vast >= 26 && u.vast < 60 && u.vertrek, 'De trein staat te kort of te lang stil');
  assert.equal(u.hard, 0, 'De trein remt of trekt te hard op');
  assert.equal(u.los, 0, 'De trein rijdt met open deuren');
  assert.equal(u.raak, 0, 'Iemand loopt door de trein of over het spoor');
  assert.ok(!u.overweg, 'De slagbomen blijven dicht terwijl de trein bij het perron staat');
  assert.equal(u.voor.staat, 5);
  assert.ok(!u.weg.staat && !u.weg.in && u.weg.uit === 2, 'Niet iedereen is in- of uitgestapt');
  assert.ok(u.straks.staat === 5 && u.straks.weg === 2, 'Er komen geen nieuwe reizigers');
}
assert.ok(r.bakken === 6 && r.traag > 30, 'De lange trein hoort door te rijden');
assert.ok(r.kijkt, 'Er kan iemand voor je neus verschijnen');
await b.close();
s.stop();
console.log(fouten ? `MISLUKT: ${fouten} fout(en)` : 'goed');
process.exitCode = fouten ? 1 : 0;
