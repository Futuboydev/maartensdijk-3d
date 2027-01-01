// De spoorlijn over Bilthoven: ligging, station, treinen, overwegen en het perron.
//   node test/spoorlijn.mjs          alleen de controles, zonder te tekenen
//   node test/spoorlijn.mjs beeld    ook beelden in werk/lijn_*.jpg; met een tweede woord alleen die beelden, bijvoorbeeld perron,dak
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const s = await server(),
  b = await browser(),
  p = await b.newPage({ viewport: { width: 1280, height: 720 } }),
  beelden = process.argv[2] === 'beeld',
  welke = process.argv[3]?.split(',');
let fouten = 0;
p.on('pageerror', (e) => (fouten++, console.error(e.message)));
luister(p);
await p.goto(`${s.url}test.html?k=${process.env.K || 'midden'}&b=1280&h=720&x=1340&z=3140&veld=0&balen=0&stal=0`);
await p.evaluate(async () => {
  await window.klaar;
  // bij het laden is er nog geen spoorlijn
  await haalLeven();
  M.cam.position.set(1340, 2, 3140);
  await M.laadRest?.();
  await M.rondom(1340, 3140);
  await V.laadSpoor();
  V.tik(0.01);
});
const r = welke
  ? null
  : await p
      .evaluate(async () => {
        const S = V.spoorlijn,
          P = S.perron,
          [a, o] = P.L,
          u = {
            aan: S.aan,
            oud: V.trein.ver,
            wegen: S.overwegen.map((w) => [w.m.x, w.m.z, w.sporen.length].map(Math.round)),
          };
        // ligging: beide sporen rijden rechts, dus het perron ligt voor allebei links
        u.breed = [0.1, 0.5, 0.9].map((t) => +(P.plek(P.s0 + (P.s1 - P.s0) * t).half * 2).toFixed(1));
        u.lang = Math.round(P.s1 - P.s0);
        const m = P.plek((P.s0 + P.s1) / 2, 1);
        u.hoogte = [m, P.plek(P.s0 - 6.5), P.plek(P.s0 - 15)].map((q) => +M.ophoging(q.x, q.z, 0).toFixed(2));
        u.rand = [0, 1].map((i) => {
          const q = P.plek(P.s0 + 40, i ? 0.8 : P.plek(P.s0 + 40).half - 0.1);
          return !!S.raak(q.x, q.z);
        });
        // van de weg de helling op en het hele perron over: nergens iets in de weg
        u.vast = 0;
        for (let s = P.s0 - 13; s < P.s1 - 1; s += 0.25) {
          const q = P.plek(s, 3.2);
          if (M.vast(q.x, q.z, M.ophoging(q.x, q.z, 0)) || S.raak(q.x, q.z)) u.vast++;
        }
        // geen boom, muur, heg of geparkeerde auto op het spoor
        u.boom = 0;
        for (const l of S.lijn)
          for (let s = 0; s < l.lang; s += 1) {
            const q = l.op(s, 0, {});
            if (M.bilt.grond.heeft(q.x, q.z) && M.bilt.grond.vast(q.x, q.z)) u.boom++;
          }
        // twaalf minuten treinen
        const dt = 1 / 20,
          W = S.overwegen.find((w) => Math.abs(w.m.x + 1371) < 10);
        Object.assign(u, { langs: 0, open: 0, stop: [], mis: [], in: 0, uit: 0, dicht: 0, deur: [] });
        S.opFluit = () => (u.fluit = (u.fluit || 0) + 1);
        const was = [false, false],
          stond = [false, false];
        for (let t = 0; t < 720; t += dt) {
          V.tik(dt, null, []);
          S.stellen.forEach((q, i) => {
            const over = q.s > W.kruis[i] - 2 && q.s - q.n * 25 < W.kruis[i] + 2;
            if (over && !was[i]) u.langs++;
            was[i] = over;
            if (over && W.stand > 0) u.open++;
            const staat = q.v === 0 && q.deur > 0.5;
            if (staat && !stond[i]) {
              u.stop.push([i, q.n]);
              u.mis.push(+Math.abs(q.s - P.doel(P.L[i], q.n)).toFixed(2));
              // elke deur moet boven het perron staan, aan de linkerkant
              for (const k of q.bak) {
                const z = Math.sin(k.kijk),
                  c = Math.cos(k.kijk);
                u.deur.push(!!P.op(k.x - c * 2.2, k.z + z * 2.2));
              }
            }
            stond[i] = staat;
          });
          for (const L of S.halte.mensen)
            for (const q of L) {
              if (q.fase === 'in' && q.o < 1) u.in++;
              if (q.fase === 'uit') u.uit++;
              if (q.o > 1.9 && !q.weg && M.ophoging(q.x, q.z, 0) < 0.02) u.zweeft = (u.zweeft || 0) + 1;
            }
          if (W.rood) u.dicht += dt;
        }
        u.dicht = Math.round(u.dicht);
        // ver weg staat alles stil en is het gewone spoor weer aan de beurt
        M.cam.position.set(0, 2, 0);
        V.tik(0.05, null, []);
        u.weg = [S.aan, V.trein.ver, V.hier === V.trein];
        // bij de overweg van de andere lijn in Groenekan zijn ze er allebei, en telt de dichtstbijzijnde
        M.cam.position.set(-2690, 2, 3691);
        V.tik(0.05, null, []);
        u.groenekan = [S.aan, S.ver, V.trein.ver, V.hier === V.trein];
        M.cam.position.set(1340, 2, 3140);
        V.tik(0.05, null, []);
        return u;
      }, 0)
      .catch((e) => (console.error(e.message), process.exit(1)));
if (r) console.log(JSON.stringify(r));
const B = {
  // [x, y, kijkrichting, hoogtehoek, ooghoogte, spoor, meters van de neus voorbij de stopplek]
  perron: [1282, -3158.5, 67, -3, 2.75, 1, 0],
  dak: [1335, -3134, 247, 2, 2.75, 0, 0],
  opzij: [1352, -3160, 330, 2, 1.7, 1, 0],
  weg: [1250, -3215, 350, -2, 1.7, 0, 60],
  boven: [1230, -3230, 40, -24, 45, 1, 0],
  baan: [1900, -2893, 250, 0, 4, 1, 700],
  leyen: [548, -3500, 5, -2, 1.7, 1, -820],
  groenekan: [-1347, -4325, 318, -3, 2.2, 1, -2600],
  dicht: [1239.5, -3206, 8, -3, 2.2, 1, -330],
  bovenaf: [1242, -3240, 0, -40, 45, 0, 3000],
  viaduct: [-1880, -4480, 250, -12, 25, 0, 3300],
  rand: [2950, -2435, 65, 0, 5, 0, -1650],
};
if (beelden)
  for (const [naam, v] of Object.entries(B)) {
    if (welke && !welke.includes(naam)) continue;
    const u = await p.evaluate(async ([x, y, g, h, oog, i, neus]) => {
      const S = V.spoorlijn;
      M.cam.position.set(x, oog, -y);
      await M.rondom(x, -y);
      V.tik(0.01);
      const q = S.stellen[i],
        P = S.perron;
      S.stellen[1 - i].s = 10;
      Object.assign(q, {
        n: 4,
        soort: 1,
        s: P.doel(P.L[i], 4) + neus,
        v: 0,
        geweest: neus !== 0,
        klok: 1,
        deur: neus ? 0 : 1,
        open: !neus,
      });
      q.bak.length = 4;
      for (const w of S.overwegen) w.open();
      const zet = () => {
        q.s = P.doel(P.L[i], 4) + neus;
        return [x, -y, (-g * Math.PI) / 180, (h * Math.PI) / 180, oog];
      };
      for (let t = 0; t < 14; t += 0.05) {
        zet();
        V.tik(0.05, null, []);
      }
      const u = straatbeeld(zet, 14);
      return { ...u, jpg: document.getElementById('doek').toDataURL('image/jpeg', 0.92) };
    }, v);
    fs.writeFileSync(path.join(WERK, `lijn_${naam}.jpg`), Buffer.from(u.jpg.split(',')[1], 'base64'));
    console.log(naam, u.tri, 'driehoeken', u.calls, 'opdrachten');
    assert.ok(u.tri < 450000 || process.env.K === 'hoog', 'Te veel driehoeken bij ' + naam);
  }
if (r) {
  assert.deepEqual([r.aan, r.oud], [true, true]);
  assert.equal(r.wegen.length, 1, 'Alleen de Groenekanseweg heeft een overweg');
  assert.ok(r.breed.every((q) => q > 9 && q < 14) && r.lang > 130, 'Het perron heeft een rare maat');
  assert.ok(
    r.hoogte[0] === 1.09 && r.hoogte[1] > 0.4 && r.hoogte[1] < 0.7 && r.hoogte[2] < 0.1,
    'De helling klopt niet',
  );
  assert.deepEqual(r.rand, [true, false]);
  assert.equal(r.vast, 0, 'Op het perron staat iets in de weg');
  assert.equal(r.boom, 0, 'Er staat iets op het spoor');
  assert.ok(
    r.langs >= 4 && r.stop.some((q) => q[0] === 0) && r.stop.some((q) => q[0] === 1),
    'Er stoppen te weinig treinen',
  );
  assert.ok(r.stop.every((q) => q[1] === 4) && r.mis.every((q) => q < 0.1), 'De trein stopt op de verkeerde plek');
  assert.ok(r.deur.length && r.deur.every(Boolean), 'Een deur zit niet aan het perron');
  assert.equal(r.open, 0, 'De slagbomen zijn niet dicht als de trein komt');
  assert.ok(r.in && r.uit && !r.zweeft, 'De reizigers doen het niet');
  assert.equal(r.fluit, undefined, 'De trein remt voor niets');
  assert.deepEqual(r.weg, [false, false, true]);
  assert.deepEqual(r.groenekan, [true, true, false, true], 'Bij Groenekan telt de verkeerde lijn');
}
await b.close();
s.stop();
console.log(fouten ? `MISLUKT: ${fouten} fout(en)` : 'goed');
process.exitCode = fouten ? 1 : 0;
