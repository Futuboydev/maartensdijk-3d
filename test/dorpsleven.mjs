// Het dorpsleven: eerst het rekenwerk van spelgeld, deuren, wegvoertuigen en vrachtritten zonder browser, dan alles vanaf
// het beginscherm als bezoeker.
import assert from 'node:assert/strict';
import { browser, server } from './gereedschap.mjs';
import { buitenom, dorp } from './dorp.mjs';
import { Progressie } from '../src/progressie.js';
import { FABRIEK, ingangen } from '../src/ingangen.js';
import { maakToestel } from '../src/rit.js';
import { Dorp } from '../src/dorp.js';
import { laadWegmodel } from '../src/wegmodellen.js';

const kas = new Progressie({ sandbox: true });
assert.ok(kas.koopVastgoed('studio'));
assert.equal(kas.huur, 0);
assert.ok(kas.verkoopVastgoed('studio'));
assert.equal(kas.geld, 0);
assert.ok(!kas.verkoopVastgoed('studio'));
const M = await buitenom(dorp());
for (const p of [...ingangen(), FABRIEK]) assert.ok(!M.vast(p.x, -p.y), p.naam);
const v = await maakToestel(M, 'auto', 0);
for (const soort of ['motorfiets', 'vrachtwagen', 'auto']) {
  await laadWegmodel(M, soort);
  v.wisselAuto(soort);
  v.neerzetten(-1124.5, -418, -4.93);
  v.motor = true;
  v.in.gas = 1;
  for (let i = 0; i < 100; i++) v.tik(1 / 60);
  assert.ok(v.v > 4, soort);
}
// Een echte rit telt alleen doorlopende stukken en keert één keer loon uit.
const wagen = { x: 0, z: 0, v: 0, kijk: 0, variant: 'vrachtwagen' };
const rit = () => ({
  wagen,
  doel: { x: 100, y: 0, naam: 'Tolakkerweg' },
  loon: 55,
  x: 0,
  z: 0,
  nodig: 60,
  afgelegd: 0,
});
const dorpeling = Object.assign(Object.create(Dorp.prototype), {
  R: { v: wagen },
  PR: new Progressie(),
  SM: { aan: false },
  M: {},
  deuren: [],
  hoofd: {},
  vracht: {},
  d: { close() {} },
  melding() {},
  ververs() {},
  rit: rit(),
});
wagen.x = 100;
dorpeling.tik(1 / 60, false);
assert.equal(dorpeling.rit, null);
assert.equal(dorpeling.PR.geld, 0);
dorpeling.rit = rit();
for (let x = 0; x <= 100; x++) {
  wagen.x = x;
  dorpeling.tik(1 / 20, false);
}
dorpeling.loket();
assert.equal(dorpeling.rit, null);
assert.equal(dorpeling.PR.geld, 55);
assert.equal(dorpeling.PR.stand.charcuterie, 0);
for (let i = 1; i <= 6; i++) {
  dorpeling.productie(60, 'Paté');
  assert.equal(dorpeling.PR.geld, 55 + i * 60 + Math.floor(i / 3) * 300);
}
dorpeling.PR = kas;
dorpeling.productie(60, 'Paté');
assert.equal(kas.stand.charcuterie, 0);
assert.equal(kas.geld, 0);
console.log('Spelgeld, ingangen, wegvoertuigen en vrachtrit goed');

const s = await server(),
  b = await browser({ leeg: true });
try {
  const p = await b.newPage({ viewport: { width: 980, height: 740 } }),
    fouten = [];
  p.on('pageerror', (e) => {
    fouten.push(e.message);
    console.error(e.message);
  });
  await p.addInitScript(() => {
    localStorage.setItem('md_sandbox_kw', '"laag"');
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem('md_geluid', 'false');
    let rij = [],
      tijd = 0;
    window.requestAnimationFrame = (f) => rij.push(f);
    window.stap = (n = 1) => {
      const { M } = __md,
        teken = M.teken;
      // Het ruimtelijke geluid gebruikt ook zonder beeld de positie en kijkrichting van de camera.
      M.teken = (x, y, z, kijk) => {
        M.cam.position.set(x, y, z);
        M.kijk = kijk;
      };
      for (let i = 0; i < n; i++) {
        tijd = Math.max(performance.now(), tijd + 1000 / 60);
        const vorige = rij;
        rij = [];
        for (const f of vorige) f(tijd);
      }
      M.teken = teken;
    };
  });
  const wacht = (f) => p.waitForFunction(f, null, { polling: 100, timeout: 120000 });
  const klik = async (sel) => {
    await p.click(sel, { timeout: 60000 });
  };
  const stap = () => p.evaluate(() => stap(3));
  const geld = () => p.evaluate(() => __md.PR.geld);
  await p.goto(s.url);
  await wacht(() => window.__md);
  await p.press('#loop', 'Enter');
  await p.setViewportSize({ width: 980, height: 720 });
  await p.waitForTimeout(500);
  await stap();
  await klik('#k_werk');
  await klik('#naar_fabriek');
  await p.waitForFunction(([x, y]) => Math.hypot(__md.S.x - x, __md.S.z + y) < 1, [FABRIEK.x, FABRIEK.y], {
    polling: 100,
    timeout: 120000,
  });
  await wacht(() => __md.SL && __md.M.buitenKlaar);
  await stap();
  // je staat nergens in een muur als je naar een deur of naar je werk springt
  assert.deepEqual(
    await p.evaluate(() => __md.dorp.deuren.filter((q) => __md.M.vast(q.x, -q.y)).map((q) => q.naam)),
    [],
  );
  assert.equal(await p.evaluate(() => __md.M.vast(__md.S.x, __md.S.z)), false);
  // de slagerij in met de knop bij het laadperron, en weer naar buiten; het werk zelf staat in slagerij.mjs
  await klik('#vracht');
  await klik('#naar_binnen');
  await stap();
  assert.ok(await p.evaluate(() => __md.SL.binnen && !!__md.M.zaal));
  await p.evaluate(() => (__md.SL.naarBuiten(), stap(3)));
  assert.equal(await p.evaluate(() => __md.SL.binnen || __md.M.vast(__md.S.x, __md.S.z)), false);
  assert.equal(await geld(), 0);
  await p.evaluate(() => __md.PR.verdien(200));
  await klik('#k_munda');
  await klik('[data-vastgoed=studio]');
  await klik('[data-doe=koop]');
  await p.getByRole('button', { name: 'Kopen', exact: true }).click();
  assert.equal(await geld(), 0);
  await klik('#mundahuur');
  assert.equal(await geld(), 15);
  assert.ok(await p.locator('#mundahuur').isDisabled());
  assert.equal(await p.evaluate(() => __md.PR.huurinkomsten()), 0);
  assert.equal(await geld(), 15);
  await klik('[data-doe=verkoop]');
  await p.getByRole('button', { name: 'Verkopen', exact: true }).click();
  await p.locator('#munda header').getByRole('button', { name: 'Sluiten', exact: true }).click();
  assert.equal(await geld(), 175);
  console.log('Slagerij in en uit, kopen, verhuren en verkopen goed');
  await klik('#vracht');
  // vrachten rijd je alleen met een dichte wagen die je zelf bouwde: een gekochte of een kipper is niet genoeg
  assert.equal(await p.locator('#neem_wagen').count(), 0);
  assert.equal(await p.locator('#naar_bouw').count(), 1);
  await p.evaluate(() => {
    __md.PR.verdien(250);
    __md.PR.koop('vrachtwagen');
    __md.PR.kreegWagen('kipper', 'geel');
    __md.dorp.d.close();
  });
  await klik('#vracht');
  assert.equal(await p.locator('#naar_bouw').count(), 1);
  await p.evaluate(() => {
    __md.PR.kreegWagen('kast', 'rood');
    __md.PR.kreegWagen('laadbak', 'groen');
    __md.dorp.d.close();
  });
  await klik('#vracht');
  await klik('#neem_wagen');
  await wacht(() => __md.R.v?.variant === 'bakwagen');
  await stap();
  // de wagen met de dichte bak, in je eigen kleur
  assert.equal(await p.evaluate(() => __md.R.v.maak), 'kastrood');
  await klik('#vracht');
  await klik('[data-rit=Tolakkerweg]');
  assert.ok(await p.evaluate(() => !!__md.dorp.rit));
  await p.evaluate(() => {
    __md.dorp.onderbreek();
    stap(2);
  });
  assert.equal(await p.evaluate(() => !!__md.dorp.rit), false);
  assert.equal(await geld(), 175);
  await p.evaluate(() => {
    __md.R.klaar();
    stap(3);
  });
  await klik('#k_shop');
  await klik('[data-voertuig=motorfiets]');
  await klik('#shopja');
  await klik('#shop .dicht');
  await klik('#k_motorfiets');
  await wacht(() => __md.R.v?.variant === 'motorfiets');
  await stap();
  await p.evaluate(() => {
    document.querySelector('#rijhulp details').open = false;
  });
  await klik('#rijhulp summary');
  assert.ok(await p.locator('#rijhulp p').first().isVisible());
  assert.equal(await geld(), 65);
  console.log('Voertuigen en bediening goed');
  await p.evaluate(() => {
    __md.R.klaar();
    stap(3);
  });
  await klik('#k_gebouwen');
  assert.equal(await p.locator('#dorpsmenu .keuzes button').count(), ingangen().length);
  await klik('#dorpsmenu .keuzes button:first-child');
  await wacht(() => __md.KH && Math.abs(__md.S.x + 1265) < 1);
  await stap();
  await p.keyboard.press('e');
  await wacht(() => __md.KH.beeld);
  await p.evaluate(() => stap(200));
  await p.keyboard.press('e');
  assert.ok(await p.evaluate(() => __md.KH.zit));
  await p.evaluate(() => {
    const beeld = __md.KH.beeld;
    beeld.visite([1, 2, 3, 4, 5].map((id) => ({ id, saldo: { stoel: 1 + (id % 3) } })));
    stap(90);
    if (beeld.bezoek.size !== 5) throw new Error('Zitplaatsen ontbreken');
    beeld.visite([]);
    if ([...beeld.bezoek.values()].some((p) => p.g.visible)) throw new Error('Bezoek blijft zichtbaar');
  });
  assert.deepEqual(fouten, []);
  console.log('Ingangen en tafel goed');
  const normaal = await p.evaluate(() => localStorage.getItem('md_progressie'));
  await p.goto(s.url + '?modus=sandbox');
  await wacht(() => window.__md);
  await klik('#b_meer');
  await p.press('#b_motorfiets', 'Enter');
  await wacht(() => __md.R.v?.variant === 'motorfiets');
  await stap();
  assert.ok(await p.evaluate(() => __md.PR.mag('f35') && __md.PR.mag('motorfiets') && __md.PR.sandbox));
  await p.keyboard.press('m');
  assert.ok(await p.isVisible('#kaart'));
  await p.keyboard.press('m');
  await klik('#k_auto');
  await wacht(() => __md.R.v?.variant === 'auto');
  assert.equal(await p.getAttribute('#k_motorfiets', 'aria-pressed'), 'false');
  assert.equal(await p.getAttribute('#k_auto', 'aria-pressed'), 'true');
  await p.keyboard.press('Shift+r');
  await wacht(() => __md.R.v?.variant === 'motorfiets');
  await p.keyboard.down('w');
  const afstand = await p.evaluate(() => {
    const { x, z } = __md.R.v;
    stap(90);
    return Math.hypot(__md.R.v.x - x, __md.R.v.z - z);
  });
  await p.keyboard.up('w');
  assert.ok(afstand > 1, 'De motorfiets rijdt niet weg');
  await klik('#k_motorfiets');
  await p.evaluate(() => stap(240));
  assert.ok(await p.evaluate(() => !__md.R.v));
  await klik('#k_munda');
  await klik('[data-vastgoed=landhuis]');
  await klik('[data-doe=koop]');
  await p.getByRole('button', { name: 'Kopen', exact: true }).click();
  assert.equal(await geld(), 0);
  assert.equal(await p.evaluate(() => localStorage.getItem('md_progressie')), normaal);
  assert.deepEqual(fouten, []);
  console.log('Sandbox goed');
} finally {
  await b.close();
  s.stop();
}
