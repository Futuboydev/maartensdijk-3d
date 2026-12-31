// Koeien voeren: is er plek, laadt de mengwagen uit de goede kuil, mengt hij, ligt er voor elke koe wat en eten ze het op?
// Eerst met de echte trekkers zonder browser, daarna als bezoeker. Met beeld erachter komen er beelden in werk/voeren_*.jpg.
//   node test/voeren.mjs          MOB=1 node test/voeren.mjs          node test/voeren.mjs beeld
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { dorp } from './dorp.mjs';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { naar, uit } from '../src/erf.js';
import { hoekOp, Mengwagen } from '../src/mengwagen.js';
import { Rit } from '../src/rit.js';
import { HEK, KOEIEN, KUILEN, muur, SILO, STAL, VOERPLEK } from '../src/voerplek.js';
import { HAP, MEEST, Voerwerk } from '../src/voerwerk.js';
import { laadModel } from '../src/voertuig.js';

{
  // rekenen: recept, mengen, verdelen en opeten
  const w = new Voerwerk();
  assert.equal(w.los(HEK.a0 + 1, 1), 0, 'er komt voer uit een lege wagen');
  for (const k of [0, 0, 0, 1, 1]) w.hap(k);
  assert.equal(w.inhoud, 5 * HAP);
  assert.ok(w.klopt && w.genoeg && !w.gemengd);
  for (let i = 0; i < 20; i++) w.roer(1);
  assert.ok(w.gemengd);
  w.hap(0);
  assert.ok(!w.gemengd, 'een nieuwe hap moet er weer door gemengd worden');
  w.roer(20);
  assert.equal(w.los(HEK.a0 - 1, 1), 0, 'er ligt voer naast het hek');
  for (let a = HEK.a0; w.inhoud; a += 0.02) w.los(HEK.a0 + ((a - HEK.a0) % (HEK.a1 - HEK.a0)), 1 / 60);
  assert.deepEqual(w.klaar(), [3, true, true, true]);
  assert.equal(w.klaar(), null, 'een ronde telt maar een keer');
  assert.ok(Math.abs(w.ligt - 6 * HAP) < 13);
  let t = 0;
  while (!w.tik(0.1) && t < 400) t += 0.1;
  assert.ok(t > 40 && t < 200, 'eten duurt ' + t);
  assert.equal(w.ligt, 0);
  // alles op een hoop is geen goed werk, en ongemengd ook niet
  const q = new Voerwerk();
  for (let i = 0; i < 5; i++) q.hap(0);
  while (q.los(HEK.a0 + 5, 0.1));
  assert.ok(q.inhoud > 0, 'een hoop kan niet eindeloos groeien');
  for (let a = 5; q.inhoud; a += 0.01) q.los(HEK.a0 + a, 0.02);
  assert.deepEqual(q.klaar(), [1, false, false, false]);
  const m = new Voerwerk();
  let n = 0;
  while (m.past()) m.hap(n++ % 2);
  assert.ok(m.inhoud <= MEEST);
  assert.ok(Math.abs(hoekOp(0) - hoekOp(5.4)) < 1e-9 && hoekOp(1.4) > 2 && hoekOp(2.9) < 1);
}
for (const vorm of ['klein', 'groot']) {
  const M = dorp(),
    w = new Voerwerk(),
    S = { x: 0, z: 0, kijk: 0, t: {}, joy: [0, 0], zet: (x, z, kijk) => Object.assign(S, { x, z, kijk }) },
    R = Object.assign(new Rit({ M, S, kaart: null, naam: () => '' }), { vorm });
  // er stond nog niets, en wat er nu staat is de silo, de schuur en verder niets
  for (let a = 28; a <= 63; a += 0.5)
    for (let b = 2; b <= 31; b += 0.5) assert.ok(!M.vast(...uit(a, b)), `op de voerplek staat iets: ${a}, ${b}`);
  M.muurBij = (x, z, h) => muur(x, z, h, w.weg);
  assert.ok(M.vast(...uit(46, HEK.b + 2)) && M.vast(...uit(58, 7)) && M.vast(...uit(SILO.a1 + 0.1, 12)));
  assert.ok(!M.vast(...uit(46, HEK.b - 1)) && !M.vast(...uit(SILO.a0 + 0.2, 7)) && !M.vast(...uit(46, 12)));
  const t = await R.haal('trekker'),
    zinnen = [],
    W = new Mengwagen(M, await laadModel(M.L, 'mengwagen'), w, { zeg: (z) => zinnen.push(z) });
  M.leven = [W];
  M.vloot = [t];
  W.toon(true);
  W.verzet(STAL);
  W.plaats();
  assert.equal(W.kar.raakt(W.kar.q).length, 0, 'de mengwagen staat ergens in');
  t.motor = true;
  t.toon(true);
  t.neerzetten(VOERPLEK.x, VOERPLEK.z, VOERPLEK.kijk);
  W.koppel(t);
  assert.ok(t.hang(W, true), vorm + ': de mengwagen past niet achter de trekker');
  const wacht = (s, doe) => {
      for (let i = 0; i < Math.round(s * 30); i++) {
        doe?.();
        t.tik(1 / 30);
        W.tik(1 / 30);
      }
    },
    // neus naar het westen, achterkant de kuil in
    west = Math.atan2(uit(0, 0)[0] - uit(-1, 0)[0], uit(0, 0)[1] - uit(-1, 0)[1]);
  for (const [k, keer] of [
    [0, 3],
    [1, 2],
  ])
    for (let i = 0; i < keer; i++) {
      const b = (KUILEN[k].b0 + KUILEN[k].b1) / 2;
      t.neerzetten(...uit(39, b), west);
      wacht(0.1);
      // achteruit tot hij voor de kuil staat
      wacht(14, () => {
        const q = W.voorKuil(),
          ver = !q || q[1] > 0.6;
        t.in.rem = ver && t.v > -1.4 ? 0.5 : 0;
        t.in.gas = !ver && t.v < -0.05 ? 0.6 : 0;
      });
      t.in.gas = t.in.rem = 0;
      const q = W.voorKuil();
      assert.ok(q && q[0] === k && q[1] < 1.1, `${vorm}: niet voor kuil ${k}: ${q} ${naar(W.x, W.z)}`);
      const x = t.x;
      W.hap(k);
      wacht(6, () => (t.in.gas = 1));
      assert.ok(Math.hypot(t.x - x) < 0.8 || W.hapt === null);
      t.in.gas = 0;
      wacht(1);
    }
  assert.ok(w.klopt && w.inhoud === 5 * HAP, `${vorm}: ${JSON.stringify(w.kg)}`);
  wacht(20);
  assert.ok(w.gemengd);
  // door de voergang, met het hek rechts en dan een keer met het hek links
  for (const [van, heen] of [
    [30, 1],
    [66, -1],
  ]) {
    if (heen < 0) for (const k of [0, 0, 0, 1, 1]) w.hap(k);
    w.roer(30);
    w.voer.fill(0);
    const kijk = west + (heen > 0 ? Math.PI : 0);
    t.neerzetten(...uit(van, HEK.b - 1.75), kijk);
    wacht(0.1);
    assert.ok(W.inGang, 'staat niet in de voergang');
    W.wil = true;
    wacht(40, () => (t.in.gas = W.wil ? 1 : 0));
    t.in.gas = 0;
    assert.equal(w.inhoud, 0, `${vorm}: niet leeg, nog ${w.inhoud} bij ${naar(W.x, W.z)}`);
    assert.deepEqual(w.klaar(), [3, true, true, true], vorm + ' ' + [...w.voer].map(Math.round));
    wacht(2);
  }
  assert.ok(zinnen.filter((z) => z === 'leeg').length === 2);
  console.log(vorm, 'geladen, gemengd en gevoerd');
}
assert.equal(new Voerwerk().koeien.length, KOEIEN);

const mobiel = !!process.env.MOB,
  beelden = process.argv[2] === 'beeld',
  fouten = [],
  s = await server(),
  b = await browser(),
  c = await b.newContext(
    mobiel
      ? { viewport: { width: 780, height: 390 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1100, height: 620 } },
  ),
  p = await c.newPage();
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => {
  if (m.text().includes('niet geladen') || /shader/i.test(m.text())) fouten.push(m.text());
});
luister(p);
await p.addInitScript((vorm) => {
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
    localStorage.setItem('md_trekker', JSON.stringify(vorm));
  } catch {}
}, 'klein');
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.BK?.klaar && __md.R.vloot.chinook, null, { timeout: 90000, polling: 100 });
await p.evaluate(() => document.querySelector('#b_trekker').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForFunction(() => __md.R.v?.soort === 'trekker', null, { timeout: 60000, polling: 100 });
await p.evaluate(() => __frame(2));
await p.waitForFunction(() => __md.BK.EK.klaar, null, { timeout: 60000, polling: 100 });
await p.evaluate(() => __frame(2));
await p.waitForFunction(() => __md.VK.klaar, null, { timeout: 60000, polling: 100 });
const zet = (a, k, heen) =>
    p.evaluate(
      ([[x, z], [x2, z2]]) => {
        __md.R.v.neerzetten(x, z, Math.atan2(x - x2, z - z2));
        __frame(4);
      },
      [uit(a, k), uit(a + heen, k)],
    ),
  // B hangt aan of af, E is de grote knop; op een telefoon zijn het knoppen op het scherm
  toets = (n) => (mobiel ? p.dispatchEvent(n === 'e' ? '#d_laad' : '#d_kar', 'pointerdown') : p.keyboard.press(n)),
  stand = () => p.evaluate(() => [!!__md.VK.W.trekker, __md.BK.trekker?.kar?.soort || null]),
  foto = async (naam, van, naar_) => {
    if (!beelden) return;
    const [x, z] = uit(van[0], van[2]),
      [x2, z2] = uit(naar_[0], naar_[2]),
      u = await p.evaluate(
        ([x, y, z, kijk, op]) => {
          for (let i = 0; i < 8; i++) __md.M.teken(x, y, z, kijk, op, i ? 0.03 : 1.3, { fov: 55 });
          return document.querySelector('canvas').toDataURL('image/jpeg', 0.92);
        },
        [x, van[1], z, Math.atan2(x - x2, z - z2), Math.atan2(naar_[1] - van[1], Math.hypot(x2 - x, z2 - z))],
      );
    writeFileSync(path.join(WERK, `voeren_${naam}.jpg`), Buffer.from(u.split(',')[1], 'base64'));
  };
// zoveel tellen verder rekenen zonder alles te tekenen
const werk = (tellen) =>
  p.evaluate((tellen) => {
    for (let i = 0; i < tellen * 30; i++) __md.BK.beweeg(1 / 30);
    __frame(1);
  }, tellen);
// ernaast staan en aanhangen
await zet(...naar(VOERPLEK.x, VOERPLEK.z), 1);
await toets('b');
assert.equal((await stand())[0], true, 'de mengwagen komt er niet achter');
await p.evaluate(() => __frame(8));
assert.ok(await p.isVisible('#m_voervak'));
const vak = await p.locator('#m_voervak').boundingBox(),
  { width, height } = p.viewportSize();
assert.ok(vak.x >= 0 && vak.x + vak.width <= width && vak.y + vak.height <= height, 'het vak past niet op het scherm');
await foto('erf', [30, 9, 2], [52, 1, 18]);
// een hap uit de maïskuil
const midden = (KUILEN[0].b0 + KUILEN[0].b1) / 2;
await zet(43, midden, -1);
const nogVer = await p.evaluate(() => __md.VK.W.voorKuil()[1]);
await zet(43 + nogVer - 0.5, midden, -1);
await toets('e');
assert.ok(await p.evaluate(() => !!__md.VK.W.hapt), 'de knop pakt geen hap');
await werk(2.9);
await foto('laden', [45, 2.8, 1.5], [51, 1.6, 7]);
await werk(2.9);
assert.equal(await p.evaluate(() => __md.VK.voer.kg.mais), HAP);
assert.match(await p.textContent('#m_voervak'), /200.*Druk op de knop voor een hap/);
// de rest erbij en dan de voergang in: dat levert geld op
await p.evaluate(() => {
  for (const k of [0, 0]) __md.VK.voer.hap(k);
  __frame(20);
});
// genoeg maïs: hij stuurt je naar de andere kuil, ook al sta je nog bij deze
assert.match(await p.textContent('#m_voervak'), /Graskuil: nog 2 happen/);
await p.evaluate(() => {
  for (const k of [1, 1]) __md.VK.voer.hap(k);
  __md.VK.voer.roer(30);
});
await zet(HEK.a0 - 4, HEK.b - 1.75, 1);
const geld = () => p.evaluate(() => __md.PR.geld),
  eerst = await geld();
await toets('e');
assert.ok(await p.evaluate(() => __md.VK.W.wil), 'de knop lost niet');
const rijd = (tot) =>
  p.evaluate((tot) => {
    const { R, VK, BK } = __md;
    for (let i = 0; i < 1500 && VK.voer.inhoud > tot; i++) {
      R.v.in.gas = 1;
      R.v.tik(1 / 30);
      BK.beweeg(1 / 30);
    }
    __frame(2);
    return VK.voer.inhoud;
  }, tot);
assert.ok((await rijd(500)) <= 500);
await foto('lossen', [40, 2.4, 18], [45, 0.8, 23.5]);
assert.equal(await rijd(0), 0);
assert.ok((await geld()) > eerst, 'voeren levert geen geld op');
assert.match(await p.textContent('#melding'), /★★★/);
await foto('eten', [57, 1.7, 21], [45, 0.8, 24.6]);
// weer los; dan is er weer plek voor een andere machine, en een andere machine kiezen maakt hem ook los
await p.evaluate(() => {
  __md.R.v.in.gas = 0;
  __md.R.v.v = 0;
  __frame(4);
});
await toets('b');
assert.equal((await stand())[0], false, 'de mengwagen gaat er niet af');
await p.evaluate(() => {
  __md.R.v.v = 0;
});
await toets('b');
assert.equal((await stand())[0], true, 'opnieuw aanhangen lukt niet');
await p.evaluate(() => {
  __md.R.v.v = 0;
  __md.BK.EK.kies('kipper');
});
assert.equal((await stand())[0], false, 'de mengwagen hangt nog aan de trekker');
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log(mobiel ? 'telefoon goed' : 'laptop goed');
