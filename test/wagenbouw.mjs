// De wagenbouw: klopt het werk (wassen, bouten, kraan, verf), en kun je in het spel naar binnen, een wagen helemaal ombouwen en hem
// naar buiten rijden? Met beeld erachter komen er plaatjes in werk/wagenbouw_*.jpg.
//   node test/wagenbouw.mjs          MOB=1 node test/wagenbouw.mjs          node test/wagenbouw.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import { OPBOUW } from '../src/bakwagen.js';
import {
  BOK,
  BOUTEN,
  DEUR,
  MAAT,
  PLEK,
  VAKJES,
  WAGEN,
  Wagenbouw,
  naarDorp,
  naarHal,
  vastIn,
} from '../src/wagenbouw.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const MOB = !!process.env.MOB,
  BEELD = process.argv.includes('beeld');

/** oog en kijkrichting naar een punt op het model (x rechts, y omhoog, z achter), gezien vanaf [l, r] */
const kijkNaar = ([l, r], [mx, my, mz]) => {
  const [x, z] = naarDorp(l, r),
    [px, pz] = naarDorp(WAGEN.l + mz, WAGEN.r - mx),
    d = Math.hypot(px - x, pz - z);
  return { x, z, vx: 0, vz: 0, y: 1.64, kijk: Math.atan2(x - px, z - pz), hoogte: Math.atan2(my - 1.64, d) };
};
/** rondje om de wagen, met de straal op en neer; geeft hoeveel tellen het duurde */
const rondje = (K) => {
  let tijd = 0;
  const { fase } = K;
  while (K.fase === fase && tijd < 90) {
    // steeds het vakje waar nog het meest moet
    const mis = (i) => (K.telt(i) ? (fase === 'verf' ? 1 - K.verf[i] : K.vuil[i]) : -1),
      v = VAKJES[VAKJES.map((_, i) => i).reduce((a, i) => (mis(i) > mis(a) ? i : a))],
      // boven de lage bak van de kipper is lucht, dus daar mik je op de rand
      hoog = v[2] > -1.2 && K.opbouw === 'kipper' ? Math.min(v[1], 1.8) : v[1],
      s = kijkNaar([WAGEN.l + v[2], v[0] < 0 ? 2.6 : -2.6], [v[0], hoog, v[2]]);
    assert.ok(!vastIn(...naarHal(s.x, s.z), K.los), 'bij de wagen staat iets in de weg');
    K.tik(0.05, s);
    tijd += 0.05;
  }
  return tijd;
};
{
  // ---- rekenen ----
  let zaad = 5;
  const kans = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647,
    K = new Wagenbouw(kans),
    los = K.los;
  for (const [l, r] of [
    [3, 2],
    [-9, 11],
  ]) {
    const q = naarHal(...naarDorp(l, r));
    assert.ok(Math.hypot(q[0] - l, q[1] - r) < 1e-9);
  }
  // je kunt overal bij, en niet door de muur of de wagen
  assert.ok(!vastIn(0, 0) && vastIn(0, 5) && vastIn(WAGEN.l, 0) && vastIn(MAAT.diep, 5) && vastIn(WAGEN.l, BOK.kast));
  for (const [naam, { l, r }] of Object.entries(PLEK)) assert.ok(!vastIn(l, r, los), naam);
  const stil = (l, r) => ({ x: naarDorp(l, r)[0], z: naarDorp(l, r)[1], vx: 0, vz: 0, y: 1.64, kijk: 0, hoogte: 0 });
  assert.deepEqual(K.tik(0.05, stil(0, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(0, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);

  const gezien = new Set();
  for (let ronde = 0; ronde < 12; ronde++) {
    const { soort, wil, kleur, van } = K,
      vlot = ronde % 2 === 0;
    gezien.add(soort);
    assert.ok(OPBOUW.includes(wil) && kleur !== van && kleur !== 'wit', `${soort}: ${van} naar ${kleur}`);
    K.binnen = true;
    const doe = (l, r) => K.doe(...naarDorp(l, r));
    assert.equal(doe(WAGEN.l, 3), null, 'zonder opdracht gebeurt er niets');
    assert.equal(doe(PLEK.werk.l, PLEK.werk.r)[0], 'begin');
    let tellen = 0,
      einde = null;
    while (K.fase !== 'klaar' && ++tellen < 40) {
      const { fase } = K;
      if (fase === 'wassen' || fase === 'verf') {
        const { l, r } = PLEK[fase === 'verf' ? 'verf' : 'water'];
        assert.equal(K.kan(...naarDorp(WAGEN.l, 3)), null, 'eerst de spuit pakken');
        doe(l, r);
        assert.equal(doe(WAGEN.l, -2.6)[0], 'aan');
        const duur = rondje(K);
        assert.ok(duur > 2 && duur < 45, `${fase}: ${duur.toFixed(0)} tellen`);
        assert.ok(!K.hand && !K.aan);
      } else if (fase === 'los' || fase === 'vast') {
        for (let i = 0; i < BOUTEN.length; i++) {
          assert.ok(!vastIn(...K.doel, K.los), 'bij een bout kun je niet staan');
          assert.equal(doe(...K.doel)[0], fase);
        }
      } else if (fase === 'kies') {
        const fout = OPBOUW.find((o) => o !== wil && K.los[o]);
        assert.equal(doe(BOK[fout] && 6, BOK[fout])[0], 'fout', 'de verkeerde opbouw');
        assert.ok(!vastIn(...K.doel, K.los));
        assert.equal(doe(...K.doel)[0], 'pak');
      } else assert.equal(doe(3, -3)[0], fase === 'af' ? 'af' : K.kan(...naarDorp(3, -3)) || 'mis');
      // de kraan maakt zijn werk af; bij het laten zakken moet je goed mikken
      let n = 0;
      while (K.kraan.werk.length && ++n < 900) K.tik(0.05, stil(3, -3));
      assert.ok(n < 900, 'de kraan komt niet aan');
      if (K.fase === 'mik' && fase !== 'mik') {
        const wacht = (ja) => {
          for (let i = 0; i < 400 && ja() === false; i++) K.tik(0.03, stil(3, -3));
        };
        if (!vlot) {
          wacht(() => Math.abs(K.kraan.r) > 0.45);
          assert.deepEqual(doe(3, -3), ['mis']);
        }
        wacht(() => Math.abs(K.kraan.r) < 0.1);
        assert.equal(doe(3, -3)[0], 'zak');
        while (K.kraan.werk.length) K.tik(0.05, stil(3, -3));
        assert.equal(K.opbouw, wil);
        assert.equal(K.fase, 'vast');
      }
      einde = K.fase;
    }
    assert.equal(einde, 'klaar', soort);
    assert.equal(K.opbouw, wil);
    assert.equal(K.sterren, vlot || soort === 'wassen' ? 3 : 2, `${soort}: ${K.tijd.toFixed(0)} tellen, ${K.mis} mis`);
    assert.equal(K.kan(...naarDorp(3, 3)), 'rijd');
    K.nieuw();
  }
  assert.equal(gezien.size, 3);
  console.log('rekenen goed');
}

// ---- in het spel ----
const s = await server(),
  b = await browser(),
  p = await b.newPage(
    MOB
      ? { viewport: { width: 393, height: 851 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1280, height: 720 } },
  ),
  foto = async (naam) =>
    BEELD && (await p.screenshot({ path: path.join(WERK, `wagenbouw_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
luister(p);
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => m.type() === 'error' && fouten.push(m.text()));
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
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.WB, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('wagen'), __md.MI.begin('wagen')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([x, z]) => {
    const { S, WB, M } = __md,
      uit = { afstand: Math.hypot(S.x - x, S.z - z) };
    __frame(2);
    await WB.haal();
    __frame(2);
    uit.wagens = WB.erf.groepen.length;
    // overal waar een wagen staat bots je, en het pad naar de deur is vrij
    uit.zin = WB.stap().zin;
    uit.vrij = [];
    for (let d = 1.2; d < 24; d += 0.5) {
      const px = x - d * 0.9504,
        pz = z - d * 0.3109;
      if (M.hinder(px, pz) || M.terrein.vast(px, pz)) uit.vrij.push(d);
    }
    return uit;
  },
  [DEUR.x, DEUR.z],
);
assert.ok(w.afstand < 12, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.equal(w.wagens, 4);
assert.deepEqual(w.vrij, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de wagenbouw in Groenekan.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], [ax, az]]) => {
    const { S, WB } = __md;
    S.zet(x, z, (Math.atan2(x - ax, z - az) * 180) / Math.PI);
    S.kijk = Math.atan2(x - ax, z - az);
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!WB.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(2);
    return { binnen: WB.binnen, x: S.x, z: S.z, kapot: !!WB.kapot };
  },
  [naarDorp(-4, 0), naarDorp(0, 0)],
);
assert.ok(w.binnen && !w.kapot, 'je komt er lopend niet in: ' + JSON.stringify(naarHal(w.x, w.z)));

const zet = (l, r, naar) =>
    p.evaluate(
      ([x, z, k]) => {
        const { S } = __md;
        S.zet(x, z, 0);
        if (k) Object.assign(S, { kijk: k.kijk, hoogte: k.hoogte });
        __frame(2);
      },
      [...naarDorp(l, r), naar ? kijkNaar([l, r], naar) : null],
    ),
  knop = () =>
    p.evaluate(() => {
      const q = document.querySelector('#k_wagen');
      return q.hidden ? null : q.firstElementChild.textContent;
    }),
  staat = () =>
    p.evaluate(() => {
      const { K } = __md.WB;
      return { fase: K.fase, wil: K.wil, soort: K.soort, doel: K.doel, werk: K.kraan.werk.length, los: K.los };
    });
await zet(PLEK.werk.l, PLEK.werk.r);
assert.equal(await knop(), 'Bekijk de opdracht');
await foto('opdracht');
if (MOB) {
  // op de telefoon ligt de knop vrij van de rest
  const over = await p.evaluate(() => {
    const q = document.querySelector('#k_wagen').getBoundingClientRect(),
      e = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2);
    return { raak: !!e?.closest('#k_wagen'), breed: q.right <= innerWidth && q.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
const geld = await p.evaluate(() => __md.PR.geld);
await p.click('#k_wagen');
w = await staat();
assert.equal(w.fase, 'wassen');
assert.equal(w.soort, 'ombouw');
const { wil } = w,
  spuiten = async (wat, plek) => {
    await zet(plek.l, plek.r);
    assert.match(await knop(), wat === 'verf' ? /Pak de verfspuit/ : /Pak de hogedrukspuit/);
    await p.click('#k_wagen');
    await zet(WAGEN.l - 2, -2.6, [0.9, 1.7, -2]);
    assert.equal(await knop(), wat === 'verf' ? 'Verf aan' : 'Water aan');
    await p.click('#k_wagen');
    await p.evaluate(() => __frame(14));
    await foto(wat);
    // het hele rondje staat hierboven al bij het rekenen; hier alleen het laatste stukje
    await p.evaluate((q) => {
      const { K } = __md.WB,
        rij = q === 'verf' ? K.verf : K.vuil;
      for (const i of rij.keys()) rij[i] = q === 'verf' ? 1 : 0;
      __frame(2);
    }, wat);
  },
  hijs = () =>
    p.evaluate(() => {
      const { K } = __md.WB;
      let n = 0;
      while (K.kraan.werk.length && ++n < 600) __frame(1);
      return n < 600;
    }),
  bouten = async (fase) => {
    for (let i = 0; i < 4; i++) {
      const { doel, fase: nu } = await staat();
      assert.equal(nu, fase);
      await zet(...doel);
      assert.equal(await knop(), fase === 'los' ? 'Draai de bout los' : 'Draai de bout vast');
      await p.click('#k_wagen');
    }
  };
await spuiten('water', PLEK.water);
await bouten('los');
await zet(2.4, 2.6, [0, 2, 0]);
assert.equal(await knop(), 'Til eraf met de kraan');
await p.click('#k_wagen');
assert.ok(await hijs(), 'de kraan komt niet aan');
w = await staat();
assert.equal(w.fase, 'kies');
await zet(...w.doel);
assert.equal(await knop(), 'Hang aan de kraan');
await p.click('#k_wagen');
assert.ok(await hijs());
await zet(2.4, -4, [0, 2.4, 1]);
await p.evaluate(() => {
  const { K } = __md.WB;
  for (let i = 0; i < 400 && Math.abs(K.kraan.r) > 0.12; i++) __frame(1);
});
await foto('kraan');
if (!MOB) assert.match(await p.evaluate(() => document.querySelector('#missie').innerText), /recht boven de wagen/);
assert.equal(await knop(), 'Laat zakken');
await p.click('#k_wagen');
assert.ok(await hijs());
await bouten('vast');
const gemaakt = await p.evaluate(() => __md.WB.K.kleur);
await spuiten('verf', PLEK.verf);
w = await p.evaluate(() => ({ fase: __md.WB.K.fase, sterren: __md.WB.K.sterren, geld: __md.PR.geld }));
assert.equal(w.fase, 'klaar');
// de eerste keer krijg je er een beloning bij
assert.equal(w.geld - geld, 90 * w.sterren + 150);
await zet(2.4, -3.4, [0, 1.8, 0]);
await foto('klaar');
assert.equal(await knop(), 'Rijd hem naar buiten');

// buiten zit je in de wagen die je zelf maakte
await p.click('#k_wagen');
w = await p.evaluate(async () => {
  const { R, WB } = __md;
  for (let i = 0; i < 400 && !(R.v && !R.wacht && !WB.weg); i++) await new Promise((r) => setTimeout(r, 50));
  __frame(3);
  const { v } = R;
  return { variant: v?.variant, x: v?.x, z: v?.z, kijk: v?.kijk, binnen: WB.binnen, fase: WB.K.fase };
});
assert.equal(w.variant, 'bakwagen');
assert.ok(!w.binnen && w.fase === 'wacht');
const [l, r] = naarHal(w.x, w.z);
assert.ok(l < -4 && l > -12 && Math.abs(r) < 1.5, `de wagen staat op ${l.toFixed(1)}, ${r.toFixed(1)}`);
// en hij rijdt van de deur weg
w = await p.evaluate(() => {
  const { v } = __md.R,
    van = [v.x, v.z];
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
  __frame(70);
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
  return [...van, v.x, v.z];
});
await foto('rijden');
assert.ok(naarHal(w[0], w[1])[0] - naarHal(w[2], w[3])[0] > 1.5, 'de wagen rijdt niet weg');
// wie nog geen dichte bak heeft, krijgt die als eerste opdracht, en de wagen is van jou: ook verder dan een proefrit
assert.equal(wil, 'kast');
const eigen = await p.evaluate(() => {
  const { R, PR } = __md,
    [x, z, k] = R.wegplek(-20, 6, 0, R.v);
  R.v.neerzetten(x, z, k);
  __frame(4);
  return { wagens: PR.staat.wagens, vracht: PR.vracht, variant: R.v?.variant, maak: R.v?.maak };
});
assert.deepEqual(eigen, { wagens: { kast: gemaakt }, vracht: true, variant: 'bakwagen', maak: 'kast' + gemaakt });
// opnieuw laden: dezelfde wagen in dezelfde kleur, met de gewone knop
await p.reload();
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.WB, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.waitForTimeout(1200);
w = await p.evaluate(async () => {
  __frame(4);
  __md.rijd('vrachtwagen');
  for (let i = 0; i < 400 && !(__md.R.v && !__md.R.wacht); i++) await new Promise((r) => setTimeout(r, 50));
  __frame(3);
  return { variant: __md.R.v?.variant, maak: __md.R.v?.maak };
});
assert.deepEqual(w, { variant: 'bakwagen', maak: 'kast' + gemaakt });
await foto('eigen');
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('wagenbouw goed');
