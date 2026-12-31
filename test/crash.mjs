// Total loss: wanneer is een voertuig echt stuk, en wat ben je dan kwijt? Rekent eerst, en botst dan als bezoeker.
//   node test/crash.mjs            MOB=1 als telefoon, BEELD=0 alleen rekenen
//   node test/crash.mjs beeld      met plaatjes in werk/crash_*.jpg
import path from 'path';
import assert from 'node:assert/strict';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { Conditie } from '../src/conditie.js';
import { maakOpslag } from '../src/opslag.js';
import { Progressie } from '../src/progressie.js';
import { Schade, totaal } from '../src/schade.js';
import { trekkerVrij } from '../src/trekkerkeuze.js';

const { BEELD, MOB, STAAND } = process.env;

// ---- wanneer? ----
{
  const S = new Schade({}, {}),
    heli = (meer) => ({
      soort: 'heli',
      lucht: true,
      voet: [1.5, 5],
      pos: { y: 0 },
      grond: 0,
      ...meer,
    }),
    klap = (v, k, vaart) => {
      S.tik(1, 0, 0);
      v.raakvaart = vaart;
      S.klap(v, k);
      return !!v.total;
    };
  // gewoon landen, een tikje en een stevige klap: heel hoor je te blijven
  assert.equal(klap(heli(), 0.12, 1), false);
  assert.equal(klap(heli(), 0.6, 8), false);
  // in volle vaart ergens tegenaan
  assert.equal(klap(heli(), 1, 24), true);
  // kleine klappen tellen op, en dan is het bij een volgende sneller zover
  const v = heli();
  let n = 0;
  while (!klap(v, 0.7, 10)) n++;
  assert.ok(n >= 3 && n < 8, n + ' stevige klappen');
  assert.equal(v.schade, 1);
  // na total loss telt er niets meer
  const deuken = v.deuken.length;
  klap(v, 1, 30);
  assert.equal(v.deuken.length, deuken);
  assert.equal(totaal({ soort: 'auto', variant: 'auto' }, 14), false); // vijftig in het dorp
  assert.equal(totaal({ soort: 'auto', variant: 'auto' }, 34), true);
  assert.equal(totaal({ soort: 'auto', variant: 'taxi' }, 34), true);
  assert.equal(totaal({ soort: 'auto', variant: 'motorfiets' }, 26), true);
  assert.equal(totaal({ soort: 'trekker' }, 12), false);
  assert.equal(totaal({ soort: 'trekker', schade: 1 }), true);
}
// ---- wat ben je kwijt? ----
{
  const data = new Map(),
    opslag = {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => data.set(k, v),
    },
    bewaar = maakOpslag(false, opslag);
  bewaar.zet('progressie', {
    geld: 400,
    voertuigen: ['auto', 'trekker'],
    missies: { balen: { beloning: 0 } },
  });
  let P = new Progressie({ bewaar });
  assert.ok(P.mag('trekker') && trekkerVrij('akkerpro', P));
  assert.equal(P.verlies('heli'), false);
  assert.equal(P.verlies('trekker'), true);
  assert.equal(P.verlies('trekker'), false);
  P = new Progressie({ bewaar });
  assert.deepEqual([P.mag('trekker'), P.mag('hakselaar'), P.mag('auto'), P.geld], [false, false, true, 400]);
  // opnieuw kopen, en de beloning is er ook weer
  assert.ok(P.koop('trekker'));
  assert.ok(P.mag('trekker') && trekkerVrij('akkerpro', P));
  assert.equal(new Progressie({ sandbox: true }).verlies('auto'), false);
  const C = new Conditie(bewaar),
    v = { soort: 'auto', variant: 'auto' };
  C.begin(v);
  v.schade = 0.9;
  C.onthoud(v, true);
  C.vergeet(v);
  C.onthoud(v, true);
  assert.deepEqual(new Conditie(bewaar).staat, {});
  C.begin(v);
  assert.equal(v.schade, 0, 'de nieuwe is ook stuk');
}
// ---- de wagen die je zelf bouwde ----
{
  const data = new Map(),
    bewaar = maakOpslag(false, { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }),
    P = new Progressie({ bewaar }),
    v = { soort: 'auto', variant: 'bakwagen', bak: 'kast' };
  P.kreegWagen('kast', 'rood');
  P.kreegWagen('kipper', 'geel');
  assert.equal(totaal(v, 34), true);
  assert.equal(totaal({ ...v, bak: null }, 34), false, 'een wagen van een klant');
  // elke wagen heeft zijn eigen schade, en die blijft bewaard
  let C = new Conditie(bewaar);
  C.begin(v);
  v.schade = 0.4;
  C.onthoud(v, true);
  C = new Conditie(bewaar);
  const w = { ...v, vanWie: null, schade: 0, bak: 'kipper' };
  C.begin(w);
  assert.equal(w.schade, 0);
  Object.assign(w, { bak: 'kast' });
  C.begin(w);
  assert.equal(w.schade, 0.4);
  C.wis(['bak_kast']);
  assert.deepEqual(new Conditie(bewaar).staat, {});
  // total loss: alleen die is weg, en de vrachten van 1906 dus ook
  assert.ok(P.vracht && P.verlies('bak_kast') && !P.verlies('bak_kast'));
  assert.deepEqual(new Progressie({ bewaar }).staat.wagens, { kipper: 'geel' });
  assert.equal(P.vracht, false);
}
console.log('het rekenwerk klopt');
if (BEELD === '0') process.exit();

// ---- als bezoeker ----
const s = await server(),
  b = await browser(),
  p = await (
    await b.newContext(
      MOB
        ? {
            viewport: STAAND ? { width: 390, height: 844 } : { width: 844, height: 390 },
            isMobile: true,
            hasTouch: true,
          }
        : { viewport: { width: 1200, height: 675 } },
    )
  ).newPage(),
  fouten = [],
  beelden = process.argv.includes('beeld'),
  beeld = (n) => p.evaluate((n) => __frame(n), n),
  klik = (q) => p.evaluate((q) => document.querySelector(q).click(), q),
  schot = (naam) =>
    beelden &&
    p.screenshot({
      path: path.join(WERK, `crash_${MOB ? 'mob_' : ''}${naam}.jpg`),
      quality: 88,
      type: 'jpeg',
      timeout: 120000,
    }),
  stand = () =>
    p.evaluate(() => {
      const { R, S, PR } = __md,
        d = document.querySelector('#crash');
      return {
        in: R.v ? R.v.variant || R.v.soort : null,
        van: PR.staat.voertuigen.join(),
        geld: PR.geld,
        open: d.open,
        tekst: d.textContent,
        vast: S.raak(S.x, S.z) || S.stoot(S.x, S.z),
        opslag: JSON.parse(localStorage.getItem('md_progressie'))?.voertuigen.join(),
        conditie: Object.keys(JSON.parse(localStorage.getItem('md_conditie') || '{}')).join(),
      };
    }),
  laad = async (meer = '') => {
    await p.goto(s.url + meer);
    await p.waitForFunction(() => window.__md?.CR && __md.SD && __md.M.compleet && __md.R.vloot.auto, null, {
      timeout: 90000,
      polling: 100,
    });
  },
  neem = async (soort) => {
    await klik('#b_' + soort);
    await p.waitForFunction((n) => __md.R.v?.soort === n, soort, {
      timeout: 60000,
      polling: 100,
    });
    await beeld(2);
  };
p.on('pageerror', (e) => fouten.push(e.message));
luister(p);
await p.addInitScript(() => {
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
  if (localStorage.getItem('md_kw')) return;
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
  localStorage.setItem(
    'md_progressie',
    JSON.stringify({
      geld: 200,
      voertuigen: ['auto', 'trekker', 'heli', 'f35'],
      missies: { balen: { beloning: 0 } },
    }),
  );
});
/** de tellen dat je naar de rook kijkt, zonder te tekenen */
const wachten = () => p.evaluate(() => (__md.CR.tik(2, null, __md.S.x, __md.S.z), __frame(2)));
/** rijd of vlieg tot je er niet meer in zit */
const botsen = (tellen) =>
  p.evaluate((n) => {
    for (let i = 0; i < n && __md.R.v; i++) __frame(1);
    return !__md.R.v;
  }, tellen * 30);
await laad();
await neem('auto');
// een auto die al aan elkaar hangt, met een gewone klap
await p.evaluate(() => {
  __md.R.v.schade = 0.95;
  __md.R.v.raakvaart = 12;
});
await beeld(2);
assert.match(await p.textContent('#melding'), /Pas op: nog 5% heel/);
await schot('waarschuwing');
await p.evaluate(() => __md.R.opStoot(0.8, __md.R.v));
assert.ok(await botsen(1), 'hij rijdt nog');
await beeld(6);
let r = await stand();
assert.deepEqual(
  [r.in, r.van, r.opslag, r.conditie, r.open],
  [null, 'trekker,heli,f35', 'trekker,heli,f35', '', false],
);
assert.ok(!r.vast, 'je staat ergens in vast');
if (beelden) (await p.waitForTimeout(600), await beeld(14));
await schot('wrak');
await wachten();
r = await stand();
assert.ok(r.open && /Een nieuwe kost €180. Je hebt €200/.test(r.tekst), r.tekst);
await beeld(4);
await schot('venster');
// naar de shop, en meteen een nieuwe
await klik('#crash .ja');
await beeld(2);
assert.ok(await p.evaluate(() => document.querySelector('#shop').open), 'de shop gaat niet open');
await klik('#shop [data-voertuig=auto]');
await klik('#shopja');
await klik('#shop .dicht');
await beeld(2);
await neem('auto');
r = await stand();
assert.deepEqual([r.in, r.geld, await p.evaluate(() => __md.R.v.schade)], ['auto', 20, 0]);
await p.evaluate(() => __md.R.stapUit());
await beeld(2);
// met de helikopter in volle vaart tegen een gebouw: zelf vliegen, geen nagemaakte klap
await neem('heli');
await p.evaluate(() => {
  const { M, R } = __md,
    { v } = R;
  // zoek een gevel van minstens zes meter met een vrije aanloop
  for (let x = -600; x < 100; x += 6)
    for (let z = -300; z < 500; z += 6) {
      if (M.hoogte(x, z) < 6 || M.hoogte(x, z) > 14) continue;
      let vrij = true;
      for (let d = 12; d < 60 && vrij; d += 2) for (const a of [-5, 0, 5]) vrij &&= M.hoogte(x + a, z + d) < 0.5;
      if (!vrij) continue;
      v.staat = false;
      v.toeren = 1;
      v.motor = true;
      v.pos.set(x, 2.5, z + 45);
      v.kijk = 0;
      v.v.set(0, 0, -32);
      window.__gevel = [x, z];
      return;
    }
});
assert.ok(await p.evaluate(() => window.__gevel), 'geen gevel gevonden');
assert.ok(await botsen(4), 'de helikopter overleeft een gevel in volle vaart');
r = await stand();
assert.equal(r.van, 'trekker,f35,auto');
assert.ok(!r.vast, 'je staat ergens in vast');
if (beelden) (await p.waitForTimeout(600), await beeld(8));
await schot('heli');
await wachten();
assert.ok((await stand()).open);
await klik('#crash .licht');
// zonder helikopter kom je er niet meer in, ook niet na opnieuw laden
await laad();
await klik('#b_heli');
await beeld(3);
r = await stand();
assert.equal(r.in, null);
assert.equal(r.opslag, 'trekker,f35,auto');
// je eigen gebouwde vrachtwagen: schade blijft na uitstappen, en bij total loss bouw je een nieuwe
await p.evaluate(() => {
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  document.querySelector('#loop').click();
});
await p.waitForTimeout(1200);
await beeld(4);
await p.evaluate(() => (__md.PR.kreegWagen('kast', 'rood'), __md.rijd('vrachtwagen')));
const inWagen = () =>
  p.waitForFunction(() => __md.R.v?.variant === 'bakwagen' && !__md.R.wacht, null, { timeout: 60000, polling: 100 });
await inWagen();
await beeld(2);
await p.evaluate(() => {
  __md.R.v.schade = 0.5;
  __md.R.klaar();
  __md.rijd('vrachtwagen');
});
await inWagen();
assert.equal(await p.evaluate(() => __md.R.v.schade), 0.5);
await p.evaluate(() => {
  __md.R.v.schade = 0.99;
  __md.R.v.raakvaart = 12;
  __md.R.opStoot(1, __md.R.v);
});
assert.ok(await botsen(1), 'je eigen wagen rijdt nog');
await wachten();
r = await stand();
assert.match(r.tekst, /Een nieuwe bouw je zelf/);
assert.deepEqual([r.conditie, await p.evaluate(() => __md.PR.staat.wagens)], ['', {}]);
await klik('#crash .licht');
// in Sandbox ben je niets kwijt
await laad('?modus=sandbox');
await neem('heli');
await p.evaluate(() => {
  __md.R.v.schade = 0.99;
  __md.R.v.raakvaart = 30;
  __md.R.opStoot(1, __md.R.v);
});
assert.ok(await botsen(1));
await wachten();
assert.match((await stand()).tekst, /In Sandbox/);
await klik('#crash .ja');
await neem('heli');
assert.equal(await p.evaluate(() => __md.R.v.schade), 0);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
