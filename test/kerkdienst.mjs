// De zondagse kerkdienst: de week telt door, je gaat zitten, hoort de tien geboden en geeft hooguit een keer in de collecte. Beelden in
// werk/kerkdienst_*.jpg.
//   node test/kerkdienst.mjs            laptop
//   MOB=1 node test/kerkdienst.mjs      telefoon, SMAL=1 erbij voor staand      BEELD=0  zonder beelden
import path from 'path';
import assert from 'node:assert/strict';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { DAGDUUR, Dagklok } from '../src/daglicht.js';
import { KIJK, naarDorp, vastIn } from '../src/kerk.js';
import { Progressie } from '../src/progressie.js';
import { BIJJOU, collectant, Dienst, JOUWRIJ, PLAATS, RIJEN, Week } from '../src/zondag.js';

// ---- rekenen, zonder browser ----
{
  // met een lopende klok is het precies elke zevende dag zondag, en elke middernacht telt een keer
  let bewaard = null;
  const klok = new Dagklok('auto'),
    W = new Week(null, (s) => (bewaard = s)),
    zondagen = [];
  let nieuw = 0;
  for (let s = 0; s < DAGDUUR * 15; s += 0.5) {
    klok.tik(0.5);
    if (!W.tik(0.5, klok)) continue;
    nieuw++;
    assert.ok(klok.uur < 0.1, 'de dag wisselt niet om middernacht');
    if (W.zondag) zondagen.push(W.dag);
  }
  assert.equal(nieuw, 15);
  assert.deepEqual(zondagen, [7, 14]);
  assert.equal(bewaard.dag, W.dag);
  assert.equal(new Week(bewaard).dag, W.dag, 'de dag blijft niet bewaard');
  // korte beurten halen middernacht nooit, maar tellen op
  let stand = null;
  for (let i = 0; i < 6; i++) {
    const k = new Dagklok('auto'),
      w = new Week(stand, (s) => (stand = s));
    for (let s = 0; s < 200; s++) (k.tik(1), w.tik(1, k));
  }
  assert.equal(stand.dag, 2);
  // stilgezet telt de speeltijd, en wisselen van tijdstip is geen nacht
  const vast = new Dagklok('middag'),
    V = new Week({ dag: 6, gespeeld: DAGDUUR - 2 });
  assert.equal(V.tik(1, vast), false);
  assert.equal(V.tik(1.5, vast), true);
  assert.ok(V.zondag && V.open(vast) && V.nog === 0);
  const w = new Week({ dag: 3 });
  klok.tijd = DAGDUUR - 5;
  w.tik(0.1, klok);
  klok.kies('ochtend');
  w.tik(0.1, klok);
  klok.kies('auto');
  assert.equal(w.tik(0.1, klok), false);
  assert.equal(w.nog, 4);
  // 's nachts is de kerk dicht
  klok.tijd = 0;
  assert.equal(V.open(klok), false);
  klok.tijd = 400;
  assert.equal(V.open(klok), true);
  for (const kapot of [{ dag: -3 }, { dag: 'x', gespeeld: NaN }, 7]) assert.equal(new Week(kapot).dag, 1);
}
{
  // de hele dienst, met een dominee die steeds een seconde praat
  const D = new Dienst(),
    gebeurd = [];
  assert.equal(D.tik(1, true), null);
  D.begin();
  assert.ok(D.mag(PLAATS.l, 0) && !D.mag(PLAATS.l - 3, 0));
  assert.ok(!vastIn(PLAATS.l, 0), 'je kunt niet naast de vrije plek staan');
  for (let i = 0; i < 100; i++) assert.equal(D.tik(0.1, true), null, 'de dienst wacht niet tot je zit');
  D.zitten();
  let praat = 0;
  const loop = (n) => {
    for (let i = 0; i < n; i++) {
      const w = D.tik(0.05, praat <= 0);
      praat -= 0.05;
      if (!w) continue;
      gebeurd.push(w);
      if (['welkom', 'gebod', 'slot'].includes(w)) praat = 1;
    }
  };
  loop(20 * 24);
  assert.deepEqual(gebeurd, ['welkom', ...Array(10).fill('gebod'), 'collecte', 'vraag']);
  assert.equal(D.zak.rij, JOUWRIJ);
  assert.equal(D.zak.kant, 1);
  // opstaan tijdens de vraag: de collecte begint opnieuw, en antwoorden kan dan niet
  D.opstaan();
  assert.equal(D.antwoord(), false);
  D.zitten();
  loop(20 * 12);
  assert.equal(gebeurd.at(-1), 'vraag');
  assert.ok(D.antwoord() && !D.antwoord(), 'twee keer antwoorden mag niet');
  loop(20 * 30);
  assert.deepEqual(gebeurd.slice(-2), ['slot', 'na']);
  assert.ok(!D.bezig && !D.zak);
  // de zak loopt door alle rijen, zonder sprongen
  const rijen = new Set();
  let vorig = collectant(0);
  for (let s = 0; s < RIJEN * 2.4; s += 0.02) {
    const c = collectant(s);
    rijen.add(c.rij);
    assert.ok(Math.abs(c.l - vorig.l) < 0.05, 'de collectant springt');
    vorig = c;
  }
  assert.equal(rijen.size, RIJEN);
  assert.equal(collectant(BIJJOU).kant, 1);
}
{
  // geld: tien procent van alles, uit wat je hebt, en nooit twee keer
  const maak = (staat, sandbox = false) => {
    let b = staat;
    const bewaar = { lees: () => b, zet: (_, v) => (b = structuredClone(v)) };
    return new Progressie({ bewaar, sandbox });
  };
  let P = maak({ geld: 1000, voertuigen: ['auto'], vastgoed: ['studio'] });
  assert.equal(P.vermogen, 1000 + 144 + 160);
  assert.equal(P.collectegeld, 130);
  assert.equal(P.collecte(7, P.collectegeld), 130);
  assert.equal(P.geld, 870);
  assert.equal(P.collecte(7, 130), null, 'twee keer op dezelfde zondag');
  P = maak(P.staat);
  assert.ok(P.gaf(7), 'na opnieuw openen mag je nog een keer');
  assert.equal(P.collecte(7, 130), null);
  assert.equal(P.collecte(14, P.collectegeld), 117);
  assert.deepEqual([P.staat.voertuigen, P.staat.vastgoed], [['auto'], ['studio']], 'er is bezit verkocht');
  // veel bezit en weinig geld: niet onder nul
  P = maak({ geld: 50, vastgoed: ['landhuis'] });
  assert.equal(P.collectegeld, 50);
  assert.equal(P.collecte(7, 9999), 50);
  assert.equal(P.geld, 0);
  assert.equal(P.collecte(14, 10), null);
  for (const fout of [-5, 0, 1.5, NaN, '10']) assert.equal(maak({ geld: 100 }).collecte(7, fout), null);
  P = maak({ geld: 100 }, true);
  assert.equal(P.collecte(7, 10), 0);
  assert.equal(P.geld, 100);
}
console.log('rekenen goed');

// ---- als bezoeker ----
const mob = !!process.env.MOB,
  smal = !!process.env.SMAL,
  metBeeld = process.env.BEELD !== '0',
  s = await server(),
  b = await browser(),
  fouten = [];
async function open(staat) {
  const c = await b.newContext(
      mob
        ? { viewport: smal ? { width: 390, height: 844 } : { width: 844, height: 390 }, isMobile: true, hasTouch: true }
        : { viewport: { width: 960, height: 540 } },
    ),
    p = await c.newPage();
  p.on('pageerror', (e) => fouten.push(e.message));
  p.on('console', (m) => /THREE.*(Shader|Program)|ERROR:/.test(m.text()) && fouten.push(m.text().slice(0, 600)));
  luister(p);
  await p.addInitScript((staat) => {
    window.requestAnimationFrame = (f) => ((window.__f = f), 1);
    window.__stap = (n, blind) => {
      const { M } = window.__md,
        teken = M.teken;
      if (blind) M.teken = () => {};
      window.__t ??= performance.now() + 1e4;
      for (let i = 0; i < n; i++) window.__f?.((window.__t += 1000 / 60));
      M.teken = teken;
    };
    localStorage.setItem('md_kw', '"laag"');
    if (!localStorage.getItem('md_week'))
      for (const k in staat) localStorage.setItem('md_' + k, JSON.stringify(staat[k]));
  }, staat);
  const [x, z] = naarDorp(-4, 0);
  await p.goto(`${s.url}#${x.toFixed(0)},${(-z).toFixed(0)},80`);
  await start(p);
  return p;
}
async function start(p) {
  await p.waitForFunction(() => window.__md, null, { timeout: 60000, polling: 100 });
  await (mob ? p.tap('#loop') : p.click('#loop'));
  await p.waitForTimeout(260);
  await stap(p, 3);
}
const stap = (p, n, blind = true) => p.evaluate(([n, q]) => __stap(n, q), [n, blind]),
  foto = async (p, n) => {
    if (!metBeeld) return;
    await stap(p, 6, false);
    await p.evaluate(() => __md.M.R.getContext().finish());
    await p.screenshot({
      path: path.join(WERK, `kerkdienst_${mob ? (smal ? 'smal_' : 'mob_') : ''}${n}.jpg`),
      quality: 88,
      type: 'jpeg',
      timeout: 120000,
    });
  },
  zet = (p, l, r) => p.evaluate(([x, z, k]) => (__md.S.zet(x, z, k), (__md.S.t.v = 0)), [...naarDorp(l, r), KIJK]),
  binnen = async (p) => {
    await zet(p, -2, 0);
    await p.evaluate(() => (__md.S.t.v = 1));
    await stap(p, 90);
    await p.evaluate(() => (__md.S.t.v = 0));
    await p.waitForFunction(() => (__stap(1, true), __md.KD.D.fase !== 'leeg'), null, { timeout: 60000, polling: 100 });
  },
  lees = (p) =>
    p.evaluate(() => {
      const ziet = (q) => {
        const e = document.querySelector(q);
        return e.checkVisibility() ? e.textContent.replace(/\s+/g, ' ').trim() : null;
      };
      return {
        fase: __md.KD.D.fase,
        nr: __md.KD.D.nr,
        zit: __md.KD.zit,
        geld: __md.PR.geld,
        knop: ziet('#k_dienst'),
        vraag: ziet('#collecte'),
        gids: ziet('#verteller'),
        meld: document.querySelector('#melding').textContent,
        dag: document.querySelector('#dagnaam').textContent,
        kaart: ziet('#missie'),
        pijpen: __md.G.pijpen?.size || 0,
        volgt: __md.MI.volgt,
      };
    }),
  tot = async (p, fase, max = 60) => {
    for (let i = 0; i < max; i++) {
      if ((await lees(p)).fase === fase) return;
      await stap(p, 60);
    }
    assert.fail('komt niet bij ' + fase + ': ' + JSON.stringify(await lees(p)));
  },
  druk = (p, knop, toets) => (mob ? p.tap(knop) : p.keyboard.press(toets));

const rijk = { geld: 1000, voertuigen: ['auto'], vastgoed: [], missies: {}, stand: { lopen: 100 } };
let p = await open({
  tijdstip: 'ochtend',
  week: { dag: 6, gespeeld: DAGDUUR - 1 },
  progressie: rijk,
  missie: null,
  gidsstem: false,
});
let q = await lees(p);
assert.equal(q.dag, 'zaterdag');
assert.equal(q.volgt, null);
await stap(p, 2, false);
// op de computer komt eerst de uitleg over de muis
if (!mob)
  await p.waitForFunction(() => /muis/.test(document.querySelector('#melding').textContent), null, { polling: 100 });
await stap(p, 320);
q = await lees(p);
assert.equal(q.dag, 'zondag');
assert.match(q.meld, /zondag, ga naar de kerk/);
assert.equal(q.volgt, 'kerk', 'je krijgt geen route');
assert.match(q.kaart, /Ga naar de kerk/);
await foto(p, 'buiten');
await binnen(p);
q = await lees(p);
assert.equal(q.fase, 'wacht');
assert.match(q.meld, /plek vrij/);
assert.equal(q.knop, null);
const teveel = await p.evaluate(() => __md.KD.volk.driehoeken + __md.M.zaal.driehoeken);
console.log('driehoeken', teveel);
assert.ok(teveel < (mob ? 300000 : 450000), 'te veel driehoeken: ' + teveel);
await zet(p, 5.2, 0);
if (metBeeld) await p.waitForTimeout(700); // het waas bij de deur
await foto(p, 'vol');
await zet(p, 15.2, 0);
await p.evaluate((k) => (__md.S.kijk = k), KIJK + Math.PI);
await foto(p, 'gemeente');
// lopen naar de vrije plek
await zet(p, PLAATS.l - 0.6, 0);
await stap(p, 3);
q = await lees(p);
assert.match(q.knop || '', /Ga zitten/);
await foto(p, 'plek');
await druk(p, '#k_dienst', 'e');
await stap(p, 5);
q = await lees(p);
assert.ok(q.zit && /welkom in de Dorpskerk/.test(q.gids || ''), JSON.stringify(q));
await foto(p, 'dominee');
await tot(p, 'gebod');
const gehoord = new Set();
for (let i = 0; i < 80 && (q = await lees(p)).fase === 'gebod'; i++) {
  if (q.gids) gehoord.add(q.gids.match(/Het \w+ gebod/)?.[0]);
  if (q.nr === 4 && !gehoord.foto) ((gehoord.foto = true), await foto(p, 'gebod'));
  await stap(p, 60);
}
gehoord.delete(undefined);
assert.equal(gehoord.size, 10, 'niet alle geboden: ' + [...gehoord]);
await stap(p, 100);
assert.ok((await lees(p)).pijpen > 0, 'het orgel zwijgt tijdens de collecte');
await foto(p, 'rond');
await tot(p, 'vraag');
q = await lees(p);
assert.match(q.vraag || '', /€1\.000.*€886.*Geef €114/, 'het bedrag staat niet vooraf in beeld');
assert.equal(q.geld, 1000);
assert.equal(q.knop, null, 'opstaan en geven zitten onder dezelfde toets');
// te vlug drukken geeft nog niets
await p.evaluate(() => (__md.KD.sinds = 0));
await druk(p, '#collecte .geef', 'e');
assert.equal((await lees(p)).geld, 1000);
await stap(p, 60);
await foto(p, 'collecte');
if (metBeeld || mob) {
  const vak = await p.locator('#collecte').boundingBox(),
    vp = p.viewportSize();
  assert.ok(
    vak.x >= 0 && vak.y >= 0 && vak.x + vak.width <= vp.width && vak.y + vak.height <= vp.height,
    'buiten beeld',
  );
}
await druk(p, '#collecte .geef', 'e');
await stap(p, 2);
q = await lees(p);
assert.equal(q.geld, 886);
assert.equal(q.vraag, null);
assert.match(q.meld, /€114/);
await tot(p, 'na');
q = await lees(p);
assert.equal(q.pijpen, 0, 'het orgel blijft hangen');
await druk(p, '#k_dienst', 'e');
await stap(p, 5);
assert.equal((await lees(p)).zit, false);
// opnieuw laden op dezelfde zondag: je geeft geen tweede keer
await p.reload();
await start(p);
q = await lees(p);
assert.equal(q.dag, 'zondag');
assert.equal(q.geld, 886);
await binnen(p);
await zet(p, PLAATS.l, 0);
await stap(p, 3);
await druk(p, '#k_dienst', 'e');
await stap(p, 3);
await p.evaluate(() => __md.KD.D.ga('collecte'));
await tot(p, 'rond');
q = await lees(p);
assert.match(q.meld, /al gegeven/);
assert.equal(q.geld, 886);
// midden in de dienst de deur uit
await p.evaluate(() => __md.KD.doe());
await zet(p, 1.2, 0);
await p.evaluate((k) => ((__md.S.kijk = k), (__md.S.t.v = 1)), KIJK + Math.PI);
await stap(p, 90);
q = await lees(p);
assert.deepEqual([q.fase, q.knop, q.gids, q.pijpen], ['leeg', null, null, 0]);
await p.context().close();
// op een gewone dag is de kerk leeg
p = await open({ tijdstip: 'ochtend', week: { dag: 3, gespeeld: 0 }, progressie: rijk, missie: 'kerk' });
q = await lees(p);
assert.match(q.kaart, /woensdag. Nog 4 dagen/);
await zet(p, -2, 0);
await p.evaluate(() => (__md.S.t.v = 1));
await stap(p, 320);
assert.equal((await lees(p)).fase, 'leeg');
await b.close();
s.stop();
assert.deepEqual(fouten, []);
console.log('kerkdienst goed');
