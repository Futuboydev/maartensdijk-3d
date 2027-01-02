// Kamers, eigendom en tikkertje. REKEN=1 voor de spelregels zonder browser.
import assert from 'node:assert/strict';
import { Tikkertje, keurTik, meespeel } from '../src/tikkertje.js';
import { nieuweCode, kamermodus, roepnaam } from '../src/samen.js';
import { maakOpslag } from '../src/opslag.js';
import { Progressie } from '../src/progressie.js';
for (const m of ['nul', 'eigen', 'sandbox']) for (let i = 0; i < 200; i++) assert.equal(kamermodus(nieuweCode(m)), m);
assert.equal(roepnaam('  Noë   23 <>'), 'Noë 23');
assert.equal(roepnaam({}), '');
assert.equal(roepnaam('x'.repeat(60)).length, 16);
const gegevens = new Map(),
  kast = { getItem: (k) => gegevens.get(k) ?? null, setItem: (k, v) => gegevens.set(k, v) };
const thuis = maakOpslag(false, kast),
  oud = { geld: 670, voertuigen: ['auto'], vastgoed: ['studio'] };
thuis.zet('progressie', oud);
const nul = maakOpslag(false, kast, true),
  pr = new Progressie({ bewaar: nul });
assert.equal(pr.geld, 0);
assert.deepEqual(pr.staat.voertuigen, []);
assert.deepEqual(pr.staat.vastgoed, []);
pr.verdien(444);
assert.equal(new Progressie({ bewaar: nul }).geld, 444);
assert.deepEqual(thuis.lees('progressie'), oud);
assert.equal(new Progressie({ bewaar: maakOpslag(false, kast, true) }).geld, 0);
const p = new Map([
    [0, { x: 1, z: 0 }],
    [1, { x: 2, z: 0 }],
  ]),
  spel = new Tikkertje([0, 1]);
spel.tik(1, p);
assert.equal(spel.tikker, 0);
spel.tik(1, p);
assert.equal(spel.tikker, 1);
spel.tik(2, p);
assert.equal(spel.tikker, 1);
p.get(0).z = 6;
spel.tik(1, p);
p.get(0).z = 0;
spel.tik(1, p);
assert.equal(spel.tikker, 0);
assert.deepEqual(keurTik(spel.stand), spel.stand);
assert.equal(keurTik({ ...spel.stand, score: [[8, -4]] }), null);
for (let i = 0; i < 84; i++) spel.tik(1, p);
assert.equal(spel.klaar, true);
assert.equal(
  spel.stand.score.reduce((s, [, n]) => s + n, 0),
  900,
);
const bot = {
  id: 1,
  W: { vast: () => false },
  zet(x, z) {
    Object.assign(this, { x, z });
  },
  draai() {},
  ver(q) {
    return Math.hypot(this.x - q.x, this.z - q.z);
  },
};
const bots = new Tikkertje([1, 0]),
  loop = meespeel(bot, bots, p, { x: 7, z: 0 });
loop.next();
for (let i = 0; i < 8; i++) loop.next(0.1);
assert.ok(bot.x < 4);
p.delete(0);
bots.tik(0.1, p);
assert.equal(bots.klaar, true);
console.log('Kamerstanden, opslag, rondes, afmelden en robots goed');
if (process.env.REKEN) process.exit(0);
const { bezoeker, s, klaar, fouten } = await import('./bezoekers.mjs');
const A = await bezoeker('maker', false),
  B = await bezoeker('gast', true);
const klik = (q, id) => q.p.evaluate((id) => document.querySelector(id).click(), id);
const naam = (q, n) =>
  q.p.evaluate((n) => {
    const el = document.querySelector('#sm_naam');
    el.value = n;
    el.onchange();
  }, n);
try {
  for (const q of [A, B]) {
    q.p.on('pageerror', (e) => console.log(e.message));
    await q.p.addInitScript(() => {
      if (!sessionStorage.getItem('oud')) {
        localStorage.setItem('md_progressie', JSON.stringify({ geld: 888, voertuigen: ['auto'], vastgoed: ['loods'] }));
        sessionStorage.setItem('oud', '1');
      }
    });
    await q.p.goto(s.url);
    await q.wacht(() => !!window.__md?.SM);
    await klik(q, '#b_samen');
    await naam(q, q === A ? 'Maker' : 'Gast');
    assert.equal(await q.p.evaluate(() => __md.PR.geld), 888);
    console.log(q.naam, 'normaal geladen');
  }
  await A.p.evaluate(() => {
    document.querySelector('#sm_modus').value = 'nul';
    document.querySelector('#sm_maak').click();
  });
  await A.p.waitForURL(/modus=nul/);
  await A.wacht(() => !!window.__md?.SM.code);
  const code = await A.p.evaluate(() => __md.SM.code);
  assert.equal(kamermodus(code), 'nul');
  console.log('Tijdelijke kamer gemaakt');
  await B.p.evaluate((c) => {
    const v = document.querySelector('#sm_code');
    v.value = c;
    v.oninput();
  }, code);
  assert.match(await B.p.textContent('#sm_voorbeeld'), /Ground Zero/);
  await klik(B, '#sm_mee');
  await B.p.waitForURL(/modus=nul/);
  await B.wacht(() => !!window.__md?.SM.code);
  for (const q of [A, B]) {
    await q.wacht(() => __md.SM.spelers.length === 2);
    assert.deepEqual(await q.p.evaluate(() => [__md.PR.geld, __md.PR.staat.voertuigen, __md.PR.staat.vastgoed]), [
      0,
      [],
      [],
    ]);
    assert.equal(await q.p.evaluate(() => JSON.parse(localStorage.md_progressie).geld), 888);
  }
  console.log('Beide spelers in Ground Zero');
  await A.p.evaluate(() => {
    __md.PR.verdien(500);
    __md.PR.koopVastgoed('studio');
    __md.SM.lijn.stuurSaldo(__md.SM.lees().saldo);
  });
  await B.wacht(() => __md.PB.anderen.studio?.roepnaam === 'Maker');
  await naam(A, 'Ster');
  await B.wacht(() => __md.PB.anderen.studio?.roepnaam === 'Ster');
  assert.equal(await B.p.evaluate(() => __md.SM.gasten.G.get(0).roepnaam), 'Ster');
  assert.equal(await B.p.evaluate(() => __md.PB.anderen.studio.id), 0);
  assert.equal(await A.p.evaluate(() => __md.PR.geld), 300);
  assert.equal(await A.p.evaluate(() => JSON.parse(localStorage.md_progressie).geld), 888);
  console.log('Naam en aankoop gesynchroniseerd');
  await B.p.evaluate(() => {
    __md.S.zet(-624, -175, 0);
    __md.SM.stuur();
    document.querySelector('#tik_knop').click();
  });
  await A.wacht(() => __md.SM.saldi.get(1)?.tikt && __md.SM.lijn.laatste.get(1)?.[0] === 1);
  await A.p.evaluate(() => {
    __md.S.zet(-625, -175, 0);
    __md.tikspel.bij();
    document.querySelector('#tik_knop').click();
  });
  await B.wacht(() => __md.tikspel.stand?.tikker === 0);
  await A.p.evaluate(() => __md.tikspel.tik(2.1));
  await B.wacht(() => __md.tikspel.stand?.tikker === 1);
  assert.match(await B.p.textContent('#tik_klok'), /Jij bent de tikker/);
  await A.p.evaluate(() => {
    for (let i = 0; i < 90; i++) __md.tikspel.tik(1);
  });
  await B.wacht(() => __md.tikspel.stand?.tikker === -1);
  assert.deepEqual(await A.p.evaluate(() => __md.tikspel.stand), await B.p.evaluate(() => __md.tikspel.stand));
  assert.equal(fouten(), 0);
  console.log('Aanraking en uitslag in twee browsers goed');
} finally {
  await klaar();
}
process.exit(0);
