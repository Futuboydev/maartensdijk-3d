// De hakselaar in het spel zelf: je pakt hem bij je voertuigen, zonder missie en zonder kipper, en op het maïsland komen er twee
// trekkers met de VGM-kipper en de opraapwagen. Er staat er altijd maar één.
//   node test/hakselaarzelf.mjs        MOB=1 op een telefoon, STAAND=1 rechtop, UIT=map voor plaatjes
import assert from 'node:assert/strict';
import { browser, server } from './gereedschap.mjs';
import { LAADPLEK } from '../src/maisplek.js';

const s = await server(),
  b = await browser(),
  MOB = !!process.env.MOB,
  p = await b.newPage(
    MOB
      ? {
          viewport: process.env.STAAND ? { width: 390, height: 844 } : { width: 844, height: 390 },
          hasTouch: true,
          isMobile: true,
        }
      : { viewport: { width: 1280, height: 720 } },
  ),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
await p.addInitScript(() => {
  window.requestAnimationFrame = (f) => ((window.__f = f), 1);
  window.__stap = (n, blind) => {
    const { M } = window.__md,
      t = M.teken;
    if (blind) M.teken = () => {};
    window.__t ??= performance.now() + 1e4;
    for (let i = 0; i < n; i++) window.__f?.((window.__t += 1000 / 30));
    M.teken = t;
  };
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md && !document.querySelector('#loop').disabled, null, { polling: 100 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.waitForFunction(() => window.__md?.V?.klaar, null, { polling: 200 });
await p.waitForFunction(() => (__stap(1, true), __md.BK.GK?.mais?.raap && __md.BK.EK.klaar), null, { polling: 300 });
const foto = async (naam) => {
    await p.evaluate(() => __stap(3));
    if (process.env.UIT) await p.screenshot({ path: `${process.env.UIT}/${naam}.png` });
  },
  tot = (f, zin) => p.waitForFunction(f, null, { polling: 100, timeout: 60000 }).catch(() => assert.fail(zin));
// te voet, met niets erbij, ver van de boerderij
assert.ok(await p.evaluate(() => !__md.R.v && !__md.R.vloot.trekker?.g.visible));
await p.evaluate(() => document.querySelector('#k_hakselaar').click());
await tot(() => (__stap(1, true), __md.R.v?.soort === 'hakselaar'), 'de knop brengt geen hakselaar');
let q = await p.evaluate(() => {
  const { R, BK, M } = __md;
  __stap(5, true);
  const van = [R.v.x, R.v.z];
  R.zelf = () => ({ gas: 1, rem: 0, stuur: 0, hand: 0, turbo: 0 });
  __stap(120, true);
  R.zelf = null;
  return {
    weg: Math.hypot(R.v.x - van[0], R.v.z - van[1]),
    zin: BK.GK.missie.textContent,
    hakselaars: M.leven.filter((w) => w.soort === 'hakselaar').length,
    zelfde: R.v.g === BK.GK.H.W.g,
  };
});
assert.ok(q.weg > 2, 'hij rijdt niet: ' + JSON.stringify(q));
assert.ok(q.hakselaars === 1 && q.zelfde, 'er hoort maar één hakselaar te zijn');
assert.match(q.zin, /Rijd naar de maïs/);
await foto('straat');
// het land op: de trekkers komen vanzelf
await p.evaluate(
  ([x, z, kijk]) => {
    const { R } = __md;
    R.v.v = 0;
    R.v.neerzetten(x + Math.cos(kijk) * 5, z - Math.sin(kijk) * 5, kijk);
  },
  [LAADPLEK.x, LAADPLEK.z, LAADPLEK.kijk],
);
await tot(() => (__stap(4, true), __md.BK.GK.mais.mijn && __md.BK.GK.mais.maat), 'de twee trekkers komen niet');
q = await p.evaluate(async () => {
  const { R, BK } = __md,
    { GK } = BK;
  R.zelf = () => ({ gas: 1, rem: 0, stuur: 0, hand: 0, turbo: 0 });
  for (let i = 0; i < 30 && GK.mais.bak.vol < 0.15; i++) {
    __stap(30, true);
    await new Promise((r) => setTimeout(r));
  }
  return {
    vol: GK.mais.bak.vol,
    zin: GK.missie.textContent,
    stroom: GK.mais.stroom,
    knop: document.querySelector('#d_los').hidden,
  };
});
assert.ok(q.vol > 0.1 && !q.knop, 'er komt geen maïs in: ' + JSON.stringify(q));
await foto('twee');
// overstappen op je eigen trekker en weer terug
await p.evaluate(() => (__md.R.zelf = null));
await p.keyboard.press('KeyQ');
await p.evaluate(() => __stap(10, true));
assert.equal(await p.evaluate(() => __md.R.v.soort), 'trekker');
assert.ok(await p.evaluate(() => __md.BK.werktuig === __md.BK.GK && !document.querySelector('#d_los').hidden));
await p.keyboard.press('KeyQ');
await p.evaluate(() => __stap(10, true));
assert.equal(await p.evaluate(() => __md.R.v.soort), 'hakselaar');
// uitstappen en te voet weer instappen
await p.keyboard.press('KeyX');
await tot(() => (__stap(5, true), !__md.R.v), 'uitstappen lukt niet');
await p.keyboard.press('KeyE');
await p.evaluate(() => __stap(5, true));
assert.equal(await p.evaluate(() => __md.R.v?.soort), 'hakselaar');
// ver weg: de tweede trekker gaat naar huis
await p.keyboard.press('KeyX');
await tot(() => (__stap(5, true), !__md.R.v), 'uitstappen lukt niet');
await p.evaluate(() => (__md.S.zet(0, 0, 0), __stap(40, true)));
assert.ok(await p.evaluate(() => !__md.BK.GK.team.maat && !__md.R.vloot.tweede.g.visible));
// met de opraapwagen achter je eigen trekker kan het ook
await p.evaluate(
  async ([x, z, kijk]) => {
    const { R, BK } = __md;
    BK.maakVrij(R.vloot.trekker);
    await R.neem('trekker');
    R.v.neerzetten(x, z, kijk);
    BK.hangAan('opraapwagen');
    __stap(10, true);
  },
  [LAADPLEK.x, LAADPLEK.z, LAADPLEK.kijk],
);
assert.ok(await p.evaluate(() => __md.BK.werktuig === __md.BK.RK && !document.querySelector('#d_los').hidden));
await p.keyboard.press('KeyQ');
await tot(() => (__stap(4, true), __md.BK.GK.mais.maat), 'de kipper komt niet');
q = await p.evaluate(() => [__md.R.v.soort, __md.BK.GK.mais.mijn.soort, __md.BK.GK.mais.maat.soort]);
assert.deepEqual(q, ['hakselaar', 'opraapwagen', 'gelekipper']);
await foto('opraapwagen');
// zelf op de trekker: nu kies je of je er een chauffeur bij huurt
const knop = () =>
  p.evaluate(() => {
    __stap(3, true);
    const k = document.querySelector('#d_huur'),
      r = k.getBoundingClientRect();
    return {
      zin: k.textContent,
      aan: k.getAttribute('aria-pressed') === 'true',
      zicht: r.width > 60 && r.height >= 36 && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === k,
      huur: __md.BK.GK.team.huur,
      geld: __md.PR.geld,
    };
  });
await p.keyboard.press('KeyQ');
await p.evaluate(() => __stap(60, true));
q = await knop();
assert.ok(q.zicht && !q.aan && !q.huur, 'de keuze staat er niet: ' + JSON.stringify(q));
assert.match(q.zin, /€120 per vracht/);
await foto('huurkeuze');
assert.ok(
  await p.evaluate(() => {
    const [a, b] = ['#rijhulp', '#meter'].map((k) => document.querySelector(k).getBoundingClientRect());
    return !a.width || a.bottom <= b.top;
  }),
  'de besturing valt over de meter',
);
if (MOB) await p.tap('#d_huur');
else await p.keyboard.press('KeyN');
q = await knop();
assert.ok(q.aan && q.huur && /stoppen/.test(q.zin), 'inhuren lukt niet: ' + JSON.stringify(q));
await tot(() => (__stap(4, true), __md.BK.GK.mais.maat), 'de chauffeur komt niet');
await foto('chauffeur');
// hij loste een vracht: de opbrengst min zijn loon is voor jou, en je missie telt niet mee
const stand = () => p.evaluate(() => [__md.PR.geld, __md.BK.GK.W.vrachten]);
const voor = await stand();
await p.evaluate(() => (__md.BK.GK.W.telMee(1, 'mais', 'huur'), __stap(5, true)));
const na = await stand();
assert.deepEqual([na[0] - voor[0], na[1] - voor[1]], [100, 0]);
if (MOB) await p.tap('#d_huur');
else await p.click('#d_huur');
q = await knop();
assert.ok(!q.aan && !q.huur, 'stoppen lukt niet');
assert.deepEqual(fouten, []);
console.log('zelf hakselen klopt', MOB ? '(telefoon)' : '');
await b.close();
s.stop();
process.exit();
