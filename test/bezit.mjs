// Kun je alleen racen, vliegen en boeren met een voertuig dat van jou is? Begint met niets en probeert elke weg naar een voertuig: dan
// hoort de shop open te gaan. Rekent na dat je te voet genoeg verdient, en kijkt of je houdt wat je hebt gekocht.
//   node test/bezit.mjs          MOB=1 node test/bezit.mjs
import assert from 'node:assert/strict';
import { MISSIES, VOERTUIGEN } from '../src/progressie.js';
import { LOON } from '../src/slagerij.js';
import { browser, luister, server } from './gereedschap.mjs';

const MOB = !!process.env.MOB,
  s = await server(),
  b = await browser({ leeg: true }),
  p = await b.newPage(
    MOB
      ? { viewport: { width: 393, height: 851 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 900, height: 560 } },
  );
luister(p);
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
      window.__md?.M.R.getContext().finish();
    }
  };
  window.__toets = true;
  localStorage.setItem('md_kw', JSON.stringify('laag'));
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.RL && __md.ZK, null, {
  timeout: 90000,
  polling: 200,
});

/** de shop hoort open te staan, en je hebt nog steeds niets */
const dicht = async (naam) => {
  const w = await p.evaluate(() => {
    const { R, S, RC, RG, RL } = __md,
      w = {
        shop: document.querySelector('#shop').open,
        v: R.v?.soort,
        fiets: !!S.fiets,
        bezig: !!(RL.aan || RC.aan || RG.aan),
      };
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    return w;
  });
  assert.deepEqual(w, { shop: true, v: undefined, fiets: false, bezig: false }, naam);
};

// ---- op het startscherm ----
for (const knop of ['#b_rond', '#b_ringen', '#b_auto', '#b_trekker', '#b_heli']) {
  if (!(await p.evaluate((k) => !!document.querySelector(k), knop))) continue;
  await p.evaluate((k) => document.querySelector(k).click(), knop);
  await p.waitForTimeout(100);
  await dicht('startscherm ' + knop);
  assert.ok(await p.isVisible('#begin'), knop + ' begint toch');
}
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);

/** ergens in het dorp te voet, en iets doen; daarna een paar beelden */
const PLEK = [-430, 40];
const doe = (f, arg) =>
  p.evaluate(
    async ([bron, arg]) => {
      await (0, eval)('(' + bron + ')')(arg);
      const { R } = __md;
      for (let i = 0; i < 400 && R.wacht; i++) await new Promise((r) => setTimeout(r, 50));
      __frame(3);
    },
    [f.toString(), arg],
  );
const stand = () =>
  p.evaluate(() => {
    const { R, S, RL, RC, RG } = __md;
    return {
      v: R.v ? R.v.variant || R.v.soort : null,
      x: S.x,
      z: S.z,
      y: S.h ?? 0,
      fiets: !!S.fiets,
      bezig: !!(RL.aan || RC.aan || RG.aan),
      zichtbaar: Object.values(R.vloot)
        .filter((v) => v.g.visible)
        .map((v) => v.soort),
      vast: !!S.raak?.(S.x, S.z),
    };
  });
const naarPlek = () => doe((q) => __md.S.zet(...q, 1), PLEK);
await naarPlek();
await p.evaluate(() => {
  window.__uit = {
    ring: () => __md.RG.klaar(),
    race: () => __md.RC.klaar(),
    dicht: () => document.querySelectorAll('dialog[open]').forEach((d) => d.close()),
  };
});
const RACES = await p.evaluate(() => __md.RACES.map((r) => r.soort || 'auto')),
  SOORTEN = [...new Set(RACES)];

// ---- met niets ----
for (const soort of [...Object.keys(VOERTUIGEN).filter((k) => k !== 'fiets'), 'hakselaar']) {
  await doe((s) => __md.rijd(s), soort);
  await dicht('instappen: ' + soort);
}
for (const soort of SOORTEN) {
  await doe((n) => __md.raceNaar(n), RACES.indexOf(soort));
  await dicht('race met ' + soort);
}
await doe(() => __md.ringNaar(0));
await dicht('ringenspel');
await doe(() => __md.rondleiding('vlucht'));
await dicht('rondvlucht');
for (const knop of ['#k_fiets', '#k_ringen', '#k_trekker', '#k_heli', '#r_vlieg']) {
  await doe((k) => document.querySelector(k).click(), knop);
  await dicht('knop ' + knop);
}
for (const [code, shiftKey] of [['KeyF'], ['KeyR'], ['KeyR', true], ['KeyX'], ['KeyH'], ['KeyK']]) {
  await doe(
    ([code, shiftKey]) => dispatchEvent(new KeyboardEvent('keydown', { code, shiftKey, bubbles: true })),
    [code, !!shiftKey],
  );
  await dicht('toets ' + code);
}
// het venster van de race: je ziet de parcoursen, maar ze zijn dicht, en de knop brengt je naar de shop
await doe(() => document.querySelector('#k_race').click());
for (const kind of [false, true]) {
  await p.evaluate((aan) => {
    const k = document.querySelector('#ck_kind input');
    k.checked = aan;
    k.onchange();
  }, kind);
  for (let i = 0; i < SOORTEN.length; i++) {
    await p.evaluate((i) => document.querySelectorAll('#ck_soort button')[i].click(), i);
    assert.equal(await p.locator('#ck_lijst button:enabled').count(), 0, 'een race zonder voertuig');
  }
}
await p.evaluate(() => {
  document.querySelector('#ck_kind input').checked = false;
  document.querySelector('#ck_kind input').onchange();
  document.querySelector('#ck_koop').click();
});
await dicht('racevenster');
// elke missie die een voertuig nodig heeft
const MISSIE = { fiets: 1, trekker: 11, auto: 1, heli: 1, f35: 2, chinook: 1 };
const nodig = await p.evaluate(() => {
  __md.MI.menu();
  const L = [...document.querySelectorAll('[data-missie]')].filter(
    // de vracht vraagt een wagen die je zelf bouwt, geen gekochte: zie wagenbouw.mjs
    (li) => li.querySelector('.nodig') && li.dataset.missie !== 'vracht',
  );
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  return L.map((li) => li.dataset.missie);
});
assert.equal(
  nodig.length,
  Object.values(MISSIE).reduce((a, b) => a + b),
  nodig.join(),
);
for (const id of nodig) {
  await doe((id) => {
    __md.MI.menu();
    document.querySelector(`[data-missie=${id}] button`).click();
  }, id);
  await dicht('missie ' + id);
  if (id === 'bosbrand') continue;
  await doe((id) => __md.MI.begin(id), id);
  if (id === 'loonwerk') await doe(() => document.querySelector('[data-klus] button').click());
  await dicht('begin ' + id);
}
assert.equal(await p.evaluate(() => __md.PR.geld), 0);
console.log('  goed: zonder voertuig gaat overal de shop open');

// ---- te voet verdien je genoeg ----
{
  const ronde = LOON[0] * MISSIES.charcuterie.doel + MISSIES.charcuterie.loon;
  assert.ok(MISSIES.lopen.loon >= VOERTUIGEN.fiets.prijs, 'met lopen kun je geen fiets kopen');
  assert.ok(ronde >= VOERTUIGEN.trekker.prijs, `drie dozen leveren €${ronde} op, te weinig voor een trekker`);
  console.log(`  goed: te voet €${MISSIES.lopen.loon} voor het lopen en €${ronde} voor drie dozen`);
}

// ---- de werkwagens ----
await doe(() => __md.BL.begin());
let w = await stand();
assert.equal(w.v, 'brandwagen');
await p.evaluate(() => __md.BL.weg());
await doe(() => {});
w = await stand();
assert.ok(!w.v && !w.zichtbaar.includes('auto'), 'de brandweerwagen blijft bij je: ' + JSON.stringify(w));
await naarPlek();
console.log('  goed: brandweerwagen');

// een wagen die je alleen waste: een proefrit, en dan gaat hij naar de klant
await doe(async () => {
  const { R, S } = __md;
  await R.neem('auto', 'bakwagen');
  R.v.neerzetten(...R.wegplek(S.x, S.z, 0, R.v));
});
w = await stand();
assert.ok(!w.v && !w.zichtbaar.includes('auto'), 'de proefrit houdt niet op: ' + JSON.stringify(w));
console.log('  goed: proefrit');
await naarPlek();

// ---- wat je koopt houd je ----
await p.evaluate(() => {
  __md.PR.verdien(20000);
  for (const v of ['fiets', 'motorfiets', 'auto', 'vrachtwagen', 'trekker', 'heli', 'f35', 'chinook'])
    if (!__md.PR.koop(v)) throw Error('niet te koop: ' + v);
});
for (const soort of SOORTEN) {
  await doe((n) => __md.raceNaar(n), RACES.indexOf(soort));
  w = await stand();
  assert.ok(w.bezig && (soort === 'fiets' ? w.fiets : w.v === soort), `race ${soort}: ${JSON.stringify(w)}`);
  await doe(() => __uit.race());
  await doe(() => __uit.dicht());
  w = await stand();
  assert.ok(!w.bezig && (soort === 'fiets' ? w.fiets : w.v === soort), `na race ${soort}: ${JSON.stringify(w)}`);
}
await doe(() => __md.ringNaar(0));
await doe(() => __uit.ring());
await doe(() => __uit.dicht());
assert.equal((await stand()).v, 'f35');
await doe(() => __md.rondleiding('vlucht'));
assert.equal((await stand()).v, 'heli');
await doe(() => __md.RL.stop());
w = await stand();
assert.ok(w.v === 'heli' && !w.bezig, 'na de rondvlucht: ' + JSON.stringify(w));
await doe(() => __md.rijd('heli'));
await doe(() => __md.rijd('heli'));
await naarPlek();
await doe(() => __md.rijd('vrachtwagen'));
assert.equal((await stand()).v, 'vrachtwagen');
console.log('  goed: eigen voertuigen');
await b.close();
s.stop();
console.log('alleen met je eigen voertuig: goed');
