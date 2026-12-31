// Beleggen: kloppen de koersen, het dividend en het geld, en werkt het tabblad in Munda? MOB=1 = telefoon, BEELD=pad = plaatjes.
//   node test/beurs.mjs          MOB=1 node test/beurs.mjs
import assert from 'node:assert/strict';
import { BEDRIJVEN, DAG, dividend, koers, koopprijs, MEEST, opbrengst, tikNu, uitkeringen } from '../src/beurs.js';
import { Progressie } from '../src/progressie.js';
import { browser, luister, server } from './gereedschap.mjs';

const IDS = Object.keys(BEDRIJVEN),
  T0 = tikNu(Date.UTC(2027, 0, 4, 12));
{
  // ---- koersen ----
  assert.equal(IDS.length, 10);
  const wild = {};
  for (const id of IDS) {
    const { start, wild: w, ex } = BEDRIJVEN[id],
      K = [];
    for (let i = 0; i < 90 * DAG; i += 37) K.push(koers(id, T0 + i));
    assert.ok(
      K.every((c) => Number.isSafeInteger(c) && c > start * Math.exp(-w) * 0.97 && c < start * Math.exp(w) * 1.01),
      id,
    );
    assert.equal(koers(id, T0 + 500), koers(id, T0 + 500));
    const stap = K.slice(1).map((c, i) => Math.log(c / K[i]));
    wild[id] = Math.sqrt(stap.reduce((s, q) => s + q * q, 0) / stap.length);
    // op het moment van dividend is het aandeel precies zoveel minder waard
    let keer = 0;
    const eerst = Math.ceil((T0 - ex) / DAG);
    for (let k = eerst; k < eerst + 200; k++) {
      const D = dividend(id, k),
        tik = k * DAG + ex,
        val = koers(id, tik - 1) - koers(id, tik);
      if (D) keer++;
      assert.ok(Math.abs(val - D) < start * w * 0.09 + 2, `${id}: de koers zakt ${val} bij ${D} dividend`);
    }
    assert.ok(keer > 80 && keer < 200, `${id}: ${keer} keer dividend, dat hoort niet vast te zijn`);
  }
  for (const vee of ['grotestal', 'melkstal', 'schuur'])
    for (const snel of ['wagenbouw', 'taxi', 'helikopter'])
      assert.ok(wild[vee] * 1.8 < wild[snel], `${vee} hoort rustiger te zijn dan ${snel}`);
  // ze gaan niet allemaal samen op en neer
  const gelijk = IDS.slice(1).filter((id) => {
    let n = 0;
    for (let i = 0; i < 400; i++)
      if (
        koers(id, T0 + i * 300 + 300) > koers(id, T0 + i * 300) ===
        koers(IDS[0], T0 + i * 300 + 300) > koers(IDS[0], T0 + i * 300)
      )
        n++;
    return n > 260;
  });
  assert.deepEqual(gelijk, []);
}
{
  // ---- geld ----
  const vak = { progressie: { geld: 1000 } },
    bewaar = { lees: (k, v) => vak[k] ?? v, zet: (k, v) => (vak[k] = JSON.parse(JSON.stringify(v))) },
    weer = () => new Progressie({ bewaar });
  let k = weer(),
    tik = T0;
  assert.equal(k.dividend(tik), 0);
  for (const [id, n] of [
    ['x', 1],
    ['constructor', 1],
    ['taxi', 0],
    ['taxi', 1.5],
    ['taxi', NaN],
    ['taxi', -1],
    ['taxi', MEEST + 1],
    ['wagenbouw', 100],
  ])
    assert.equal(k.handel(id, n, tik), null, id + ' ' + n);
  assert.equal(k.geld, 1000);
  const kost = koopprijs('melkstal', 20, tik);
  assert.equal(k.handel('melkstal', 20, tik), -kost);
  assert.equal(k.geld, 1000 - kost);
  // meteen terug verkopen kost altijd geld
  assert.ok(opbrengst('melkstal', 20, tik) < kost);
  for (const id of IDS) for (const n of [1, 3, 500]) assert.ok(opbrengst(id, n, tik) < koopprijs(id, n, tik));
  assert.equal(k.vermogen, k.geld + opbrengst('melkstal', 20, Math.max(tikNu(), tik)));
  // opnieuw laden verandert niets, en dividend komt er een keer bij
  k = weer();
  assert.deepEqual(k.staat.beurs.bezit, { melkstal: { n: 20, inleg: kost } });
  const was = k.geld,
    U = uitkeringen('melkstal', tik, tik + 6 * DAG),
    hoort = Math.floor((U.reduce((s, u) => s + u.cent, 0) * 20) / 100);
  assert.ok(U.length > 2 && hoort > 0);
  let kreeg = 0;
  for (let i = 1; i <= 60; i++) {
    kreeg += k.dividend(tik + i * 144);
    k = weer();
    kreeg += k.dividend(tik + i * 144);
  }
  tik += 6 * DAG;
  assert.equal(kreeg, hoort, 'het dividend klopt niet');
  assert.equal(k.geld, was + hoort);
  assert.equal(k.staat.beurs.dividend, hoort);
  // de klok terug: de beurs staat stil, en er komt niets dubbel
  assert.equal(k.handel('melkstal', -1, tik - 60), null);
  assert.equal(k.dividend(tik - 60), 0);
  assert.equal(k.dividend(tik), 0);
  // half verkopen: de winst volgt uit wat die helft kostte
  const krijg = opbrengst('melkstal', 10, tik);
  assert.equal(k.handel('melkstal', -10, tik), krijg);
  assert.equal(k.staat.beurs.winst, krijg - kost / 2 + (kost % 2 ? -0.5 : 0) || 0);
  assert.equal(k.handel('melkstal', -11, tik), null);
  assert.ok(k.handel('melkstal', -10, tik) > 0);
  assert.deepEqual(k.staat.beurs.bezit, {});
  assert.deepEqual([k.staat.beurs.log[0][1], k.staat.beurs.log.at(-1)[1]], ['koop', 'verkoop']);
  // een klok die dagen vooruit stond, zet de beurs niet voor altijd stil
  k.dividend(tik + 400 * DAG);
  assert.ok(k.handel('koffie', 1, tik) < 0);
  // en heen en weer zetten levert geen dividend op
  assert.equal(k.handel('schuur', 20, tik) < 0, true);
  for (let i = 0; i < 5; i++) for (const d of [30, 0]) assert.equal(k.dividend(tik + d * DAG), 0);
  // rommel in de opslag
  vak.progressie = {
    geld: 5,
    beurs: {
      bezit: { taxi: { n: 1e9 }, x: { n: 1 }, koffie: { n: 2, inleg: -4 } },
      log: [1, [1, 'x', 'taxi', 1, 1]],
      rest: 1e9,
      winst: 'x',
    },
  };
  assert.deepEqual(weer().staat.beurs, {
    bezit: { koffie: { n: 2, inleg: 0 } },
    tot: 0,
    piek: 0,
    winst: 0,
    dividend: 0,
    rest: 0,
    log: [],
  });
  // sandbox: gratis, en het levert ook niets op
  const zand = new Progressie({ sandbox: true });
  assert.equal(zand.handel('wagenbouw', 500, T0), 0);
  assert.equal(zand.dividend(T0 + 9 * DAG), 0);
  assert.equal(zand.handel('wagenbouw', -500, T0 + 9 * DAG), 0);
  assert.deepEqual([zand.geld, zand.vermogen], [0, 0]);

  // wie blind koopt en een week later verkoopt, wordt niet vanzelf rijk en niet vanzelf arm
  let som = 0,
    n = 0;
  for (const id of IDS)
    for (let i = 0; i < 100; i++) {
      const a = T0 + i * 1777,
        in_ = koopprijs(id, 100, a),
        uit = opbrengst(id, 100, a + 7 * DAG) + uitkeringen(id, a, a + 7 * DAG).reduce((s, u) => s + u.cent, 0);
      som += uit / in_ - 1;
      n++;
    }
  const winst = (som / n) * 100;
  console.log(`een week blind beleggen: gemiddeld ${winst.toFixed(1)}%`);
  assert.ok(winst > -2 && winst < 9, 'een week beleggen levert gemiddeld ' + winst);
}
console.log('rekenen goed');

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
  localStorage.setItem('md_progressie', localStorage.getItem('md_progressie') || JSON.stringify({ geld: 3000 }));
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
const klik = (q) => p.evaluate((q) => document.querySelector(`#munda ${q}`).click(), q),
  tekst = (q) => p.evaluate((q) => document.querySelector(`#munda ${q}`).textContent, q),
  foto = async (naam) => beeld && (await p.screenshot({ path: `${beeld}_${naam}.png` })),
  past = async (waar) =>
    assert.ok(
      await p.evaluate(() => {
        const v = document.querySelector('#munda');
        return v.scrollWidth <= v.clientWidth + 1;
      }),
      waar + ' is te breed',
    );
await start();
await klik('[data-tab=beurs]');
assert.equal(await p.locator('#beurs .koers').count(), 10);
assert.ok(
  await p.evaluate(() => document.querySelector('#mundalijst').hidden && document.querySelector('#mundahuur').hidden),
);
await past('de lijst');
await foto('lijst');
await klik('[data-bedrijf=wagenbouw]');
assert.equal(await tekst('h2'), 'De wagenbouw');
assert.ok(await p.evaluate(() => document.querySelector('#beurs .grafiek .verloop').getAttribute('d').length > 500));
await klik('[data-f=n10]');
const geld = () => p.evaluate(() => __md.PR.geld);
assert.equal(await p.inputValue('#beurs input'), '10');
await klik('[data-f=koop]');
assert.ok((await geld()) < 3000);
assert.match(await tekst('.bericht'), /10 aandelen De wagenbouw gekocht/);
assert.match(await tekst('#beurs .cijfers'), /10 aandelen/);
// meer dan je hebt kan niet
await klik('[data-f=n50]');
assert.ok(await p.isDisabled('#beurs [data-f=koop]'));
assert.ok(await p.isDisabled('#beurs [data-f=verkoop]'));
// de grafiek: aanwijzen en met de pijltjes
await p.evaluate(() => document.querySelector('#beurs [data-f=spanweek]').click());
await p
  .locator('#beurs .grafiek svg')
  .scrollIntoViewIfNeeded({ timeout: 2000 })
  .catch(() => {});
const vak = await p.evaluate(() => {
  const q = document.querySelector('#beurs .grafiek svg').getBoundingClientRect();
  return [q.x + q.width * 0.4, q.y + q.height / 2];
});
await p.mouse.move(...vak);
assert.match(await tekst('.koerstip'), /€/);
await past('de grafiek');
await foto('bedrijf');
const eerst = await tekst('.koerstip');
await p.evaluate(() => {
  const g = document.querySelector('#beurs .grafiek svg');
  g.focus();
  g.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true, shiftKey: true }));
});
assert.notEqual(await tekst('.koerstip'), eerst);
await p.evaluate(() => document.activeElement.blur());
await p.evaluate(() => document.querySelectorAll('#beurs details').forEach((d) => (d.open = true)));
await past('de tabel');
await foto('tabel');
// terug naar de lijst, en na opnieuw laden is alles er nog
await p.keyboard.press('Escape');
assert.ok(
  await p.evaluate(
    () => document.querySelector('#munda').open && document.querySelectorAll('#beurs .koers').length === 10,
  ),
);
assert.match(await tekst('[data-bedrijf=wagenbouw]'), /10 van jou/);
const had = await geld();
await start();
assert.equal(await geld(), had);
await klik('[data-tab=beurs]');
await klik('[data-bedrijf=wagenbouw]');
await klik('[data-f=alles]');
await klik('[data-f=verkoop]');
assert.ok((await geld()) > had);
assert.match(await tekst('.bericht'), /verkocht/);
// en de huizen doen het nog
await p.keyboard.press('Escape');
await klik('[data-tab=huis]');
assert.ok(
  await p.evaluate(() => !document.querySelector('#mundalijst').hidden && document.querySelector('#beurs').hidden),
);
await p.keyboard.press('Escape');
assert.ok(await p.evaluate(() => !document.querySelector('#munda').open));
assert.deepEqual(fouten, []);
console.log('beurs goed');
await b.close();
s.stop();
