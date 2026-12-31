// Taxiritten: het geld, waar de klanten wachten, en een hele rit in het spel. Kijkt of je passagier echt loopt, instapt, blijft zitten en
// weer uitstapt zonder ergens heen te springen, of je maar een keer betaald krijgt, en of afbreken niets oplevert.
//   node test/taxi.mjs          MOB=1 node test/taxi.mjs
import assert from 'node:assert/strict';
import { welk } from '../src/conditie.js';
import { houding } from '../src/passagier.js';
import { BIJ, HARD, KORT, lengte, loon, Netjes } from '../src/taxi.js';
import { browser, luister, server } from './gereedschap.mjs';

// ---- het rekenwerk ----
// een deuk van een taxirit zit in je eigen auto, dus die moet je ook laten maken
assert.equal(welk({ soort: 'auto', variant: 'taxi' }), 'auto');
assert.deepEqual(loon(1000, 0), { rit: 23, fooi: 0 });
assert.ok(loon(2000, 1).rit > loon(1000, 1).rit, 'verder rijden levert meer op');
assert.ok(loon(1000, 1).fooi > loon(1000, 0.5).fooi, 'netjes rijden ook');
assert.deepEqual(loon(1000, 9), loon(1000, 1));
{
  const rij = (v, ruig, s = 10) => {
    const n = new Netjes();
    for (let t = 0; t < s; t += 0.03) n.tik(0.03, typeof v === 'function' ? v(t) : v, ruig);
    return n;
  };
  assert.equal(rij(13, false).sterren, 5);
  assert.equal(rij((t) => Math.max(0, 13 - 3 * t), false).punten, 1, 'gewoon remmen mag');
  assert.ok(rij((t) => Math.max(0, 13 - 11 * t), false).punten < 1, 'een noodstop niet');
  assert.ok(rij(13, true).punten < 0.7, 'door het gras');
  assert.ok(rij(HARD + 1, false).punten < 0.7, 'te hard');
  const n = new Netjes();
  for (let i = 0; i < 20; i++) n.klap(1);
  assert.deepEqual([n.punten, n.sterren], [0, 1]);
}
// de houding loopt door: nergens een sprong
for (let k = 0.01, o = houding(0); k <= 1; k += 0.01) {
  const h = houding(k);
  assert.ok(Math.hypot(...h[0].map((q, i) => q - o[0][i])) < 0.05, 'heup springt bij ' + k);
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
await p.addInitScript(() => {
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
  localStorage.setItem('md_geluid', 'false');
});
const open = async () => {
  await p.goto(s.url);
  await p.waitForFunction(() => window.__md?.MI && __md.TX && __md.dorp, null, { timeout: 100000, polling: 200 });
  await p.evaluate(() => document.querySelector('#loop').click());
  await p.evaluate(() => document.querySelector('#draai button')?.click());
  await p.waitForTimeout(1000);
  await p.evaluate(() => {
    __md.M.teken = () => {};
    __frame(2);
  });
};
const stand = () =>
  p.evaluate(() => {
    const { TX, PR, R, MI } = __md,
      w = TX.wie;
    return {
      fase: TX.fase,
      geld: PR.geld,
      soort: R.v?.variant ?? R.v?.soort ?? null,
      zin: MI.volgt === 'taxi' ? TX.stap()?.zin : null,
      wie: w && [w.x, w.z, w.ziet],
      auto: R.vloot.auto && [R.vloot.auto.x, R.vloot.auto.z, R.vloot.auto.deurOpen || 0],
      stippen: TX.stippen().length,
      lijn: TX.lijn?.length ?? 0,
      gaat: TX.gaat.length,
      ritten: TX.ritten,
      meters: TX.meters,
      doel: TX.doel && [TX.doel.x, TX.doel.z],
    };
  });
const start = async () => {
  await p.evaluate(() => {
    __md.MI.volg('taxi');
    __md.MI.begin('taxi');
  });
  for (let i = 0; i < 60; i++) {
    await p.waitForTimeout(150);
    await p.evaluate(() => __frame(2));
    if ((await stand()).fase === 'wacht' && (await stand()).soort === 'taxi') break;
  }
};
/** rijden naar de halte waar je heen moet, in stappen van minder dan 25 meter, en daar stoppen */
const rijNaar = () =>
  p.evaluate(() => {
    const { TX, R } = __md,
      { x, z, kijk } = TX.doel,
      v = R.v;
    for (let ver; (ver = Math.hypot(x - v.x, z - v.z)) > 0.01;) {
      const f = Math.min(1, 20 / ver);
      v.neerzetten(v.x + (x - v.x) * f, v.z + (z - v.z) * f, kijk);
      v.v = f < 1 ? 5 : 0;
      __frame(1);
    }
  });
/** wachten op een fase; geeft hoeveel de passagier hooguit per beeld bewoog, en welke fases er langskwamen */
const tot = (fase) =>
  p.evaluate((fase) => {
    const { TX } = __md,
      F = [TX.fase];
    let sprong = 0,
      dicht = 9,
      deur = 0,
      o = null;
    const w = TX.wie;
    for (let i = 0; i < 900 && TX.fase !== fase; i++) {
      __frame(1);
      if (o) sprong = Math.max(sprong, Math.hypot(w.x - o[0], w.z - o[1]));
      o = [w.x, w.z];
      if (F.at(-1) !== TX.fase) F.push(TX.fase);
      const v = __md.R.vloot.auto;
      // zo ver steekt de achterkant van de deur opzij, vanaf het midden van de auto
      if (v.deurOpen === 1) deur = v.deur.position.x + Math.sin(v.deur.rotation.y) * 1.05;
      if (TX.fase === 'rijdt') dicht = Math.hypot(w.x - v.x, w.z - v.z);
    }
    return { F, sprong, dicht, deur };
  }, fase);

// ---- zonder eigen auto geen taxi ----
await open();
let w = await stand();
assert.deepEqual([w.fase, w.stippen, w.geld], ['geen', 0, 0]);
const strikt = await p.evaluate(() => __md.PR.mag('auto'));
if (!strikt) {
  await p.evaluate(() => __md.MI.begin('taxi'));
  await p.waitForTimeout(300);
  w = await stand();
  assert.deepEqual([w.fase, w.soort], ['geen', null], 'je krijgt geen auto cadeau');
  assert.ok(await p.evaluate(() => !!document.querySelector('#shop[open]')), 'de shop gaat open');
}
/** geen deuken: bij het instappen kost repareren geld, en dan klopt het rekenen hier niet meer */
const heel = () =>
  p.evaluate(() => {
    const v = __md.R.vloot.auto;
    v.schade = 0;
    v.deuken = [];
  });
const krijgAuto = () =>
  p.evaluate(() => {
    document.querySelector('dialog[open]')?.close();
    __md.PR.eigen = (q) => q === 'auto'; // alleen voor deze proef een eigen auto
  });
await krijgAuto();

// ---- de klant wacht op de stoep ----
await start();
w = await stand();
assert.deepEqual([w.fase, w.soort, w.stippen, w.lijn, w.wie[2]], ['wacht', 'taxi', 1, 0, true]);
assert.match(w.zin, /wacht/);
const H = await p.evaluate(() => {
  const { TX, M } = __md;
  return TX.haltes.map((h) => ({
    naam: h.naam,
    // de auto op straat, de klant op de stoep ernaast
    vrij: TX.W.vrij(h.x, h.z) && TX.W.vrij(...h.stoep),
    naast: Math.hypot(h.x - h.stoep[0], h.z - h.stoep[1]),
    rechts: (h.stoep[0] - h.x) * Math.cos(h.kijk) - (h.stoep[1] - h.z) * Math.sin(h.kijk),
  }));
});
console.log(H.length, 'haltes');
assert.ok(H.length >= 7);
for (const h of H) assert.ok(h.vrij && h.naast < 3.6 && h.rechts > 1.4, JSON.stringify(h));
assert.ok(w.meters >= KORT);

// ---- voorbijrijden is niet genoeg, stoppen wel ----
await rijNaar();
let q = await tot('rijdt');
assert.deepEqual(q.F.slice(-5), ['komt', 'open', 'in', 'dicht', 'rijdt'], q.F.join());
assert.ok(q.sprong < 0.16, 'hij springt ' + q.sprong);
assert.ok(q.deur > 1.5, 'de deur gaat naar buiten open, niet door de bank: ' + q.deur);
w = await stand();
assert.ok(q.dicht < 1.6, 'hij zit in de auto');
assert.deepEqual([w.auto[2], w.geld, w.stippen], [0, 0, 1]);
assert.ok(w.lijn > 1, 'de route staat op de kaart');
assert.match(w.zin, /Breng/);
// de lijn staat ook op de grote kaart
await p.evaluate(() => document.querySelector('#k_kaart').click());
assert.ok(await p.evaluate(() => document.querySelector('#spelden polyline')?.getAttribute('points').length > 20));
await p.evaluate(() => document.querySelector('dialog[open]').close());

// ---- uitstappen en weer instappen: hij blijft zitten ----
await heel();
await p.evaluate(() => {
  __md.R.stapUit();
  __frame(20);
});
w = await stand();
assert.deepEqual([w.fase, w.soort, w.wie[2]], ['rijdt', null, true]);
assert.match(w.zin, /weer in/);
await p.evaluate(() => document.querySelector('#k_auto').click());
for (let i = 0; i < 30 && (await stand()).soort !== 'taxi'; i++) {
  await p.waitForTimeout(150);
  await p.evaluate(() => __frame(2));
}
assert.equal((await stand()).soort, 'taxi');

// ---- een klap kost fooi, en bij aankomst betaalt hij een keer ----
const voor = await p.evaluate(() => {
  const { TX, R } = __md,
    a = TX.netjes.punten;
  R.opStoot(0.6, R.v);
  return [a, TX.netjes.punten];
});
assert.ok(voor[1] < voor[0]);
await rijNaar();
assert.equal((await stand()).geld, 0, 'pas betalen als hij eruit is');
q = await tot('wacht');
assert.deepEqual(q.F.slice(0, 3), ['uitOpen', 'uit', 'uitDicht'], q.F.join());
w = await stand();
const punten = await p.evaluate(() => __md.PR.geld);
assert.ok(punten >= loon(w.ritten && KORT, 0).rit && punten < 60, 'verdiend: ' + punten);
assert.deepEqual([w.ritten, w.gaat, w.auto[2]], [1, 1, 0]);
await p.evaluate(() => __frame(200));
assert.equal((await stand()).geld, punten, 'een rit betaalt een keer');

// ---- wegrijden terwijl hij komt aanlopen: dan wacht hij gewoon weer ----
await rijNaar();
await tot('komt');
await p.evaluate(() => {
  const { v } = __md.R;
  v.neerzetten(v.x - Math.sin(v.kijk) * 14, v.z - Math.cos(v.kijk) * 14, v.kijk);
  v.v = 4;
  __frame(1);
});
w = await stand();
assert.equal(w.fase, 'wacht');

// ---- de missie stoppen onderweg: hij stapt uit en betaalt niet ----
await rijNaar();
await tot('rijdt');
await p.evaluate(() => {
  const { MI, R } = __md;
  MI.volg(null);
  R.v.v = 0;
  __frame(2);
});
q = await tot('geen');
assert.ok(q.F.includes('uit'), q.F.join());
w = await stand();
assert.deepEqual([w.geld, w.fase, w.ritten, w.auto[2]], [punten, 'geen', 1, 0]);

// ---- daarna is het weer je gewone auto ----
await heel();
await p.evaluate(() => {
  __md.R.stapUit();
  __frame(20);
  document.querySelector('#k_auto').click();
});
for (let i = 0; i < 30 && !(await stand()).soort; i++) {
  await p.waitForTimeout(150);
  await p.evaluate(() => __frame(2));
}
assert.equal((await stand()).soort, 'auto');
await heel();

// ---- een sprong via de kaart onderweg: geen geld en een nieuwe klant ----
await start();
await rijNaar();
await tot('rijdt');
await p.evaluate(() => {
  const { R } = __md;
  R.v.neerzetten(R.v.x + 200, R.v.z, 0);
  __frame(3);
});
w = await stand();
assert.deepEqual([w.geld, w.fase, w.lijn], [punten, 'wacht', 0]);

// ---- total loss met een passagier achterin: de rit is voorbij, de auto weg en niemand blijft in het wrak zitten ----
await rijNaar();
await tot('rijdt');
await p.evaluate(() => {
  __md.R.v.total = true;
  __frame(3);
});
w = await stand();
assert.deepEqual([w.geld, w.fase, w.soort ?? null], [punten, 'wacht', null]);
assert.equal(await p.evaluate(() => !!__md.TX.auto), false);

// ---- opnieuw laden: het geld blijft, de rit niet ----
await p.evaluate(() => dispatchEvent(new Event('pagehide')));
await open();
w = await stand();
assert.deepEqual([w.geld, w.fase], [punten, 'geen']);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed', MOB ? 'op een telefoon' : 'op een computer', 'verdiend', punten);
