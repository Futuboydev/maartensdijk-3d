// Betaalde rondvluchten: het geld, de verhalen met hun bron, en een hele tocht in het spel. Kijkt of de passagiers lopen, instappen,
// blijven zitten en uitstappen zonder ergens heen te springen, of de gids praat en schrijft, en of afbreken niets oplevert.
//   node test/rondvlucht.mjs          MOB=1 node test/rondvlucht.mjs
import assert from 'node:assert/strict';
import { HELISTAP, houding } from '../src/passagier.js';
import { BIJ, duur, lengte, lijn, loon, Rustig, TOCHTEN, VELDEN } from '../src/rondvlucht.js';
import { browser, luister, server } from './gereedschap.mjs';

// ---- het rekenwerk en de verhalen ----
for (const q of TOCHTEN) {
  assert.ok(VELDEN[q.veld] && q.haltes.length >= 3, q.naam);
  assert.ok(loon(q, 1).fooi > loon(q, 0.4).fooi && loon(q, 0).fooi === 0);
  assert.deepEqual(loon(q, 7), loon(q, 1));
  for (const h of q.haltes) {
    assert.ok(h.tekst.length > 60 && h.tekst.length < 260, h.naam);
    assert.ok(h.bron.length && h.bron.every(([naam, u]) => naam && u.startsWith('https://')), 'geen bron: ' + h.naam);
    assert.ok(duur(h.tekst) >= 8);
  }
}
assert.ok(lengte(lijn(TOCHTEN[2])) > lengte(lijn(TOCHTEN[0])));
assert.ok(loon(TOCHTEN[2], 0).rit > loon(TOCHTEN[0], 0).rit, 'een langere tocht levert meer op');
{
  const vlieg = (hoek, zak) => {
    const r = new Rustig();
    for (let i = 0; i < 300; i++) r.tik(0.033, hoek, zak);
    return r;
  };
  assert.equal(vlieg(0.3, 3).sterren, 5);
  assert.ok(vlieg(0.9, 3).punten < 0.5 && vlieg(0.2, 14).punten < 0.7);
  const r = new Rustig();
  for (let i = 0; i < 20; i++) r.klap(1);
  assert.deepEqual([r.punten, r.sterren], [0, 1]);
}
// het instappen loopt door: nergens een sprong
for (let k = 0.01, o = houding(0, HELISTAP); k <= 1; k += 0.01) {
  const h = houding(k, HELISTAP);
  assert.ok(Math.hypot(...h[0].map((q, i) => q - o[0][i])) < 0.06, 'heup springt bij ' + k);
  o = h;
}

const MOB = !!process.env.MOB,
  s = await server(),
  b = await browser({ leeg: true }),
  p = await b.newPage(
    MOB
      ? { viewport: { width: 393, height: 851 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 900, height: 560 } },
  ),
  fouten = [];
luister(p);
p.on('pageerror', (e) => fouten.push(e.message));
await p.addInitScript((mob) => {
  // een nagebootste stem; op de telefoon is er geen
  window.__gezegd = [];
  Object.defineProperty(window, 'speechSynthesis', {
    value: {
      getVoices: () => (mob ? [] : [{ lang: 'en-US' }, { lang: 'nl-NL', localService: true }]),
      speak: (u) => u.volume !== 0 && __gezegd.push(u.text),
      cancel() {},
    },
  });
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
    set voice(v) {}
  };
  let rij = [],
    tijd = 0;
  window.requestAnimationFrame = (f) => rij.push(f);
  window.__frame = (n = 1) => {
    for (let i = 0; i < n; i++) {
      tijd += 33;
      const nu = rij;
      rij = [];
      for (const f of nu) f(performance.now() + tijd);
    }
  };
  window.__toets = true;
  localStorage.setItem('md_kw', JSON.stringify('laag'));
}, MOB);
const open = async () => {
  await p.goto(s.url);
  await p.waitForFunction(() => window.__md?.MI && __md.RV && __md.dorp, null, { timeout: 100000, polling: 200 });
  await p.evaluate(() => document.querySelector('#loop').click());
  await p.evaluate(() => document.querySelector('#draai button')?.click());
  await p.waitForTimeout(1000);
  await p.evaluate(() => {
    // niet tekenen scheelt tijd; waar je kijkt is wel nodig voor het geluid
    __md.M.kijk = 0;
    __md.M.teken = (x, y, z, kijk) => (__md.M.kijk = kijk);
    __frame(2);
  });
};
const stand = () =>
  p.evaluate(() => {
    const { RV, PR, R, MI } = __md;
    return {
      fase: RV.fase,
      geld: PR.geld,
      soort: R.v?.soort ?? null,
      zin: MI.volgt === 'rondvlucht' ? RV.stap()?.zin : null,
      gasten: RV.gasten.map((g) => [g.fase, g.wie.x, g.wie.z, g.wie.ziet]),
      deuren: R.vloot.heli?.deuren.map((d) => d.open),
      stippen: RV.stippen().length,
      lijn: RV.lijn?.length ?? 0,
      over: RV.over?.length,
      ritten: RV.ritten,
      ringen: RV.R && [RV.R.lucht.g.visible, RV.R.grond.g.visible],
      vak: !document.querySelector('#verteller').hidden,
    };
  });
const start = async () => {
  await p.evaluate(() => {
    __md.MI.volg('rondvlucht');
    __md.MI.begin('rondvlucht');
  });
  for (let i = 0; i < 80; i++) {
    await p.waitForTimeout(150);
    await p.evaluate(() => __frame(2));
    const w = await stand();
    if (w.fase === 'wacht' && w.soort === 'heli') return;
  }
};
/** vliegen naar x, z op hoogte h, in stappen die geen sprong zijn; h = 0 is landen */
const naar = (x, z, h) =>
  p.evaluate(
    ([x, z, h]) => {
      const { v } = __md.R;
      const op = (X, Z, H) => {
        v.neerzetten(X, Z, v.kijk);
        v.motor = true;
        v.toeren = 1;
        v.staat = H <= 0;
        if (H > 0) v.pos.y = v.grond + H;
        v.v.set(0, 0, 0);
      };
      for (let ver; (ver = Math.hypot(x - v.x, z - v.z)) > 0.01;) {
        const f = Math.min(1, 45 / ver);
        op(v.x + (x - v.x) * f, v.z + (z - v.z) * f, Math.max(60, h));
        __frame(1);
      }
      op(x, z, h);
      __frame(2);
    },
    [x, z, h],
  );
const land = () =>
  p
    .evaluate(() => {
      const { x, z } = __md.RV.veld;
      return [x, z];
    })
    .then(([x, z]) => naar(x + 1, z, 0));
/** wachten op een fase; geeft hoeveel een passagier hooguit per beeld bewoog en hoe ver de deuren opzij staken */
const tot = (fase) =>
  p.evaluate((fase) => {
    const { RV, R } = __md,
      G = RV.gasten,
      F = new Set(),
      deur = [0, 0];
    let sprong = 0,
      ver = 0,
      los = false,
      o = null;
    for (let i = 0; i < 1500 && RV.fase !== fase; i++) {
      __frame(1);
      const v = R.vloot.heli;
      G.forEach((g, n) => {
        F.add(g.fase);
        if (o) sprong = Math.max(sprong, Math.hypot(g.wie.x - o[n][0], g.wie.z - o[n][1]));
        if (g.fase === 'zit') ver = Math.max(ver, Math.hypot(g.wie.x - v.x, g.wie.z - v.z));
      });
      los ||= !v.staat;
      v.deuren.forEach((d, n) => {
        const q = d.g.position.x + Math.sin(d.g.rotation.y) * 1.1;
        if (Math.abs(q) > Math.abs(deur[n]) && d.open > 0.9) deur[n] = q;
      });
      // omhoog willen mag niet helpen zolang er iemand instapt
      v.in.h = 1;
      o = G.map((g) => [g.wie.x, g.wie.z]);
    }
    return { F: [...F], sprong, ver, deur, los };
  }, fase);

// ---- zonder eigen helikopter geen rondvlucht ----
await open();
let w = await stand();
assert.deepEqual([w.fase, w.stippen, w.geld], ['geen', 0, 0]);
await p.evaluate(() => __md.MI.begin('rondvlucht'));
await p.waitForTimeout(300);
w = await stand();
assert.deepEqual([w.fase, w.soort], ['geen', null], 'je krijgt geen helikopter cadeau');
assert.ok(await p.evaluate(() => !!document.querySelector('#shop[open]')), 'de shop gaat open');
await p.evaluate(() => {
  document.querySelector('dialog[open]')?.close();
  __md.PR.eigen = (q) => q === 'heli'; // alleen voor deze proef een eigen helikopter
});

// ---- twee mensen wachten bij het veld, en op elk veld is plek ----
await start();
w = await stand();
assert.deepEqual([w.fase, w.soort, w.stippen, w.lijn, w.ringen], ['wacht', 'heli', 1, 0, [false, true]]);
assert.ok(w.gasten.length === 2 && w.gasten.every((g) => g[3]));
for (const [naam, { x, z }] of Object.entries(VELDEN))
  assert.ok(
    await p.evaluate(
      ([x, z, BIJ]) => {
        const { heli: v } = __md.R.vloot,
          q = v.vrijePlek(x, z, 6);
        return !!q && Math.hypot(q[0] - x, q[1] - z) < BIJ;
      },
      [x, z, BIJ],
    ),
    'geen plek om te landen: ' + naam,
  );

// ---- landen: allebei door hun eigen deur, voor de neus langs ----
await land();
await p.evaluate(() => __frame(35));
assert.equal((await stand()).fase, 'in');
let q = await tot('vlucht');
for (const f of ['loopt', 'open', 'in', 'dicht', 'zit']) assert.ok(q.F.includes(f), f + ' mist: ' + q.F);
assert.ok(q.sprong < 0.12, 'iemand springt ' + q.sprong);
assert.ok(q.ver < 1.1, 'ze zitten in de cabine: ' + q.ver);
assert.ok(q.deur[0] > 1.6 && q.deur[1] < -1.6, 'de deuren gaan naar buiten open: ' + q.deur);
assert.equal(q.los, false, 'hij blijft staan zolang er iemand instapt');
w = await stand();
assert.deepEqual([w.deuren, w.geld, w.ringen], [[0, 0], 0, [true, false]]);
assert.ok(w.lijn === TOCHTEN[0].haltes.length + 2 && w.stippen === TOCHTEN[0].haltes.length + 1);

// ---- langs elke plek: de gids vertelt, en te vroeg terug zijn telt niet ----
await land();
await p.evaluate(() => __frame(5));
assert.equal((await stand()).fase, 'vlucht', 'nog niets gezien');
for (const [i, h] of TOCHTEN[0].haltes.entries()) {
  if (!i) {
    await naar(h.x + 60, h.z, 220);
    assert.equal((await stand()).over, TOCHTEN[0].haltes.length, 'te hoog telt niet');
  }
  await naar(h.x + 60, h.z, 60);
  // eerst het vorige verhaal af
  for (let k = 0; k < 40 && (await stand()).over !== TOCHTEN[0].haltes.length - 1 - i; k++)
    await p.evaluate(() => {
      const { v } = __md.R;
      for (let j = 0; j < 30; j++) {
        v.v.set(0, 0, 0);
        v.staat = false;
        v.pos.y = v.grond + 60;
        v.in.h = 0;
        __frame(1);
      }
    });
  w = await stand();
  assert.equal(w.over, TOCHTEN[0].haltes.length - 1 - i, h.naam);
  assert.ok(w.vak, 'het verhaal staat in beeld');
  assert.equal(await p.textContent('#verteller h2'), h.naam);
}
const gezegd = await p.evaluate(() => __gezegd);
if (MOB) {
  assert.deepEqual(gezegd, []);
  assert.ok(await p.evaluate(() => document.querySelector('#verteller .rij').hidden), 'zonder stem geen knoppen');
  assert.ok(await p.isVisible('#verteller .tekst'));
} else {
  assert.equal(gezegd.length, TOCHTEN[0].haltes.length, 'elk verhaal een keer');
  assert.ok(gezegd.at(-1).includes(TOCHTEN[0].haltes.at(-1).tekst));
  // de tekst kan uit en weer aan
  await p.click('#verteller .onder');
  assert.equal(await p.isVisible('#verteller .tekst'), false);
  await p.click('#verteller .onder');
  assert.ok(await p.isVisible('#verteller .tekst'));
}
{
  // het bord valt nergens buiten het scherm
  const r = await p.evaluate(() => {
    const q = document.querySelector('#verteller').getBoundingClientRect();
    return [q.left, q.top, innerWidth - q.right, innerHeight - q.bottom];
  });
  assert.ok(
    r.every((n) => n >= 0),
    'bord buiten beeld ' + r,
  );
}

// ---- een klap kost fooi; terug op het veld stappen ze uit en betaalt het een keer ----
const voor = await p.evaluate(() => {
  const { RV, R } = __md,
    a = RV.rustig.punten;
  R.opStoot(0.3, R.v);
  return [a, RV.rustig.punten];
});
assert.ok(voor[1] < voor[0]);
await land();
assert.deepEqual([(await stand()).fase, (await stand()).geld], ['uit', 0], 'pas betalen als ze eruit zijn');
q = await tot('geen');
for (const f of ['uitOpen', 'uit', 'stapt', 'uitDicht', 'buiten']) assert.ok(q.F.includes(f), f + ' mist: ' + q.F);
assert.ok(q.sprong < 0.12, 'iemand springt ' + q.sprong);
w = await stand();
const geld = w.geld,
  max = loon(TOCHTEN[0], 1);
assert.ok(geld >= max.rit && geld < max.rit + max.fooi, 'verdiend: ' + geld);
assert.equal(w.ritten, 1);
await p.evaluate(() => __frame(200));
w = await stand();
assert.deepEqual([w.geld, w.fase], [geld, 'wacht'], 'een keer betaald, en de volgende tocht staat klaar');
assert.equal(await p.evaluate(() => __md.RV.tocht.naam), TOCHTEN[1].naam);

// ---- onderweg stoppen: ze stappen uit waar je landt en betalen niet ----
await land();
await tot('vlucht');
await naar(VELDEN.oost.x, VELDEN.oost.z, 40);
await p.evaluate(() => {
  __md.MI.volg(null);
  __frame(3);
});
await naar(VELDEN.oost.x + 25, VELDEN.oost.z, 0);
q = await tot('geen');
assert.ok(q.F.includes('uit'), q.F.join());
w = await stand();
assert.deepEqual([w.geld, w.fase, w.ritten, w.vak], [geld, 'geen', 1, false]);

// ---- een sprong via de kaart met mensen aan boord: geen geld ----
await start();
await land();
await tot('vlucht');
await p.evaluate(() => {
  const { v } = __md.R;
  v.neerzetten(v.x - 400, v.z, 0);
  __frame(3);
});
w = await stand();
assert.deepEqual([w.geld, w.fase, w.deuren], [geld, 'wacht', [0, 0]]);

// ---- total loss met mensen aan boord: de vlucht is voorbij en niemand blijft in het wrak zitten ----
await land();
await tot('vlucht');
await p.evaluate(() => {
  __md.R.v.total = true;
  __frame(3);
});
w = await stand();
assert.deepEqual([w.geld, w.fase, w.soort, w.deuren], [geld, 'geen', null, [0, 0]]);
assert.equal(await p.evaluate(() => __md.RV.P.some((g) => g.ziet)), false);

// ---- opnieuw laden: het geld blijft, de tocht begint opnieuw ----
await p.evaluate(() => dispatchEvent(new Event('pagehide')));
await open();
w = await stand();
assert.deepEqual([w.geld, w.fase], [geld, 'geen']);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed', MOB ? 'op een telefoon' : 'op een computer', 'verdiend', geld);
