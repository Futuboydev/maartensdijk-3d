// De bank: rekenen, en doorklikken in Munda tot je failliet bent. MOB=1 = telefoon, BEELD=pad = plaatjes
import assert from 'node:assert/strict';
import { browser, luister, server } from './gereedschap.mjs';
import { GEDULD, LOOPTIJD, plan, RENTE, termijn } from '../src/bank.js';
import { Progressie, VASTGOED } from '../src/progressie.js';

if (!process.env.MOB) {
  const vak = {},
    bewaar = { lees: (k, a) => (vak[k] ? JSON.parse(vak[k]) : a), zet: (k, w) => (vak[k] = JSON.stringify(w)) },
    met = (staat) => ((vak.progressie = JSON.stringify(staat)), new Progressie({ bewaar })),
    weer = () => new Progressie({ bewaar });
  // de termijn lost precies af
  for (const [soort, L] of Object.entries(LOOPTIJD))
    for (const n of L)
      for (const som of soort === 'lening' ? [10, 100, 7770] : Object.values(VASTGOED).map((v) => v.prijs * 0.75)) {
        const p = plan({ soort, rest: som, per: termijn(soort, som, n) });
        assert.ok(p.n <= n && p.n > n * 0.55, `${soort} ${som} ${n}: ${p.n}`);
        assert.ok(p.som >= som && p.som < som * (1 + (RENTE[soort] * n) / 12) + n, `${soort} ${som} kost ${p.som}`);
      }
  // lenen kan maar een keer, niet te veel, en maakt niet rijker
  let k = met({ geld: 1000 });
  assert.equal(k.bank.ruimte, 400);
  for (const fout of [0, 9, 410, 50.5, NaN, '100']) assert.equal(k.bank.leen(fout), false);
  assert.ok(k.bank.leen(400));
  assert.equal(k.bank.leen(10), false);
  assert.deepEqual([k.geld, k.vermogen, k.bank.schuld], [1400, 1000, 400]);
  // een term per speldag, ook als er dagen overgeslagen zijn, en een teruggezette dag kost niets
  k = weer();
  assert.deepEqual(k.bank.dag(5), [['betaald', termijn('lening', 400, 12)]]);
  assert.deepEqual(k.bank.dag(5), []);
  assert.deepEqual(k.bank.dag(2), []);
  let uit = [];
  for (let d = 6; d < 30 && k.bank.B.lening.length; d++) uit = k.bank.dag(d);
  assert.equal(uit.at(-1)[0], 'klaar');
  assert.ok(k.geld < 1000 && k.geld > 960, 'de rente klopt niet: ' + k.geld);
  assert.equal(k.bank.schuld, 0);
  assert.equal(k.bank.B.goed, 1);
  assert.ok(k.bank.ruimte > 450, 'na netjes aflossen mag je meer lenen');
  // meteen terugbetalen telt niet als netjes
  k = met({ geld: 1000 });
  k.bank.leen(100);
  assert.ok(k.bank.losAf(k.bank.B.lening[0]));
  assert.deepEqual([k.geld, k.bank.B.goed], [1000, 0]);

  // hypotheek
  k = met({ geld: 7000 });
  assert.equal(k.koopMetHypotheek('dorpswoning', 7), false);
  assert.equal(k.koopMetHypotheek('landhuis', 120), false);
  assert.ok(k.koopMetHypotheek('dorpswoning', 240));
  assert.equal(k.koopMetHypotheek('dorpswoning', 240), false);
  assert.deepEqual([k.geld, k.bank.schuld, k.vermogen], [750, 18750, 750 + 20000 - 18750]);
  k = weer();
  assert.equal(k.bank.hypotheek('dorpswoning').rest, 18750);
  assert.ok(k.verkoopVastgoed('dorpswoning'));
  assert.deepEqual([k.geld, k.bank.schuld], [2000, 0]);

  // niet betalen: twee keer waarschuwen, dan verkoopt de bank het kleinste dat genoeg is
  k = met({ geld: 1000, voertuigen: ['fiets', 'auto', 'trekker'] });
  k.bank.leen(200);
  k.boete(1200);
  assert.deepEqual(k.bank.dag(1), [['tekort', 2]]);
  assert.equal(k.bank.ruimte, 0);
  k = weer();
  assert.deepEqual(k.bank.dag(2), [['tekort', 1]]);
  assert.deepEqual(k.bank.dag(3), [['verkocht', [{ soort: 'voertuig', id: 'trekker' }]]]);
  assert.deepEqual(k.staat.voertuigen, ['fiets', 'auto']);
  assert.equal(k.bank.schuld, 0);
  assert.ok(k.geld > 60 && k.geld < 80);
  // op tijd weer geld: dan is er niets aan de hand
  k = met({ geld: 1000 });
  k.bank.leen(200);
  k.boete(1200);
  k.bank.dag(1);
  k.bank.dag(2);
  k.verdien(100);
  assert.deepEqual(k.bank.dag(3), [['betaald', 3 * termijn('lening', 200, 12)]]);
  assert.equal(k.bank.B.lening[0].achter, 0);
  // een pand met hypotheek gaat als eerste weg, en wat overblijft is voor jou
  k = met({ geld: 7000, voertuigen: ['heli'] });
  k.koopMetHypotheek('dorpswoning', 120);
  k.boete(750);
  for (const d of [1, 2]) k.bank.dag(d);
  assert.deepEqual(k.bank.dag(3), [['verkocht', [{ soort: 'pand', id: 'dorpswoning' }]]]);
  assert.deepEqual(k.staat.voertuigen, ['heli']);
  assert.ok(k.geld > 900 && k.geld < 1250, 'over: ' + k.geld);
  // aandelen tellen ook mee, ook als de klok van het apparaat terugloopt
  k = met({ geld: 1000 });
  k.bank.leen(300);
  k.handel('melkstal', 20);
  k.boete(k.geld);
  k.staat.beurs.tot += 600;
  for (const d of [1, 2]) k.bank.dag(d);
  assert.equal(k.bank.dag(3)[0][1][0].id, 'melkstal');

  // failliet: alles weg behalve de kleren, en daarna een tijd niet lenen
  k = met({ geld: 100, voertuigen: ['fiets'], garderobe: ['jas1'], missies: { lopen: { beloning: 40 } } });
  const ruimte = k.bank.ruimte;
  k.bank.leen(ruimte);
  k.boete(5000);
  for (let d = 1; d < GEDULD; d++) assert.equal(k.bank.dag(d)[0][0], 'tekort');
  assert.deepEqual(k.bank.dag(GEDULD), [['failliet']]);
  k = weer();
  assert.deepEqual([k.geld, k.vermogen, k.bank.schuld, k.bank.ruimte], [0, 0, 0, 0]);
  assert.deepEqual([k.staat.voertuigen, k.staat.vastgoed, k.staat.garderobe], [[], [], ['jas1']]);
  assert.equal(k.voltooid('lopen'), false);
  assert.equal(k.bank.B.failliet, 1);
  assert.equal(k.bank.magHypotheek, false);
  k.bank.dag(GEDULD + 14);
  assert.ok(k.bank.ruimte >= 100);

  // rommel in de opslag
  k = met({
    geld: 5,
    bank: {
      dag: -1,
      lening: [
        null,
        { soort: 'x' },
        { soort: 'hypotheek', pand: 'loods', rest: 5, per: 1 },
        ...[1, 2].map(() => ({ soort: 'lening', rest: 50, per: 5 })),
      ],
    },
  });
  assert.equal(k.bank.B.lening.length, 1);
  assert.equal(k.bank.schuld, 50);
  // sandbox: geen bank
  const zand = new Progressie({ sandbox: true });
  assert.deepEqual([zand.bank.ruimte, zand.bank.magHypotheek, zand.bank.dag(9)], [0, false, []]);
  console.log('rekenen goed');
}

// ---- in het spel ----
const mob = !!process.env.MOB,
  s = await server(),
  b = await browser({ leeg: true }),
  p = await b.newPage(
    mob
      ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1000, height: 760 } },
  ),
  fouten = [],
  beeld = process.env.BEELD;
luister(p);
p.on('pageerror', (e) => fouten.push(e.message));
await p.addInitScript(() => {
  let r = [],
    t = 0;
  window.requestAnimationFrame = (f) => r.push(f);
  window.__frame = (n = 1) => {
    for (let i = 0; i < n; i++) {
      t += 33;
      const l = r;
      r = [];
      for (const f of l) f(performance.now() + t);
      window.__md?.M.R.getContext().finish();
    }
  };
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
  localStorage.setItem('md_progressie', localStorage.getItem('md_progressie') || JSON.stringify({ geld: 7000 }));
});
const start = async () => {
  await p.goto(s.url);
  await p.waitForFunction(() => window.__md?.PB && window.__md.R?.vloot?.auto, null, { timeout: 90000, polling: 200 });
  await p.evaluate(() => document.querySelector('#loop').click());
  await p.waitForFunction(() => (__frame(2), !document.querySelector('#spel').hidden), null, { polling: 200 });
  await p.evaluate(() => new Promise((klaar) => setTimeout(klaar, 700)));
  await p.evaluate(() => __frame(3));
  await p.evaluate(() => document.querySelector('#k_munda').click());
  assert.ok(await p.evaluate(() => document.querySelector('#munda').open));
};
const klik = (q) => p.evaluate((q) => document.querySelector(q).click(), q),
  tekst = (q) => p.evaluate((q) => document.querySelector(q).textContent, q),
  kas = () => p.evaluate(() => ({ geld: __md.PR.geld, schuld: __md.PR.bank.schuld })),
  // een nieuwe speldag, zoals de week hem telt
  dag = () => p.evaluate(() => (document.querySelector('#munda').close(), __md.KD.week.dag++, __frame(3))),
  foto = async (naam) => beeld && (await p.screenshot({ path: `${beeld}_${naam}.png` }));
await start();
await klik('#munda [data-tab=bank]');
assert.match(await tekst('#bank'), /Nu te leen/);
await p.evaluate(() => {
  const s = document.querySelector('#bank input');
  s.value = 1000;
  s.oninput();
});
assert.match(await tekst('#bank .leen'), /€1\.000.*€88 per speldag, 12 keer/);
await foto('bank');
// alles past in de breedte
assert.ok(
  await p.evaluate(() => document.querySelector('#munda').scrollWidth <= document.querySelector('#munda').clientWidth),
);
await klik('#bank [data-doe=leen]');
assert.deepEqual(await kas(), { geld: 8000, schuld: 1000 });
assert.match(await tekst('#munda .bericht'), /1\.000 geleend/);
// een huis met een hypotheek
await klik('#munda [data-tab=huis]');
await klik('#munda [data-vastgoed=dorpswoning]');
await klik('#munda [data-doe=hypotheek]');
await foto('hypotheek');
await klik('#munda [data-termijnen="240"]');
assert.deepEqual(await kas(), { geld: 1750, schuld: 19750 });
assert.match(await tekst('#mundapand'), /Hypotheek€18\.750/);
await klik('#munda .terug');
await klik('#munda [data-tab=bank]');
assert.equal(await p.evaluate(() => document.querySelectorAll('#bank .lening').length), 2);
await foto('schuld');
// de volgende speldag gaat de termijn eraf
await dag();
const na = await kas();
assert.equal(na.geld, 1750 - 88 - 114);
// en na opnieuw laden staat het er nog
await start();
assert.deepEqual(await kas(), na);
// drie dagen niets betalen: eerst het huis, en wie niets heeft is failliet
await p.evaluate(() => {
  __md.PR.boete(1e6);
  document.querySelector('#munda').close();
});
await dag();
await dag();
assert.equal(await p.evaluate(() => document.querySelector('#failliet')), null);
await dag();
assert.equal(await p.evaluate(() => __md.PR.bezitVastgoed('dorpswoning')), false);
assert.equal((await kas()).schuld, 0);
await p.evaluate(() => {
  __md.PR.boete(1e6);
  __md.PR.bank.leen(100);
  __md.PR.boete(100);
});
for (let i = 0; i < 3; i++) await dag();
assert.ok(await p.evaluate(() => document.querySelector('#failliet').open));
await foto('failliet');
const laden = p.waitForNavigation();
await klik('#failliet button');
await laden;
await start();
assert.deepEqual(await kas(), { geld: 0, schuld: 0 });
await klik('#munda [data-tab=bank]');
assert.match(await tekst('#bank'), /Je was failliet/);
assert.deepEqual(fouten, []);
await b.close();
s.sluit?.();
console.log('bank goed' + (mob ? ' (telefoon)' : ''));
process.exit(0);
