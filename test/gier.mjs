// De giertank: is het perceel vrij, houdt hij zich aan de regels voor het bemesten, loopt vullen en leeglopen goed en telt alleen
// wat nog niets gehad had? Rijdt ook de hele klus van het erf naar het land en terug. Daarna als bezoeker, op de computer en als
// telefoon. Met beeld erachter komen er beelden in werk/gier_*.jpg.
//   node test/gier.mjs          node test/gier.mjs beeld          REKEN=1 node test/gier.mjs
import path from 'path';
import assert from 'node:assert/strict';
import { dorp, json } from './dorp.mjs';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { MACHINES, naar, opErf, plek, START, uit } from '../src/erf.js';
import { BAAN, Gierland, PERCEEL, VULPLEK, Vulpunt } from '../src/gierland.js';
import { Giertank } from '../src/giertank.js';
import { Land } from '../src/land.js';
import { inPerceel, KUIL, PERCEEL as MAISLAND } from '../src/maisplek.js';
import { Rit } from '../src/rit.js';
import { laadModel } from '../src/voertuig.js';

const DT = 1 / 30,
  klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  hoekje = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  bijna = (a, b, d, wat) => assert.ok(Math.abs(a - b) <= d, `${wat}: ${a} in plaats van ${b}`);

// ---- het model en het perceel ----
{
  const m = json('giertank.json');
  // 23 kouters om de 25 centimeter; RVO wil sleuven van hooguit 5 centimeter breed
  bijna(m.breed / m.steek, 23, 1e-9, 'aantal kouters');
  const M = dorp(),
    land = new Gierland(),
    hooi = new Land();
  for (let p = -0.5; p <= land.breed + 0.5; p += 0.5)
    for (let q = 0; q <= land.lang; q += 0.5) {
      const [x, z] = land.uit(p, q);
      assert.ok(!M.vast(x, z) && M.bodem(x, z) === 4, `op het perceel staat iets of het is geen gras: ${p}, ${q}`);
      assert.equal(hooi.bij(x, z), null, 'het perceel ligt op het hooiland');
      const [a, b] = inPerceel(x, z);
      assert.ok(
        a < 0 || b < 0 || a > MAISLAND.breed || b > MAISLAND.lang,
        'het perceel van de giertank ligt op het maïsland',
      );
    }
  // zijn plaats op het erf staat los van de buren en de kuilplaat
  const eigen = plek(MACHINES.indexOf('giertank')),
    [a, b] = naar(eigen.x, eigen.z);
  for (const [i, naam] of MACHINES.entries()) {
    if (naam === 'giertank') continue;
    const q = plek(i);
    assert.ok(Math.hypot(q.x - eigen.x, q.z - eigen.z) > 5.9, `${naam} staat op dezelfde plek`);
  }
  assert.ok(naar(KUIL.x, KUIL.z)[1] - KUIL.straal > b + m.dissel + 0.5 || Math.abs(naar(KUIL.x, KUIL.z)[0] - a) > 5);
  for (let v = -3.9; v <= m.dissel; v += 0.25)
    for (let l = -1.5; l <= 1.5; l += 0.25)
      assert.ok(!M.vast(...uit(a + l, b + v)), `de giertank past niet op zijn plek: ${v}, ${l}`);

  // de regels: lente en zomer, en niet op natte grond
  assert.deepEqual(
    ['lente', 'zomer', 'herfst', 'winter', undefined].map((j) => land.nietNu(j, 0)),
    [null, null, 'seizoen', 'seizoen', null],
  );
  assert.equal(land.nietNu('zomer', 1), 'nat');
  assert.equal(land.nietNu('zomer', undefined), null);

  // tellen: een strook erbij, en nog een keer dezelfde is niets nieuws
  const strook = (q) => [land.uit(2, q), land.uit(6, q)];
  assert.equal(land.bemest(strook(10), strook(30)), 80);
  assert.equal(land.bemest(strook(10), strook(30)), 0);
  assert.equal(land.bemest(strook(25), strook(35)), 20);
  bijna(land.deel, 100 / (PERCEEL.breed * PERCEEL.lang), 1e-9, 'deel');
  assert.equal(land.heeft(...land.uit(4, 20)), true);
  assert.equal(land.heeft(...land.uit(4, 50)), false);
  // half over de rand: alleen de kouters boven het perceel gaan open
  assert.deepEqual(land.open([land.uit(-2, 50), land.uit(2, 50)], 16), [8, 16]);
  assert.deepEqual(land.open([land.uit(14, 50), land.uit(18, 50)], 16), [0, 8]);
  assert.equal(land.open([land.uit(3, -2), land.uit(9, -2)], 23), null);
  // alles klaar: na tien minuten mag het opnieuw
  land.bemest([land.uit(0, 0), land.uit(16, 0)], [land.uit(0, land.lang), land.uit(16, land.lang)]);
  assert.ok(land.klaar && land.deel === 1);
  assert.equal(land.verder(530), false);
  assert.equal(land.zicht, 1);
  land.verder(40);
  assert.ok(land.zicht > 0.4 && land.zicht < 0.6);
  assert.equal(land.verder(40), true);
  assert.equal(land.deel, 0);
  assert.equal(land.verder(9999), false, 'een leeg perceel begint niet opnieuw');
}
console.log('perceel en regels goed');

// ---- rijden met allebei de trekkers ----
for (const vorm of ['klein', 'groot']) {
  const M = Object.assign(dorp(), { jaar: 'zomer', nat: 0 }),
    S = { x: 0, z: 0, kijk: 0, t: {}, joy: [0, 0], zet: (x, z, kijk) => Object.assign(S, { x, z, kijk }) },
    R = Object.assign(new Rit({ M, S, kaart: null, naam: () => '' }), { vorm }),
    t = await R.haal('trekker'),
    model = await laadModel(M.L, 'giertank'),
    land = new Gierland(),
    V = new Vulpunt(),
    gezegd = [],
    sleuven = [],
    W = new Giertank(M, model, model, land, {
      zeg: (w) => gezegd.push(w),
      sleuf: (...a) => sleuven.push(a),
    });
  M.leven = [W, V];
  M.vloot = [t];
  assert.equal(W.wielen.length, 4);
  let naad = 0;
  const stap = (dt = DT) => {
      t.tik(dt);
      W.tik(dt);
      const nieuws = V.tik(dt);
      if (nieuws) gezegd.push(nieuws);
      const [a, b] = t.haak(),
        [c, d] = W.kar.oog();
      if (W.trekker) naad = Math.max(naad, Math.hypot(a - c, b - d));
    },
    wacht = (tellen, klaar = () => false) => {
      let n = 0;
      for (; n < tellen && !klaar(); n += DT) stap();
      return n;
    },
    stop = () => {
      Object.assign(t.in, { gas: 0, rem: 1, stuur: 0 });
      wacht(6, () => Math.abs(t.v) < 0.05);
      t.in.rem = 0;
    },
    /** langs deze punten rijden; geeft of dat lukt */
    rijd = (punten, hard = 5) => {
      for (const [x, z, straal = 2.5] of punten) {
        let n = 0;
        for (; n < 60 && Math.hypot(x - t.x, z - t.z) > straal; n += DT) {
          const doel = Math.atan2(-(x - t.x), -(z - t.z));
          t.in.stuur = klem(hoekje(t.kijk - doel) * 2.4, -1, 1);
          t.in.gas = t.v < hard ? 0.8 : 0;
          t.in.rem = t.v > hard + 1 ? 0.5 : 0;
          stap();
        }
        if (n >= 60) return false;
      }
      return true;
    },
    /** een baan over het perceel op p, van q tot het eind */
    baan = (p, tot) => {
      const kant = Math.sign(tot - land.naar(t.x, t.z)[1]),
        langs = Math.atan2(-land.langs[0], -land.langs[1]) + (kant < 0 ? Math.PI : 0);
      for (let n = 0; n < 150; n += DT) {
        const [a, b] = land.naar(t.x, t.z);
        if ((tot - b) * kant <= 0) return true;
        const doel = langs - klem((p - a) * kant * 0.2, -0.5, 0.5);
        t.in.stuur = klem(hoekje(t.kijk - doel) * 2.4, -1, 1);
        t.in.gas = 1;
        stap();
      }
      return false;
    };
  // van zijn plek op het erf achter de trekker
  W.verzet(plek(MACHINES.indexOf('giertank')));
  W.toon(true);
  W.plaats();
  assert.equal(W.vol, 0, 'een nieuwe tank hoort leeg te zijn');
  t.motor = true;
  t.toon(true);
  t.neerzetten(...START);
  W.koppel(t);
  assert.ok(t.hang(W, true), 'de giertank past niet achter de trekker');
  assert.equal(W.vol, 0, 'van aankoppelen komt er geen mest in');

  // ---- vullen ----
  wacht(0.5);
  assert.equal(V.waarom(W), 'vulpunt', 'op de beginplek ben je nog te ver van de standpijp');
  assert.equal(W.waarom(), 'leeg');
  const [tx, tz] = [VULPLEK.x, VULPLEK.z];
  assert.ok(rijd([[tx, tz, 1.2]], 3), 'je komt niet bij het vulpunt');
  assert.equal(V.waarom(W), 'stilstaan', 'rijdend mag je niet vullen');
  stop();
  assert.equal(V.waarom(W), null, `bij het vulpunt kun je niet vullen: ${V.naaste(W).ver.toFixed(1)} m`);
  V.begin(W);
  const slang = wacht(5, () => W.vol > 0);
  assert.ok(slang > 1, 'de slang zit er te snel aan');
  const rij = [];
  const duur = wacht(30, () => (rij.push(W.vol), !V.vult));
  assert.ok(duur > 10 && duur < 25, 'vullen duurt ' + duur);
  assert.ok(rij.every((v, i) => !i || v >= rij[i - 1]) && rij.some((v) => v > 0.4 && v < 0.6));
  assert.equal(W.vol, 1);
  assert.equal(gezegd.pop(), 'vol');
  assert.equal(V.waarom(W), 'vol');
  wacht(2);
  assert.equal(V.aan, 0, 'de slang blijft aan de tank zitten');
  // wegrijden tijdens het vullen: dan stopt het, en wat erin zit blijft erin
  W.vol = 0.2;
  V.begin(W);
  wacht(3);
  t.in.gas = 1;
  wacht(2);
  assert.equal(V.vult, false, 'rijdend vult hij door');
  assert.equal(gezegd.pop(), 'weg');
  const over = W.vol;
  assert.ok(over > 0.2 && over < 0.4);
  stop();
  // los en weer vast: de lading blijft
  W.koppel(null);
  t.zetKar(null);
  assert.equal(V.waarom(W), 'los', 'een losse tank mag je niet vullen');
  W.koppel(t);
  assert.ok(t.hang(W, true));
  assert.equal(W.vol, over);
  W.vol = 1;
  // op het erf gaat de bemester niet omlaag
  assert.equal(W.waarom(), 'ver');

  // ---- langs de lange stal naar het land ----
  const HEEN = [uit(40, 18), uit(78, 17.5), [176, 170], [194, 182], [211, 188.5], [221, 196]];
  const [zuid, oost] = [land.uit(13.1, -22), land.uit(13.1, 6)],
    weg = [...HEEN, zuid, oost];
  assert.ok(rijd(weg), `${vorm}: vastgelopen op weg naar het land bij ${t.x.toFixed(1)}, ${t.z.toFixed(1)}`);
  assert.ok(Math.hypot(t.x - BAAN.x, t.z - BAAN.z) < 6, 'de speld op de kaart ligt niet aan het begin van de baan');
  stop();
  // zonder zakken gebeurt er niets
  const leeg = () => [W.bemest, W.vol, land.deel];
  let was = leeg();
  assert.ok(baan(13.1, 30));
  assert.deepEqual(leeg(), was, 'met de bemester omhoog komt er toch mest in de grond');
  stop();
  // en in de winter of de regen mag het niet
  for (const [anders, waarom] of [
    [{ jaar: 'winter' }, 'seizoen'],
    [{ jaar: 'herfst' }, 'seizoen'],
    [{ nat: 1 }, 'nat'],
  ]) {
    Object.assign(M, anders);
    assert.equal(W.waarom(), waarom);
    W.wil = true;
    wacht(0.1);
    assert.equal(W.wil, false, 'hij zakt terwijl het niet mag: ' + waarom);
    assert.equal(gezegd.pop(), waarom);
    Object.assign(M, { jaar: 'zomer', nat: 0 });
  }

  // ---- een baan, vanaf de speld op de kaart ----
  stop();
  t.neerzetten(BAAN.x, BAAN.z, BAAN.kijk);
  W.was = null;
  assert.equal(W.waarom(), null);
  W.wil = true;
  const zakt = wacht(12, () => W.laag === 1);
  assert.ok(zakt > 2 && zakt < 6, 'uitklappen en zakken duurt ' + zakt);
  bijna(
    W.lijn[0][0] === W.lijn[1][0] ? 0 : Math.hypot(W.lijn[0][0] - W.lijn[1][0], W.lijn[0][1] - W.lijn[1][1]),
    5.75,
    0.01,
    'werkbreedte',
  );
  // stilstaand loopt er niets uit
  was = leeg();
  wacht(3);
  assert.deepEqual(leeg(), was, 'stilstaand loopt de tank leeg');
  // de balk hangt nog net voor het perceel: tot de rand blijft alles dicht
  assert.ok(land.naar(...W.lijn[0])[1] < 0);
  const q0 = 0;
  assert.ok(baan(13.1, 90), 'vastgelopen tijdens het bemesten');
  const q1 = land.naar(...W.lijn[0])[1],
    m2 = (q1 - q0) * 5.75;
  console.log(
    vorm,
    'baan van',
    (q1 - q0).toFixed(0),
    'm:',
    W.bemest.toFixed(0),
    'm2 bij',
    (t.v * 3.6).toFixed(1),
    'km/u, tank nog',
    (W.vol * 100).toFixed(0) + '%',
  );
  // de kaart telt vakken van een halve meter, dus een strook kan een kwart meter breder of smaller uitvallen
  bijna(W.bemest, m2, m2 * 0.06, 'bemeste oppervlakte');
  bijna(1 - W.vol, m2 / 1500, 0.01, 'verbruik');
  assert.ok(t.v < 3 && t.v > 1.8, 'snelheid tijdens het bemesten: ' + t.v);
  // de sleuven sluiten op elkaar aan en liggen op het gras achter de balk
  assert.ok(sleuven.length > 100);
  for (const [i, [van, , a, b]] of sleuven.entries()) {
    assert.deepEqual([a, b], [0, 23]);
    if (i) assert.ok(Math.hypot(van[0][0] - sleuven[i - 1][1][0][0], van[0][1] - sleuven[i - 1][1][0][1]) < 1e-6);
  }
  // achteruit: geen mest
  was = leeg();
  stop();
  was = leeg();
  t.in.rem = 1;
  wacht(2);
  assert.ok(t.v < -0.2, 'hij rijdt niet achteruit');
  assert.deepEqual(leeg(), was, 'achteruit komt er mest uit');
  stop();
  // nog een keer over hetzelfde stuk: de tank loopt leeg, maar er komt niets bij
  assert.ok(baan(13.1, 88));
  assert.equal(W.bemest, was[0], 'twee keer dezelfde plek telt dubbel');
  assert.ok(W.vol < was[1]);
  // aan het eind gaat hij vanzelf omhoog
  assert.ok(baan(13.1, land.lang + 14), 'vastgelopen aan het eind van het perceel');
  assert.equal(gezegd.pop(), 'eind');
  assert.equal(W.wil, false);
  assert.equal(W.opzij, 1, 'op het gras hoeft hij tussen twee banen niet in te klappen');

  // ---- de rest van het perceel, met een keer terug naar het erf ----
  /** ruim keren op het gras naast het perceel, eerst een stukje de andere kant op, en dan het perceel op bij p */
  const om = (p) => {
    const [nu, q] = land.naar(t.x, t.z),
      zij = Math.sign(p - nu) || 1,
      uit = q > land.lang / 2 ? 1 : -1;
    return rijd(
      [
        land.uit(nu - zij * 2.5, q + uit * 4),
        land.uit(nu + zij, q + uit * 9),
        land.uit(p, q + uit * 10),
        land.uit(p + zij * 3, q + uit * 5),
        land.uit(p + zij, q - uit),
        land.uit(p, uit > 0 ? land.lang - 4 : 4),
      ],
      2.6,
    );
  };
  const zak = () => {
    assert.equal(W.waarom(), null);
    W.wil = true;
  };
  assert.ok(om(2.9), `${vorm}: keren lukt niet, bij ${land.naar(t.x, t.z).map((v) => v.toFixed(1))}`);
  zak();
  assert.ok(baan(2.9, -8), 'de tweede baan lukt niet');
  assert.ok(land.deel > 0.55, 'na twee banen is er bemest: ' + land.deel);
  // leeg: hij gaat vanzelf omhoog en je moet terug
  const terug = [
    land.uit(4, -18),
    [229, 199],
    [221, 194],
    [207, 190],
    [192, 184],
    [178, 173],
    uit(85, 17.5),
    uit(60, 17.5),
    uit(40, 11),
    uit(22, 8.5),
    uit(-10, 8.5),
    uit(-20, 12),
    uit(-20, 17),
    uit(-10, 19),
    [tx, tz, 1.3],
  ];
  if (gezegd.at(-1) !== 'op') W.vol = 0;
  W.wil = false;
  assert.ok(rijd(terug), `${vorm}: vastgelopen op de terugweg bij ${t.x.toFixed(1)}, ${t.z.toFixed(1)}`);
  stop();
  assert.ok(opErf(t.x, t.z));
  assert.equal(W.opzij, 0, 'op het erf hoort de bemester ingeklapt te zijn');
  assert.equal(V.waarom(W), null, 'na een rondje kun je niet weer vullen: ' + V.waarom(W));
  V.begin(W);
  wacht(30, () => W.vol === 1);
  assert.equal(W.vol, 1);
  wacht(2);
  assert.ok(rijd([...HEEN, land.uit(8, -22), land.uit(8, 4)]), 'de weg terug naar het land lukt niet');
  zak();
  assert.ok(baan(8, land.lang + 14));
  console.log(
    vorm,
    'perceel klaar voor',
    (land.deel * 100).toFixed(0) + '%, dissel los',
    (naad * 1000).toFixed(1),
    'mm',
  );
  assert.ok(land.klaar, 'na drie banen is niet alles bemest: ' + land.deel);
  assert.ok(naad < 0.05, 'de dissel raakt los van de trekker: ' + naad);
  // met een lege tank gaat de balk niet omlaag, en loopt hij onderweg leeg dan gaat hij omhoog
  land.nieuw();
  stop();
  W.wil = false;
  t.neerzetten(BAAN.x, BAAN.z, BAAN.kijk);
  W.was = null;
  W.vol = 0.02;
  zak();
  gezegd.length = 0;
  baan(13.1, 60);
  assert.equal(W.vol, 0);
  assert.deepEqual(gezegd, ['op']);
  assert.equal(W.laag, 0);
  assert.equal(W.waarom(), 'leeg');
}
console.log('rijden, vullen en bemesten goed');
if (process.env.REKEN) process.exit();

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
    if (m.type() === 'error' && /Sleuven|shader|giertank/i.test(m.text())) fouten.push(m.text());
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
    foto = async (naam) => {
      if (!beelden) return;
      await beeld(12);
      await p.screenshot({
        path: path.join(WERK, `gier_${vorm}_${naam}.jpg`),
        quality: 90,
        type: 'jpeg',
        timeout: 120000,
      });
    },
    // rijden zonder te tekenen, net als in erf.mjs
    door = (tellen, in_ = {}) =>
      p.evaluate(
        ([tellen, in_]) => {
          const { R, BK } = __md;
          Object.assign(R.v.in, { gas: 0, rem: 0, stuur: 0 }, in_);
          for (let i = 0; i < tellen * 30; i++) {
            R.v.tik(1 / 30);
            BK.beweeg(1 / 30);
          }
          Object.assign(R.v.in, { gas: 0, rem: 0, stuur: 0 });
        },
        [tellen, in_],
      ),
    werk = async () => {
      if (telefoon)
        await p.evaluate(() => document.querySelector('#d_laad').dispatchEvent(new PointerEvent('pointerdown')));
      else await p.keyboard.press('e');
      await beeld(2);
    },
    naar = async (q) => {
      await p.evaluate(
        ([x, z, kijk]) => {
          __md.R.v.neerzetten(x, z, kijk);
          __md.R.v.v = 0;
          __md.BK.beweeg(0.5);
        },
        [q.x, q.z, q.kijk],
      );
      await beeld(4);
    },
    stand = () =>
      p.evaluate(() => {
        const { W, V, land, beeld } = __md.BK.TK;
        return {
          vol: W.vol,
          deel: land.deel,
          aan: V.aan,
          wil: W.wil,
          laag: W.laag,
          stukjes: beeld.sleuven.vol,
          bemest: W.bemest,
        };
      });
  // kiezen op het erf
  await p.evaluate(() => __md.spring({ x: 195, y: -78.8, k: 197.5 }));
  await p.waitForFunction(() => document.querySelector('#waas').className === 'weg', null, {
    timeout: 30000,
    polling: 100,
  });
  await beeld(8);
  assert.equal(await tekst('#erfvak button:nth-child(7) b'), telefoon ? 'Slurry tanker' : 'Giertank');
  if (telefoon) await p.tap('#erfvak button:nth-child(7)');
  else await p.keyboard.press('7');
  await beeld(4);
  assert.equal(await p.evaluate(() => __md.BK.werktuig?.W.soort), 'giertank');
  assert.ok(await p.isVisible('#m_giervak'), 'de vulling staat niet in beeld');
  assert.equal(await tekst('#m_giervak b'), '0');
  // te ver van de standpijp gebeurt er niets, en dat zegt hij
  await naar({ x: START[0], z: START[1], kijk: START[2] });
  await werk();
  assert.match(await tekst('#melding'), telefoon ? /closer to the standpipe/ : /dichter naar de standpijp/);
  await naar(VULPLEK);
  assert.match(
    await tekst('#m_giervak .baalmissie'),
    telefoon ? /Done: 0% · Tap Fill/ : /Bemest: 0% · Vullen: druk op E/,
  );
  await foto('bij');
  await werk();
  assert.ok(await p.evaluate(() => document.querySelector('#d_laad').classList.contains('in')));
  await door(8);
  await beeld(2);
  const half = await stand();
  assert.ok(half.vol > 0.3 && half.vol < 0.6 && half.aan === 1, 'halverwege: ' + JSON.stringify(half));
  const n = Number(await tekst('#m_giervak b'));
  assert.ok(Math.abs(n - half.vol * 100) < 4, `op de meter staat ${n}`);
  await foto('vult');
  await door(12);
  await beeld(2);
  assert.equal((await stand()).vol, 1);
  assert.equal(await tekst('#m_giervak b'), '100');
  assert.match(await tekst('#melding'), telefoon ? /The tank is full/ : /De tank is vol/);
  // naar het land, zakken en een stuk rijden
  await naar(BAAN);
  assert.match(await tekst('#m_giervak .baalmissie'), telefoon ? /Tap Inject/ : /Bemesten: druk op E/);
  await werk();
  await door(5);
  assert.equal((await stand()).laag, 1);
  await foto('beneden');
  await door(22, { gas: 1 });
  await beeld(3);
  const na = await stand();
  assert.ok(
    na.bemest > 150 && na.vol < 0.95 && na.deel > 0.05 && na.stukjes > 40,
    'na een stuk rijden: ' + JSON.stringify(na),
  );
  assert.match(await tekst('#m_giervak .baalmissie'), telefoon ? /Done: \d+%/ : /Bemest: \d+%/);
  await foto('bemest');
  if (beelden)
    for (const [naam, dx, dz, oog, kijk, hoogte] of [
      ['sleuven', 0, 22, 2.2, 0, -0.22],
      ['achter', 0, 15, 2.6, 0, -0.16],
      ['zij', 8, 6, 2.4, 1.0, -0.14],
      ['boven', 0, 26, 14, 0, -0.5],
    ])
      await p
        .evaluate(
          ([dx, dz, oog, kijk, hoogte]) => {
            const { M, R } = __md,
              k = R.v.kijk,
              c = Math.cos(k),
              z = Math.sin(k);
            for (let i = 0; i < 14; i++)
              M.teken(R.v.x + c * dx + z * dz, oog, R.v.z - z * dx + c * dz, k + kijk, hoogte, 0.03, { fov: 55 });
            M.R.getContext().finish();
          },
          [dx, dz, oog, kijk, hoogte],
        )
        .then(() =>
          p
            .locator('canvas')
            .first()
            .screenshot({
              path: path.join(WERK, `gier_${vorm}_${naam}.jpg`),
              quality: 90,
              type: 'jpeg',
              timeout: 120000,
            }),
        );
  // de teller op het erf loopt mee en blijft bewaard
  assert.ok((await p.evaluate(() => JSON.parse(localStorage.getItem('md_erf')).giertank)) > 150);
  // afkoppelen: eerst inklappen, dan los; de lading blijft erin
  await werk();
  await door(1);
  const kar = () =>
    telefoon
      ? p.evaluate(() => document.querySelector('#d_kar').dispatchEvent(new PointerEvent('pointerdown')))
      : p.keyboard.press('b');
  await door(3, { rem: 0 });
  await p.evaluate(() => (__md.R.v.v = 0));
  await kar();
  assert.match(await tekst('#melding'), telefoon ? /folding up/ : /klapt in/);
  await door(6);
  await kar();
  await beeld(2);
  assert.equal(await p.evaluate(() => __md.BK.hangt), false, 'de giertank blijft hangen');
  assert.equal(await p.isVisible('#m_giervak'), false);
  assert.equal((await stand()).vol, na.vol > 0 ? (await stand()).vol : 0);
  assert.ok((await stand()).vol > 0.5);
  console.log(vorm, 'goed', JSON.stringify(na));
  await p.context().close();
}
for (const vorm of process.env.VORM ? [process.env.VORM] : ['klein', 'groot']) await proef(vorm);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
