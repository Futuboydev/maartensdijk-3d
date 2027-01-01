// Vlieg hard over de gemeente en kijk of de wereld er al staat: twaalf beelden van de vlucht worden vergeleken met hetzelfde
// beeld als alles geladen is. Het internet is nagebootst: 20 Mbit per seconde en 60 ms vertraging.
//   node test/vliegbeeld.mjs [plaatjes]     VLUCHT=f35 of heli of chinook     K=laag|midden|hoog|ultra
import fs from 'fs';
import http from 'http';
import path from 'path';
import assert from 'node:assert/strict';
import { Vooruit } from '../src/vooruit.js';
import { LANGSTE } from '../src/stappen.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const SNEL = +(process.env.MBIT || 20) * 125, // bytes per milliseconde
  WACHT = 60;
// [vaart in m/s, hoogte, twee meetmomenten uit de proef van 1 januari (seconden), route in x en z]
const VLUCHTEN = {
  f35: [230, 150, [16.6, 51.3], [300, 900], [100, 5200], [1500, 2900], [-1600, 1900], [-3000, 600]],
  heli: [52, 90, [17.8, 38.7], [600, 1100], [500, 3200], [1500, 3300]],
  chinook: [70, 220, [15.6, 28], [-1500, -900], [-4700, -500], [-3300, 1800]],
};

/** geeft alles van de gewone server door, zo snel als het nagebootste internet het toelaat */
async function traag(doel) {
  let vrij = 0;
  const s = http.createServer(async (vraag, antwoord) => {
    const r = await fetch(new URL(vraag.url, doel)),
      d = Buffer.from(await r.arrayBuffer()),
      nu = performance.now();
    vrij = Math.max(vrij, nu + WACHT) + d.length / SNEL;
    setTimeout(() => {
      antwoord.writeHead(r.status, { 'content-type': r.headers.get('content-type') });
      antwoord.end(d);
    }, vrij - nu);
  });
  await new Promise((k) => s.listen(0, k));
  return { url: `http://localhost:${s.address().port}/`, stop: () => s.close() };
}

// waar je straks bent: rechtdoor vliegen kijkt ver vooruit, een sprong naar een andere plek niet
{
  const v = new Vooruit();
  for (let i = 0; i <= 120; i++) v.tik({ x: i * 4, y: 150, z: 0 }, i * 16, 'f35');
  const [x] = v.plekken.at(-1);
  assert.ok(v.lucht && x > 480 + 1900 && x < 480 + 2400, `vooruit kijken klopt niet: ${x}`);
  assert.ok(v.ver((a) => Math.abs(2000 - a)) < 600, 'wat vooruit ligt hoort dichtbij te tellen');
  v.tik({ x: -5000, y: 1.7, z: 900 }, 121 * 16);
  assert.ok(
    !v.lucht && v.plekken.every(([a, b]) => a === -5000 && b === 900),
    'na een sprong hoort de vaart weg te zijn',
  );
}

const s = await server(),
  t = await traag(s.url),
  b = await browser(),
  uit = {};
for (const naam of (process.env.VLUCHT || 'f35').split(',')) {
  const p = await b.newPage({ viewport: { width: 480, height: 270 } }),
    fouten = [];
  p.on('pageerror', (e) => fouten.push(e.message));
  luister(p);
  const [vaart, hoog, controle, ...route] = VLUCHTEN[naam],
    [x, z] = route[0];
  await p.goto(
    `${t.url}test.html?k=${process.env.K || 'midden'}&b=480&h=270&x=${x}&z=${z}&alles=1${process.env.KLEIN ? '&klein=1' : ''}&veld=0&balen=0&stal=0`,
  );
  await p.evaluate(() => window.klaar);
  console.log('geladen', Math.round(performance.now() / 1000) + ' s');
  const u = await p.evaluate(
    async ([vaart, hoog, controle, route, plaatjes, langste]) => {
      M.s.max = 0;
      let open = 0;
      for (const n of ['bin', 'json', 'beeld']) {
        const doe = M.L[n].bind(M.L);
        M.L[n] = (...a) => (open++, doe(...a).finally(() => open--));
      }
      M.G.rem = M.G.krap = 1;
      const [BR, HO] = [480, 270],
        rt = new M.B.rv.constructor(BR, HO),
        delen = route.slice(1).map((q, i) => [route[i], q, Math.hypot(q[0] - route[i][0], q[1] - route[i][1])]),
        lang = delen.reduce((a, d) => a + d[2], 0),
        plek = (m) => {
          for (const [a, b, l] of delen) {
            if (m <= l || b === route.at(-1))
              return [
                a[0] + ((b[0] - a[0]) * m) / l,
                hoog,
                a[1] + ((b[1] - a[1]) * m) / l,
                Math.atan2(a[0] - b[0], a[1] - b[1]),
              ];
            m -= l;
          }
        },
        zie = (q, dt) => {
          const v = performance.now();
          M.teken(q[0], q[1], q[2], q[3], -0.22, dt);
          return performance.now() - v;
        },
        kiek = () => {
          const A = new Uint8Array(BR * HO * 4),
            was = M.R.getRenderTarget();
          M.R.setRenderTarget(rt);
          M.R.clear();
          M.R.render(M.sc, M.cam);
          M.R.readRenderTargetPixels(rt, 0, 0, BR, HO, A);
          M.R.setRenderTarget(was);
          return A;
        },
        foto = (A) => {
          const c = document.createElement('canvas');
          [c.width, c.height] = [BR, HO];
          const D = new ImageData(BR, HO);
          for (let j = 0; j < HO; j++) D.data.set(A.subarray(j * BR * 4, (j + 1) * BR * 4), (HO - 1 - j) * BR * 4);
          for (let i = 3; i < D.data.length; i += 4) D.data[i] = 255;
          c.getContext('2d').putImageData(D, 0, 0);
          return c.toDataURL('image/webp', 0.9);
        },
        rust = async () => {
          for (let n = 0; n < 3;) {
            await new Promise((r) => setTimeout(r, 60));
            n = open ? 0 : n + 1;
          }
        };
      // de vlucht begint pas als alles rond het begin er staat
      zie(plek(0), 0.1);
      await rust();
      zie(plek(0), 0.1);
      await rust();
      // Het uitlezen van één beeld kost zonder videokaart soms tientallen seconden. In het spel verstrijkt dan
      // hooguit LANGSTE per stap. Sla geen kilometers of meetpunten over en wacht onderweg niet tot het land er is.
      const L = [],
        tijden = Array.from({ length: 10 }, (_, i) => 1 + ((lang / vaart - 1) * i) / 9);
      let tijd = 0;
      for (const tel of tijden.concat(controle).sort((a, b) => a - b)) {
        let vorig = performance.now();
        while (tijd < tel) {
          await new Promise((r) => setTimeout(r, 50));
          const nu = performance.now();
          tijd = Math.min(tel, tijd + Math.min(langste, (nu - vorig) / 1000));
          vorig = nu;
          if (tijd < tel) {
            const [x, y, z] = plek(tijd * vaart);
            M.landBij({ x, y, z });
          }
        }
        const q = plek(tijd * vaart),
          js = zie(q, 0.03);
        L.push({ t: +tijd.toFixed(1), q, js, driehoeken: M.R.info.render.triangles, A: kiek(), laadt: open });
      }
      for (const l of L) {
        zie(l.q, 0.03);
        await rust();
        zie(l.q, 0.03);
        await rust();
        M.laatst[0] = 1e9;
        zie(l.q, 0.03);
        const B = kiek();
        // per blokje van vijf bij vijf beeldpunten: een blad dat beweegt telt niet, een huis of bos dat er nog niet staat wel
        let n = 0;
        for (let y = 0; y < HO; y += 5)
          for (let x = 0; x < BR; x += 5) {
            let d = 0;
            for (let c = 0; c < 3; c++) {
              let som = 0;
              for (let v = 0; v < 5; v++)
                for (let h = 0; h < 5; h++) {
                  const i = ((y + v) * BR + x + h) * 4 + c;
                  som += B[i] - l.A[i];
                }
              d += Math.abs(som) / 25;
            }
            if (d > 36) n++;
          }
        l.mis = +((2500 * n) / (BR * HO)).toFixed(2);
        if (plaatjes) l.foto = [foto(l.A), foto(B)];
        delete l.A;
      }
      return L;
    },
    [vaart, hoog, controle, route, process.argv.includes('plaatjes'), LANGSTE],
  );
  assert.deepEqual(fouten, []);
  assert.equal(u.length, 12, 'onvolledige vlucht');
  for (const [i, l] of u.entries()) {
    console.log(
      naam,
      l.t + ' s',
      l.q.slice(0, 3).map(Math.round).join(' '),
      'laadt nog',
      l.laadt,
      'anders',
      l.mis + '%',
      'tekenen (JS)',
      l.js.toFixed(1) + ' ms',
      l.driehoeken,
      'driehoeken',
    );
    for (const [j, f] of (l.foto || []).entries())
      fs.writeFileSync(
        path.join(WERK, `vlieg_${naam}_${String(i).padStart(2, '0')}_${j ? 'b_klaar' : 'a_vlucht'}.webp`),
        Buffer.from(f.split(',')[1], 'base64'),
      );
  }
  uit[naam] = u.map((l) => l.mis);
  await p.close();
}
await b.close();
t.stop();
s.stop();
for (const [naam, l] of Object.entries(uit)) {
  const meest = Math.max(...l);
  console.log(naam, 'meeste anders', meest, 'gemiddeld', (l.reduce((a, q) => a + q, 0) / l.length).toFixed(2));
  // de eerste seconden na een sprong naar de lucht mag er nog iets komen
  assert.ok(meest < 1, `${naam}: je ziet de wereld opbouwen, ${meest}% van het beeld was nog anders`);
}
console.log('goed');
