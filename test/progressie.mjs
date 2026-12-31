// Geld en voertuigen: rekent na dat niemand vast kan lopen, en kijkt in het spel of de shop en de uitslagen het goede tonen.
//   node test/progressie.mjs         met beeld erachter komt er een plaatje van de shop in werk/shop.jpg
import path from 'path';
import assert from 'node:assert/strict';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import {
  BAAL,
  EERSTE,
  MISSIE,
  MISSIES,
  Progressie,
  RACE,
  SAMEN,
  STER,
  VASTGOED,
  VOERTUIGEN,
} from '../src/progressie.js';

import { maakOpslag } from '../src/opslag.js';
import { volgendeTrekker, trekkerVrij } from '../src/trekkerkeuze.js';

// Beide modi delen dezelfde browser, maar nooit hun voortgang.
{
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const normaal = maakOpslag(false, storage),
    vrij = maakOpslag(true, storage);
  const p = new Progressie({ bewaar: normaal }),
    q = new Progressie({ bewaar: vrij, sandbox: true });
  p.verdien(180);
  assert.ok(p.koop('auto'));
  q.verdien(999);
  assert.ok(q.mag('f35'));
  assert.equal(new Progressie({ bewaar: maakOpslag(false, storage) }).geld, 0);
  assert.equal(new Progressie({ bewaar: maakOpslag(false, storage) }).mag('f35'), false);
  assert.equal(new Progressie({ bewaar: maakOpslag(true, storage), sandbox: true }).geld, 999);
  assert.equal(JSON.parse(data.get('md_progressie')).voertuigen[0], 'auto');
  assert.deepEqual(JSON.parse(data.get('md_sandbox_progressie')).voertuigen, []);
}

// Munda: alleen een geldige aankoop betaalt, bezit en saldo blijven samen bewaard.
{
  const data = new Map(),
    storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const bewaar = maakOpslag(false, storage),
    vrij = maakOpslag(true, storage);
  bewaar.zet('progressie', { geld: 25000, voertuigen: ['auto'], missies: { balen: true } });
  let p = new Progressie({ bewaar });
  assert.equal(p.bezitVastgoed('dorpswoning'), false);
  assert.equal(p.koopVastgoed('rijtjeshuis'), false);
  for (const id of ['constructor', '__proto__', null, [], 'onbekend']) assert.equal(p.koopVastgoed(id), false);
  assert.equal(p.geld, 25000);
  assert.equal(p.koopVastgoed('dorpswoning'), true);
  assert.equal(p.geld, 0);
  assert.equal(p.koopVastgoed('dorpswoning'), false);
  p = new Progressie({ bewaar });
  assert.equal(p.geld, 0);
  const dag = new Date('2026-12-29T12:00Z');
  assert.equal(p.huurinkomsten(dag), 250);
  assert.equal(new Progressie({ bewaar }).huurinkomsten(dag), 0);
  assert.equal(p.huurinkomsten(new Date('2026-12-30T12:00Z')), 250);
  assert.equal(p.geld, 500);
  assert.ok(p.bezitVastgoed('dorpswoning') && p.eigen('auto') && p.voltooid('balen'));
  const q = new Progressie({ bewaar: vrij, sandbox: true });
  assert.equal(q.bezitVastgoed('dorpswoning'), false);
  for (const id of Object.keys(VASTGOED)) assert.equal(q.koopVastgoed(id), true);
  assert.equal(q.geld, 0);
  assert.equal(q.koopVastgoed('landhuis'), false);
  assert.equal(new Progressie({ bewaar: vrij, sandbox: true }).bezitVastgoed('landhuis'), true);
  assert.equal(new Progressie({ bewaar }).bezitVastgoed('landhuis'), false);
  bewaar.zet('progressie', { geld: 50, vastgoed: ['landhuis', 'landhuis', 'constructor', 4, null] });
  assert.deepEqual(new Progressie({ bewaar }).staat.vastgoed, ['landhuis']);
}

// Munda: alleen bezit levert huur op, maximaal eenmaal per kalenderdag.
{
  const data = new Map(),
    storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const bewaar = maakOpslag(false, storage),
    vrij = maakOpslag(true, storage);
  const vandaag = new Date('2026-12-29T10:00:00Z'),
    morgen = new Date('2026-12-30T00:00:00Z');
  let p = new Progressie({ bewaar });
  assert.equal(p.huurinkomsten(vandaag), 0);
  assert.equal(p.staat.laatsteHuur, null);
  p.verdien(60000);
  assert.ok(p.koopVastgoed('dorpswoning'));
  assert.ok(p.koopVastgoed('rijtjeshuis'));
  assert.equal(p.huur, 600);
  assert.equal(p.huurBeschikbaar(vandaag), 600);
  assert.equal(p.huurinkomsten(new Date('ongeldig')), 0);
  assert.equal(p.huurinkomsten(vandaag), 600);
  assert.equal(p.geld, 600);
  assert.equal(p.huurinkomsten(new Date('2026-12-29T23:59:59Z')), 0);
  p = new Progressie({ bewaar });
  assert.equal(p.geld, 600);
  assert.equal(p.huurBeschikbaar(vandaag), 0);
  assert.equal(p.huurinkomsten(new Date('2026-12-28T10:00:00Z')), 0, 'klok terugzetten levert niets op');
  assert.equal(p.huurinkomsten(morgen), 600);
  assert.equal(p.geld, 1200);
  assert.equal(p.huurinkomsten(new Date('2027-01-05T00:00:00Z')), 600, 'geen inhaalhuur voor gemiste dagen');
  const q = new Progressie({ bewaar: vrij, sandbox: true });
  assert.ok(q.koopVastgoed('landhuis'));
  assert.equal(q.huur, 0);
  assert.equal(q.huurinkomsten(vandaag), 0);
  assert.equal(q.geld, 0);
  assert.equal(new Progressie({ bewaar }).geld, 1800);
  bewaar.zet('progressie', { geld: Number.MAX_SAFE_INTEGER, vastgoed: ['landhuis'], laatsteHuur: 'onzin' });
  p = new Progressie({ bewaar });
  assert.equal(p.staat.laatsteHuur, null);
  assert.equal(p.huurinkomsten(vandaag), 0, 'geen overloop');
  assert.equal(p.staat.laatsteHuur, null);
}

// De industriële missie beloont elke drie producties.
{
  const p = new Progressie({ bewaar: { lees: () => null, zet: () => {} } });
  p.tel('charcuterie', 1);
  p.tel('charcuterie', 2);
  assert.equal(p.geld, 0);
  p.tel('charcuterie', MISSIES.charcuterie.doel);
  assert.equal(p.geld, MISSIES.charcuterie.loon);
}
// ---- rekenen ----
const opslag = () => {
  const data = {};
  return { lees: (k, d) => (k in data ? structuredClone(data[k]) : d), zet: (k, v) => (data[k] = structuredClone(v)) };
};
{
  const bewaar = opslag(),
    p = new Progressie({ bewaar });
  assert.equal(p.geld, 0);
  for (const s in VOERTUIGEN) assert.equal(p.mag(s), s === 'trekker', 'Alleen de trekker is vrij te lenen');
  assert.equal(p.balen(7), null);
  assert.deepEqual(p.balen(8), { missie: true, geld: MISSIE.geld });
  assert.equal(p.balen(8), null, 'dezelfde balen tellen een keer');
  assert.deepEqual(p.balen(10), { missie: false, geld: 2 * BAAL.geleend });
  assert.equal(p.geld, MISSIE.geld + 2 * BAAL.geleend);
  // de trekker blijft te leen, de rest moet je kopen
  assert.deepEqual(
    Object.keys(VOERTUIGEN).filter((s) => p.leenbaar(s)),
    ['trekker'],
  );
  assert.equal(p.koop('fiets'), true);
  assert.equal(p.koop('fiets'), false);
  assert.equal(p.koop('f35'), false);
  // een nieuw bezoek: de missie betaalt niet nog eens, een baal wel, en al vanaf de eerste
  const q = new Progressie({ bewaar }),
    was = q.geld;
  assert.ok(q.voltooid('balen') && q.eigen('fiets'));
  assert.equal(q.balen(0), null);
  assert.deepEqual(q.balen(1), { missie: false, geld: BAAL.geleend });
  // en als het hooiland opnieuw begint, tellen de balen ook weer
  assert.equal(q.balen(0), null);
  assert.deepEqual(q.balen(1), { missie: false, geld: BAAL.geleend });
  assert.equal(q.geld, was + 2 * BAAL.geleend);
}
{
  // meer dan acht in een keer
  const p = new Progressie({ bewaar: opslag() });
  assert.deepEqual(p.balen(12), { missie: true, geld: MISSIE.geld + 4 * BAAL.geleend });
}
{
  // wie met de oude versie vastliep, kan van €250 alsnog alles bij elkaar rijden
  const bewaar = opslag();
  bewaar.zet('progressie', { geld: 250, voertuigen: [], missies: { balen: { beloning: 250, op: 1 } } });
  const p = new Progressie({ bewaar });
  assert.ok(p.leenbaar('trekker'));
  let n = 0;
  for (const s of Object.keys(VOERTUIGEN)) while (!p.koop(s)) p.balen(++n);
  assert.ok(n < 400);
  assert.equal(p.balen(n + 1).geld, BAAL.eigen, 'met je eigen trekker krijg je meer');
}
{
  const p = new Progressie({ bewaar: opslag() });
  assert.equal(p.race(3, 1), RACE[0] + EERSTE);
  assert.equal(p.race(3, 1), RACE[0], 'de eerste keer winnen telt een keer extra');
  assert.equal(p.race(3, 3), RACE[2]);
  assert.equal(p.race(4, 6), RACE[3]);
  assert.equal(p.race(4, 1, true), SAMEN);
  assert.equal(p.ringen(3, 0), 0);
  assert.equal(p.ringen(3, 2), 2 * STER + EERSTE);
  assert.equal(p.ringen(3, 3), 3 * STER);
  assert.equal(p.trein(0, 1), STER + EERSTE);
  assert.equal(p.trein(0, 3), 3 * STER);
  assert.equal(p.geld, 4 * STER + EERSTE + 2 * RACE[0] + 2 * EERSTE + RACE[2] + RACE[3] + SAMEN + 5 * STER);
}
{
  const bewaar = opslag();
  let p = new Progressie({ bewaar });
  for (const n of [Infinity, NaN, -10, 40, 59]) p.loop(n);
  p.balen(3);
  assert.equal(p.geld, 0);
  p = new Progressie({ bewaar });
  assert.equal(p.stand.lopen, 99);
  assert.equal(p.stand.balen, 3);
  p.loop(1.1);
  p.loop(150);
  assert.equal(p.geld, 40);
  assert.equal(p.koop('fiets'), true);
  assert.equal(p.koop('constructor'), false);
  assert.equal(p.geld, 0);
  p.balen(5);
  p.balen(5);
  p.erf({ balen: 8 });
  assert.equal(p.geld, 250);
  const klussen = { maaier: 1000, hark: 1000, pers: 4, kipper: 1 };
  p.erf(klussen);
  p = new Progressie({ bewaar });
  p.erf(klussen);
  assert.equal(p.geld, 250 + 150 + 180 + 200 + 120);
  p.erf({ maaier: 3000 });
  assert.equal(p.geld, 250 + 150 + 180 + 200 + 120 + 300);
  p.erf({ gelekipper: 1 });
  p.erf({ gelekipper: 1 });
  assert.equal(p.geld, 250 + 150 + 180 + 200 + 120 + 300 + 220);
  bewaar.zet('progressie', { geld: '123', voertuigen: { fiets: 1 }, stand: { maaier: -1 } });
  p = new Progressie({ bewaar });
  assert.equal(p.geld, 0);
  assert.equal(p.eigen('fiets'), false);
  assert.equal(p.stand.maaier, 0);
}
// Ook oudere voortgang zonder dubbele registratie geeft de beloning, maar geen tweede betaling.
{
  const bewaar = opslag();
  bewaar.zet('progressie', { geld: 125, stand: { balen: 8 }, missies: { gelekipper: true } });
  const p = new Progressie({ bewaar });
  assert.equal(volgendeTrekker('groot', p), 'akkerpro');
  assert.equal(volgendeTrekker('akkerpro', p), 'ultra');
  p.erf({ gelekipper: 1 });
  assert.equal(p.geld, 125);
  assert.equal(p.eigen('trekker'), false);
  assert.ok(trekkerVrij('ultra', new Progressie({ bewaar })));
}
// De trekkerbeloningen volgen de echte missietellers, kosten niets en blijven beschikbaar na opnieuw laden.
{
  const bewaar = opslag(),
    beloningen = [];
  let p = new Progressie({ bewaar, beloonKlus: (...a) => beloningen.push(a) });
  assert.equal(volgendeTrekker('groot', p), 'klein');
  assert.equal(trekkerVrij('akkerpro', p), false);
  assert.equal(trekkerVrij('ultra', p), false);
  p.balen(7);
  assert.equal(trekkerVrij('akkerpro', p), false);
  p.balen(8);
  assert.equal(volgendeTrekker('groot', p), 'akkerpro');
  assert.equal(volgendeTrekker('akkerpro', p), 'klein');
  p.erf({ gelekipper: 1 });
  assert.deepEqual(beloningen, [['gelekipper', 220, 'ultra']]);
  assert.equal(p.geld, 470);
  assert.equal(volgendeTrekker('akkerpro', p), 'ultra');
  p.erf({ gelekipper: 1 });
  p = new Progressie({ bewaar });
  assert.equal(p.geld, 470);
  assert.ok(trekkerVrij('akkerpro', p) && trekkerVrij('ultra', p));
  assert.equal(volgendeTrekker('ultra', p), 'klein');
  for (const id of ['constructor', '__proto__', null, 'onbekend']) assert.equal(trekkerVrij(id, p), false);
  const vrij = new Progressie({ sandbox: true });
  assert.ok(trekkerVrij('ultra', vrij));
  assert.equal(volgendeTrekker('akkerpro', vrij), 'ultra');
  assert.equal(vrij.geld, 0);
  // Wie eerder al een maïsvracht leverde, hoeft die na de balenmissie niet opnieuw te doen.
  const eerder = new Progressie();
  eerder.erf({ gelekipper: 1 });
  assert.equal(trekkerVrij('ultra', eerder), false);
  eerder.balen(8);
  assert.ok(trekkerVrij('ultra', eerder));
}
console.log('rekenen goed');

// ---- in het spel, als iemand die met de oude versie vastliep ----
const s = await server(),
  b = await browser(),
  p = await b.newPage({ viewport: { width: 960, height: 540 } }),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
luister(p);
await p.addInitScript(() => {
  // na elk beeld wachten tot het klaar is: anders stapelen ze zich op een trage computer op en komt het spel niet vooruit
  const vraag = window.requestAnimationFrame.bind(window),
    punt = new Uint8Array(4);
  window.requestAnimationFrame = (f) =>
    vraag((t) => {
      f(t);
      const R = window.__md?.M?.R;
      if (!R) return;
      R.setRenderTarget(null);
      R.getContext().readPixels(0, 0, 1, 1, 0x1908, 0x1401, punt);
    });
  try {
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem(
      'md_progressie',
      JSON.stringify({ geld: 250, voertuigen: [], missies: { balen: { beloning: 250, op: 1 } } }),
    );
  } catch {}
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.PR, null, { timeout: 90000, polling: 100 });
await p.press('#loop', 'Enter');
assert.equal(await p.evaluate(() => __md.PR.geld), 250, 'de opgeslagen voortgang wordt niet gelezen');
// de helikopter is dicht en opent de shop, met de trekker te leen
await p.evaluate(() => document.querySelector('#k_heli').click());
await p.waitForSelector('#shop[open]');
const lijst = await p.locator('.shopitem').allTextContents();
assert.match(
  lijst.find((q) => /Trekker/.test(q)),
  /€350, nu te leen/,
);
assert.match(
  lijst.find((q) => /Helikopter/.test(q)),
  /€1200$/,
);
assert.match(await p.textContent('#shoptip'), /€25 waard, met je eigen trekker €40/);
if (process.argv.includes('beeld'))
  await p.screenshot({ path: path.join(WERK, 'shop.jpg'), type: 'jpeg', timeout: 120000 });
await p.click('#shop .dicht');
// drie balen thuis
await p.waitForFunction(() => __md.BK?.B?.gebracht !== undefined, null, { timeout: 120000, polling: 200 });
await p.evaluate(() => (__md.BK.B.gebracht += 3));
await p.waitForFunction(() => __md.PR.geld === 325, null, { timeout: 120000, polling: 100 });
await p.waitForFunction(
  () => /Je verdient €75. Saldo: €325/.test(document.querySelector('#melding').textContent),
  null,
  {
    timeout: 30000,
    polling: 100,
  },
);
// en de trekker rijdt
await p.evaluate(() => document.querySelector('#k_trekker').click());
await p.waitForFunction(() => __md.R.v?.soort === 'trekker', null, { timeout: 120000, polling: 200 });
assert.equal(await p.locator('#shop[open]').count(), 0);
// Hetzelfde saldo in beide winkels; annuleren, kopen en nogmaals openen.
await p.click('#k_munda');
await p.waitForSelector('#munda[open]');
const woning = p.locator('#munda [data-vastgoed=dorpswoning]');
await woning.click();
assert.ok(await p.locator('#munda [data-doe=koop]').isDisabled());
await p.getByRole('button', { name: 'Sluiten', exact: true }).click();
await p.evaluate(() => __md.PR.verdien(25000));
await p.click('#k_munda');
await woning.click();
await p.click('#munda [data-doe=koop]');
await p.getByRole('button', { name: 'Annuleren', exact: true }).click();
assert.equal(await p.evaluate(() => __md.PR.geld), 25325);
await p.click('#munda [data-doe=koop]');
await p.getByRole('button', { name: 'Kopen', exact: true }).click();
assert.equal(await p.evaluate(() => __md.PR.geld), 325);
assert.match(await woning.textContent(), /Van jou/);
assert.match(await p.locator('#munda [role=status]').textContent(), /van jou/);
assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('md_progressie')).vastgoed[0]), 'dorpswoning');
assert.match(await p.locator('#shopknop').textContent(), /€325/);
await p.getByRole('button', { name: 'Sluiten', exact: true }).click();
await p.click('#k_munda');
assert.equal(await p.locator('#munda [data-doe=koop]').count(), 0);
const innen = p.locator('#mundahuur');
assert.ok(await innen.isEnabled());
await innen.click();
assert.equal(await p.evaluate(() => __md.PR.geld), 575);
assert.ok(await innen.isDisabled());
assert.match(await p.locator('#munda [role=status]').textContent(), /€250 huur/);
assert.match(await p.locator('#shopknop').textContent(), /€575/);
assert.match(
  await p.evaluate(() => JSON.parse(localStorage.getItem('md_progressie')).laatsteHuur),
  /^\d{4}-\d{2}-\d{2}$/,
);
await p.getByRole('button', { name: 'Sluiten', exact: true }).click();
await p.click('#k_munda');
assert.ok(await innen.isDisabled());
await p.getByRole('button', { name: 'Sluiten', exact: true }).click();
assert.deepEqual(fouten, []);
console.log('goed');
await b.close();
s.stop();
