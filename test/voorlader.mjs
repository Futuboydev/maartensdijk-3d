// De voorlader: prikt hij een baal aan, blijft die zitten, en ligt een stapel netjes? Eerst alleen rekenen, met beide trekkers
// en met grote stappen. Daarna als bezoeker. Met beeld erachter komen er beelden in werk/voorlader_*.jpg.
//   node test/voorlader.mjs          VORM=groot node test/voorlader.mjs beeld          REKEN=1 node test/voorlader.mjs
import path from 'path';
import { writeFileSync } from 'fs';
import assert from 'node:assert/strict';
import { dorp } from './dorp.mjs';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { Balen } from '../src/balen.js';
import { Land } from '../src/land.js';
import { Rit } from '../src/rit.js';
import { maakBaal } from '../src/samenbalen.js';
import { laadModel } from '../src/voertuig.js';
import { laaghoogte, Voorlader } from '../src/voorlader.js';

const S = { x: 0, z: 0, kijk: 0, t: {}, joy: [0, 0], zet: (x, z, kijk) => Object.assign(S, { x, z, kijk }) },
  land = new Land(),
  langs = Math.atan2(-land.langs[0], -land.langs[1]);

async function klaarzetten(vorm) {
  const M = dorp(),
    model = await laadModel(M.L, 'trekker'),
    R = Object.assign(new Rit({ M, S, kaart: null, naam: () => '' }), { vorm }),
    t = await R.haal('trekker'),
    B = new Balen(M, {});
  B.begin(await laadModel(M.L, 'balen'), model, { schaduw() {}, bij() {} });
  const gezegd = [],
    W = new Voorlader(M, await laadModel(M.L, 'voorlader'), model, land, { zeg: (w) => gezegd.push(w) });
  W.B = B;
  M.leven.push(W);
  B.werktuigen = [W];
  // zonder de balen die er al lagen, en met een paar op vaste plekken
  B.L = [];
  t.motor = true;
  t.toon(true);
  return { M, R, t, B, W, gezegd };
}

for (const vorm of ['klein', 'groot'])
  for (const dt of [1 / 60, 0.2]) {
    const { M, t, B, W, gezegd } = await klaarzetten(vorm),
      stap = () => {
        t.tik(dt);
        B.tik(dt);
        W.tik(dt);
      },
      wacht = (tellen, klaar = () => false) => {
        for (let n = 0; n < tellen; n += dt) {
          if (klaar()) return true;
          stap();
        }
        return klaar();
      },
      stil = () => {
        Object.assign(t.in, { gas: 0, rem: 0 });
        t.v = 0;
      },
      /** baal i op [vooruit, links] vanaf (x, z) */
      leg = (i, v, l, draai = 0) => {
        const [x, z] = [
          t.x - Math.sin(langs) * v - Math.cos(langs) * l,
          t.z - Math.cos(langs) * v + Math.sin(langs) * l,
        ];
        const b = B.erbij(i, x, z);
        b.kijk = langs + draai;
        B.neer(b);
        return b;
      };
    t.neerzetten(...land.uit(27.5, 20), langs);
    W.koppel(t);
    assert.equal(t.voorop, W);
    assert.ok(t.past(t.x, t.z, t.kijk), 'de voorlader past niet midden in het weiland');
    assert.equal(t.wissel(vorm === 'klein' ? 'groot' : 'klein'), false, 'de trekker wisselt met de voorlader erop');
    assert.equal(W.leg(), 'leeg');
    const eerste = leg(0, 9, 0.15, 0.2),
      naast = leg(1, 9, 3);
    // rustig in de baal rijden: hij blijft aan de tanden en gaat mee
    t.in.gas = 0.4;
    assert.ok(
      wacht(12, () => {
        if (t.v > 1.5) t.in.gas = 0;
        else t.in.gas = 0.4;
        return W.baal;
      }),
      `${vorm}: de baal komt niet aan de tanden`,
    );
    assert.equal(W.baal, eerste);
    wacht(0.5);
    const [v0] = W.in(eerste.p.x, eerste.p.z);
    assert.ok(Math.abs(v0 - W.bord - 0.625) < 0.15, 'de baal zit niet tegen het bord: ' + (v0 - W.bord));
    stil();
    wacht(3);
    assert.ok(Math.abs(eerste.p.y - W.h - 0.95) < 0.02, 'de baal gaat niet van de grond: ' + eerste.p.y);
    // samen spelen: de anderen krijgen hem als een baal die zweeft
    assert.equal(maakBaal(eerste)[3], 1);
    assert.ok(maakBaal(eerste)[6] > 25);
    assert.equal(naast.waar, 'ligt');
    // neerleggen: op de grond, en pas weer pakken als de tanden eruit zijn
    assert.equal(W.leg(), null);
    assert.ok(
      wacht(5, () => !W.baal),
      'hij legt de baal niet neer',
    );
    assert.equal(eerste.waar, 'ligt');
    assert.ok(Math.abs(eerste.p.y - eerste.grond - 0.625) < 1e-6);
    wacht(1);
    assert.equal(W.baal, null, 'hij pakt de baal meteen weer op');
    const ligt = eerste.p.clone();
    t.in.rem = 1;
    assert.ok(
      wacht(8, () => W.net === null),
      'de tanden komen niet uit de baal',
    );
    wacht(1);
    stil();
    assert.ok(eerste.p.distanceTo(ligt) < 0.01, 'de baal rolt mee als je achteruit gaat');
    // stapelen: twee tegen elkaar, de derde erbovenop
    B.L = [];
    t.neerzetten(...land.uit(27.5, 20), langs);
    W.hoog = W.model.laag;
    const los = leg(5, W.bord + 0.66, 0);
    wacht(0.4);
    assert.equal(W.baal, los);
    const ver = 12,
      links = leg(6, ver, 0.63, Math.PI / 2),
      rechts = leg(7, ver, -0.63, Math.PI / 2);
    W.wil = true;
    wacht(6, () => W.hoog === W.doel);
    assert.ok(W.hoog > 2.9, 'de armen gaan niet hoog genoeg: ' + W.hoog);
    t.in.gas = 0.4;
    wacht(60, () => {
      t.in.gas = t.v > 1 ? 0 : 0.4;
      return W.in(links.p.x, links.p.z)[0] < W.bord + 0.7;
    });
    stil();
    wacht(0.3);
    assert.ok(links.waar === 'ligt' && rechts.waar === 'ligt', `${vorm}: de trekker duwt de onderste balen weg`);
    const p = W.plek();
    assert.equal(p.laag, 1, `${vorm}: hij vindt de plek boven op twee balen niet: ` + JSON.stringify(p));
    assert.equal(W.leg(), null);
    assert.ok(wacht(8, () => !W.baal));
    assert.equal(los.laag, 1);
    assert.ok(Math.abs(los.p.y - los.grond - laaghoogte(0.625, 1)) < 1e-6);
    assert.deepEqual([links.draagt, rechts.draagt, los.steunt.length], [1, 1, 2]);
    assert.equal(maakBaal(los)[6], 1);
    assert.equal(W.gestapeld, 1);
    // achteruit eraf, en met de armen omhoog kun je hem er weer af halen
    t.in.rem = 1;
    wacht(10, () => W.net === null);
    wacht(1.2);
    stil();
    wacht(3);
    assert.equal(W.baal, null);
    assert.ok(Math.abs(W.hoog - los.p.y) < 0.05, 'de tanden mikken niet op de bovenste baal: ' + W.hoog);
    t.in.gas = 0.4;
    assert.ok(
      wacht(40, () => {
        t.in.gas = t.v > 1 ? 0 : 0.4;
        return W.baal === los;
      }),
      `${vorm}: de bovenste baal komt niet los`,
    );
    stil();
    assert.deepEqual([links.draagt, rechts.draagt, los.steunt.length], [0, 0, 0]);
    // nemen de anderen hem af, dan zijn de tanden leeg
    los.zet('ver');
    wacht(0.3);
    assert.equal(W.baal, null);
    // afkoppelen: hij blijft staan en je rijdt achteruit weg
    W.wil = false;
    wacht(8, () => W.hoog === W.model.laag);
    W.koppel(null);
    assert.equal(t.voorop, null);
    const staat = [W.x, W.z];
    t.in.rem = 1;
    wacht(6);
    stil();
    assert.ok(Math.hypot(t.x - staat[0], t.z - staat[1]) > 5, 'de trekker zit vast in de losse voorlader');
    assert.deepEqual([W.x, W.z], staat);
    assert.ok(M.hinder(...W.uit(2, 0), t), 'je rijdt dwars door de losse voorlader');
    console.log(vorm, `stappen van ${dt.toFixed(2)} s:`, gezegd.join(' '));
  }
console.log('rekenen goed');
if (process.env.REKEN) process.exit(0);

// ---- als bezoeker ----
const s = await server(),
  b = await browser(),
  fouten = [],
  beelden = process.argv[2] === 'beeld';
async function bezoek(opties, vorm, taal = 'nl') {
  const c = await b.newContext(opties),
    p = await c.newPage();
  p.on('pageerror', (e) => fouten.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error' && /shader|voorlader/i.test(m.text())) fouten.push(m.text());
  });
  luister(p);
  await p.addInitScript(
    ([vorm, taal]) => {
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
        localStorage.setItem('md_taal', JSON.stringify(taal));
        localStorage.setItem('md_trekker', JSON.stringify(vorm));
      } catch {}
    },
    [vorm, taal],
  );
  await p.goto(s.url);
  await p.waitForFunction(() => window.__md?.BK?.klaar && __md.R.vloot.chinook, null, { timeout: 90000, polling: 100 });
  await p.evaluate(() => document.querySelector('#b_trekker').click());
  await p.evaluate(() => document.querySelector('#draai button').click());
  await p.waitForFunction(() => __md.R.v?.soort === 'trekker', null, { timeout: 60000, polling: 100 });
  await p.evaluate(() => __frame(2));
  await p.waitForFunction(() => __md.BK.EK.klaar, null, { timeout: 60000, polling: 100 });
  return p;
}
async function proef(vorm) {
  const telefoon = vorm === 'groot',
    p = await bezoek(
      telefoon
        ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }
        : { viewport: { width: 1200, height: 675 } },
      vorm,
      telefoon ? 'en' : 'nl',
    ),
    beeld = (n) => p.evaluate((n) => __frame(n), n),
    tekst = (k) => p.evaluate((k) => document.querySelector(k).textContent, k),
    druk = async (id, toets) => {
      if (telefoon)
        await p.evaluate((id) => document.querySelector(id).dispatchEvent(new PointerEvent('pointerdown')), id);
      else await p.keyboard.press(toets);
      await beeld(2);
    },
    bewaar = (naam) => ({
      path: path.join(WERK, `voorlader_${vorm}_${naam}.jpg`),
      quality: 90,
      type: 'jpeg',
      timeout: 120000,
    }),
    foto = async (naam) => {
      if (!beelden) return;
      await beeld(12);
      await p.screenshot(bewaar(naam));
    },
    // van opzij: [vooruit, links, hoogte, kijkrichting vanaf de trekker, omhoog]
    kijk = async (naam, v, l, oog, draai, hoogte) => {
      if (!beelden) return;
      await p.evaluate(
        ([v, l, oog, draai, hoogte]) => {
          const { M, R, BK } = __md,
            [x, z] = BK.VK.W.uit(v, l);
          for (let i = 0; i < 14; i++) M.teken(x, oog, z, R.v.kijk + draai, hoogte, 0.03, { fov: 50 });
          M.R.getContext().finish();
        },
        [v, l, oog, draai, hoogte],
      );
      await p.locator('canvas').first().screenshot(bewaar(naam));
    },
    // rijden zonder te tekenen, tot het klaar is of de tijd op is
    door = (tellen, in_ = {}, tot = 'false') =>
      p.evaluate(
        ([tellen, in_, tot]) => {
          const { R, BK } = __md,
            W = BK.VK.W,
            op = new Function('W', 'v', 'B', `return ${tot}`);
          let n = 0;
          for (; n < tellen * 30 && !op(W, R.v, BK.B); n++) {
            Object.assign(R.v.in, { gas: 0, rem: 0, stuur: 0 }, in_);
            if (R.v.v > 1.2) R.v.in.gas = 0;
            R.v.tik(1 / 30);
            BK.beweeg(1 / 30);
          }
          Object.assign(R.v.in, { gas: 0, rem: 0, stuur: 0 });
          R.v.v = 0;
          return n < tellen * 30;
        },
        [tellen, in_, tot],
      );
  await p.evaluate(() => __md.spring({ x: -23.2, y: 145.2, k: 77 }));
  await p.waitForFunction(() => document.querySelector('#waas').className === 'weg', null, {
    timeout: 30000,
    polling: 100,
  });
  await beeld(8);
  assert.equal(await tekst('#erfvak button:nth-child(8) b'), telefoon ? 'Front loader' : 'Voorlader');
  if (beelden) {
    await p.evaluate(() => {
      const { M, BK } = __md,
        { x, z, kijk } = BK.VK.W;
      for (let i = 0; i < 14; i++) M.teken(x - 5, 3, z + 7, -0.75, -0.15, 0.03, { fov: 55, kijk });
      M.R.getContext().finish();
    });
    await p.locator('canvas').first().screenshot(bewaar('los'));
  }
  if (telefoon) await p.tap('#erfvak button:nth-child(8)');
  else await p.keyboard.press('8');
  await beeld(4);
  assert.equal(await p.evaluate(() => __md.BK.werktuig?.W.soort), 'voorlader');
  assert.ok(await p.isVisible('#m_laadvak'), 'de teller staat niet in beeld');
  assert.ok(await p.evaluate(() => !document.querySelector('#d_los').hidden), 'er is geen knop om neer te leggen');
  await foto('erf');
  await druk('#d_los', 'q');
  assert.match(await tekst('#melding'), telefoon ? /no bale on the spikes/ : /geen baal op de tanden/);
  // naar een vrij stuk van het hooiland, met drie balen op een rij
  await p.evaluate(() => {
    const { R, BK, M } = __md,
      { B } = BK,
      W = BK.VK.W,
      land = M.weiland,
      langs = Math.atan2(-land.langs[0], -land.langs[1]);
    for (const b of B.L) if (land.bij(b.p.x, b.p.z)) b.p.x += 400;
    R.v.neerzetten(...land.uit(27.5, 30), langs);
    BK.beweeg(0.1);
    [
      [8, 0, 0],
      [17, 0.63, Math.PI / 2],
      [17, -0.63, Math.PI / 2],
    ].forEach(([v, l, draai], i) => {
      const b = B.L[i];
      [b.p.x, b.p.z] = W.uit(v, l);
      b.kijk = langs + draai;
      B.neer(b);
    });
    B.beeld.schaduw(B.L);
  });
  await beeld(4);
  await foto('voor');
  assert.ok(await door(20, { gas: 0.5 }, 'W.baal'), 'hij pakt de baal niet');
  await door(1.5);
  await beeld(2);
  assert.match(await tekst('#melding'), telefoon ? /Got it! Lift it with the arms/ : /Hij zit eraan! Til hem op met E/);
  await foto('geprikt');
  await kijk('zij', 3.2, 7, 1.7, -Math.PI / 2, -0.06);
  await druk('#d_laad', 'e');
  await door(6, {}, 'W.hoog === W.doel');
  await foto('omhoog');
  await kijk('hoog', 3.2, 8, 1.9, -Math.PI / 2, 0.03);
  assert.ok(await door(40, { gas: 0.5 }, 'W.plek().laag'), 'hij komt niet boven de twee balen');
  await door(20, { gas: 0.5 }, 'W.in(B.L[1].p.x, B.L[1].p.z)[0] < W.bord + 0.7');
  await p.evaluate(() => __md.BK.beweeg(0.5));
  assert.ok(
    await p.evaluate(() => document.querySelector('#d_los').classList.contains('kan')),
    'de knop licht niet op',
  );
  await foto('boven');
  await druk('#d_los', 'q');
  assert.ok(await door(8, {}, '!W.baal'), 'hij legt hem niet neer');
  await door(0.6);
  await beeld(2);
  assert.match(await tekst('#melding'), telefoon ? /Neatly stacked/ : /Netjes gestapeld/);
  assert.equal(await tekst('#m_laadvak b'), '1');
  assert.deepEqual(await p.evaluate(() => __md.BK.B.L.slice(0, 3).map((b) => [b.waar, b.laag])), [
    ['ligt', 1],
    ['ligt', 0],
    ['ligt', 0],
  ]);
  await door(3, { rem: 1 });
  await foto('stapel');
  await kijk('naast', 6, 7, 2, -1.2, -0.08);
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('md_erf')).voorlader), 1);
  // afkoppelen: eerst zakken, dan los, en de andere knoppen komen terug
  await druk('#d_kar', 'b');
  assert.match(await tekst('#melding'), telefoon ? /still coming down/ : /zakken nog/);
  await door(6);
  await druk('#d_kar', 'b');
  assert.equal(await p.evaluate(() => __md.BK.hangt), false, 'de voorlader blijft vastzitten');
  assert.equal(await p.isVisible('#m_laadvak'), false);
  assert.ok(await door(8, { rem: 1 }, '!W.losVan'), 'je komt niet los van de voorlader');
  await foto('af');
  console.log(vorm, 'goed');
  await p.context().close();
}
for (const vorm of process.env.VORM ? [process.env.VORM] : ['klein', 'groot']) await proef(vorm);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
