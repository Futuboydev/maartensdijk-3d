// Drones onderscheppen met de F-35: eerst rekenen (vliegen, doel zoeken, raketten, kanon, sterren), dan in het spel de missie van
// kiezen tot beloning. MOB=1 op een telefoon, MOB=liggend op een liggende.
//   node test/drones.mjs            alleen kijken of het werkt
//   node test/drones.mjs beeld      ook beelden in werk/drones_*.jpg
import assert from 'node:assert/strict';
import path from 'node:path';
import { Bijladen, DUUR, VELD } from '../src/bijladen.js';
import { Drones, GOLVEN, PLEKKEN, WAPENS } from '../src/drones.js';
import { PLEKKEN as DORP } from '../src/blus.js';
import { PLEKKEN as BOS } from '../src/bosbrand.js';
import { BOETE, brandplek, MEEST, Verdwaald } from '../src/verdwaald.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const BEELD = process.argv.includes('beeld'),
  MOB = !!process.env.MOB,
  LIG = process.env.MOB === 'liggend',
  DT = 1 / 30,
  ALLE = GOLVEN.reduce((n, g) => n + g.drones, 0),
  hoekje = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// ---- rekenen ----
{
  let z = 7;
  const kans = () => (z = (z * 16807) % 2147483647) / 2147483647;
  /** een vlieger die zijn neus naar het doel draait */
  const vlucht = (nr) => {
    const W = new Drones(kans, () => 5),
      p = W.start(nr),
      j = { x: p.x, y: 260, z: p.z + 1700 },
      er = {};
    let kijk = 0,
      v = 150,
      h = 0,
      T = 0;
    for (; !W.klaar && T < 700; T += DT) {
      const d = W.doel;
      let wil = kijk,
        op = 0;
      if (d) {
        wil = Math.atan2(-(d.x - j.x), -(d.z - j.z));
        op = Math.atan2(d.y - j.y, Math.hypot(d.x - j.x, d.z - j.z));
      }
      v += ((Math.abs(hoekje(wil - kijk)) > 0.6 ? 90 : 150) - v) * DT;
      kijk += Math.max(-64 / v, Math.min(64 / v, hoekje(wil - kijk) * 1.5)) * DT;
      h += Math.max(-0.5, Math.min(0.5, op - h)) * DT * 2;
      const n = [-Math.sin(kijk) * Math.cos(h), Math.sin(h), -Math.cos(kijk) * Math.cos(h)];
      Object.assign(j, { nx: n[0], ny: n[1], nz: n[2], vx: n[0] * v, vy: n[1] * v, vz: n[2] * v });
      j.x += j.vx * DT;
      j.y += j.vy * DT;
      j.z += j.vz * DT;
      const vuur = d && (W.wapen === 'kanon' ? W.afstand < 700 && Math.abs(W.naast(j, d)[0]) < 0.14 : W.vast && !W.was);
      for (const [wat] of W.tik(DT, j, !!vuur)) er[wat] = (er[wat] || 0) + 1;
      for (const [k, w] of Object.entries(WAPENS))
        assert.ok(W.over[k] >= 0 && W.over[k] <= w.aantal, k + ' ' + W.over[k]);
      for (const q of W.drones)
        assert.ok(q.y > 90 && q.y < 900 && Number.isFinite(q.x), 'een drone vliegt raar: ' + q.y);
    }
    return { W, T, er };
  };
  for (const nr of PLEKKEN.keys()) {
    const goed = vlucht(nr);
    assert.ok(goed.W.klaar && goed.W.sterren === 3, `plek ${nr}: ${goed.W.neer} neer`);
    assert.ok(goed.er.raket > 4 && goed.er.schot > 20 && goed.er.golf === 2, JSON.stringify(goed.er));
    assert.equal(goed.er.raak, ALLE);
    // wie niet komt opdagen, ziet ze wegvliegen
    const W = new Drones(kans);
    let weg = 0;
    W.start(nr);
    for (let i = 0; !W.klaar && i < 700 / DT; i++) weg += W.tik(DT, null, true).filter(([wat]) => wat === 'weg').length;
    assert.ok(W.klaar && W.sterren === 0 && weg === ALLE, `er vlogen er ${weg} weg`);
  }
  const W = new Drones(kans);
  W.start(0);
  for (const [n, ster] of [
    [ALLE, 3],
    [Math.ceil(ALLE * 0.6), 2],
    [Math.ceil(ALLE * 0.3), 1],
    [2, 0],
  ]) {
    W.neer = n;
    assert.equal(W.sterren, ster);
  }
  // zonder doel voor je neus gaat er geen raket weg
  const j = { x: PLEKKEN[0].x, y: 260, z: PLEKKEN[0].z + 9000, nx: 0, ny: 0, nz: 1, vx: 0, vy: 0, vz: 100 };
  assert.deepEqual(W.tik(DT, j, true), [['geenlock']]);
  assert.equal(W.over.amraam, WAPENS.amraam.aantal);
  // een gemist schot: soms brand op een plek in de buurt, hooguit een paar keer, en alleen waar jij kunt blussen
  {
    const klus = () => ({
        W: { plek: null, land: () => true },
        brand(nr) {
          this.W.plek = { nr };
          return true;
        },
      }),
      proef = (chinook, toeval) => {
        const [dorp, bos] = [klus(), klus()],
          kas = [];
        return {
          ...{ dorp, bos, kas },
          V: new Verdwaald(
            { dorp: () => dorp, bos: () => bos, chinook: () => chinook, boete: (n) => (kas.push(n), 30) },
            () => toeval,
          ),
        };
      };
    let q = proef(true, 0);
    assert.deepEqual(q.V.inslag({ ...BOS[0], raket: true }), { waar: 'bos', boete: 30 });
    assert.equal(q.bos.boete, 30, 'terugkrijgen is wat je echt betaalde');
    assert.equal(q.V.inslag({ ...BOS[0], raket: true }), null, 'het bos brandt al');
    assert.equal(q.V.inslag({ ...DORP[0], raket: true }).waar, 'dorp');
    assert.equal(q.V.inslag({ x: 0, z: 0, raket: true }), null);
    assert.equal(q.V.n, MEEST);
    assert.deepEqual(q.kas, [BOETE, BOETE]);
    q = proef(false, 0);
    assert.equal(q.V.inslag({ ...BOS[0], raket: false }), null, 'zonder Chinook geen bosbrand');
    q = proef(true, 0.9);
    assert.equal(q.V.inslag({ x: 0, z: 0, raket: true }), null);
    assert.deepEqual(q.kas, []);
    assert.equal(brandplek(0, 0, { dorp: false, bos: () => false }), null);
    // kogels die niets raken geven geen inslag
    const D = new Drones(() => 0.5);
    D.start(0);
    const j = { x: 9000, y: 260, z: 9000, nx: 0, ny: 0, nz: 1, vx: 0, vy: 0, vz: 100 };
    D.over.amraam = D.over.sidewinder = 0;
    let n = 0;
    for (let i = 0; i < 12 / DT; i++) n += D.tik(DT, j, true).filter(([wat]) => wat === 'inslag').length;
    assert.equal(n, 0);
  }
  // zelf kiezen: raketten, kanon en weer vanzelf; wat je koos schiet ook als het andere beter past
  {
    const D = new Drones(() => 0.5),
      j = { x: 0, y: 260, z: 0, nx: 0, ny: 0, nz: -1, vx: 0, vy: 0, vz: -150 };
    D.start(0);
    D.doel = D.drones[0];
    D.afstand = 300;
    assert.equal(D.wapen, 'kanon');
    assert.equal(D.wissel(), 'raket');
    assert.equal(D.wapen, 'sidewinder');
    assert.equal(D.wissel(), 'kanon');
    D.afstand = 3000;
    assert.equal(D.wapen, 'kanon');
    assert.equal(D.wissel(), null);
    assert.equal(D.wapen, 'amraam');
    // zonder drones: een raket gaat rechtdoor en komt neer, ook als je stil hangt en geen doel hebt
    const reis = (doe, j) => {
      const D = new Drones(
        () => 0.5,
        () => 2,
      );
      doe(D, j);
      const er = [];
      for (let t = 0; (D.raketten.length || D.kogels.length || t < 1) && t < 40; t += DT)
        er.push(...D.tik(DT, j, false));
      assert.ok(!D.raketten.length && !D.kogels.length, 'er blijft iets vliegen');
      return { D, er: er.filter(([wat]) => wat === 'inslag').map((q) => q[1]) };
    };
    for (const vz of [0, -150]) {
      const { D: E, er } = reis(
        (D, j) => {
          D.kies = 'raket';
          assert.deepEqual(
            D.tik(DT, j, true).map((q) => q[0]),
            ['raket'],
          );
          assert.deepEqual(D.tik(DT, j, true), [], 'een druk is een raket');
        },
        { ...j, vz },
      );
      assert.ok(er.length === 1 && er[0].vrij && er[0].raket && er[0].y !== null, JSON.stringify(er));
      assert.ok(er[0].z < -500 && er[0].z > -6000 && Math.abs(er[0].x) < 1, JSON.stringify(er));
      assert.equal(E.stuks, 5);
    }
    // afwerpen: alles eraf, en ze vallen zonder motor
    const { D: E, er } = reis((D, j) => assert.equal(D.werpAf(j), 6), j);
    assert.ok(er.length === 6 && er.every((q) => q.los && q.vrij), JSON.stringify(er));
    assert.ok(E.stuks === 0 && !E.vol && E.werpAf(j) === 0);
    // leeg is leeg, tot je bijlaadt of een missie begint
    E.kies = 'raket';
    assert.deepEqual(E.tik(DT, j, true), [['leeg', { wapen: 'amraam' }]]);
    E.rust();
    assert.equal(E.stuks, 0);
    E.start(0);
    assert.ok(E.vol);
    // het kanon schiet zonder missie, met losse kogels
    E.rust();
    E.kies = 'kanon';
    E.tik(DT, j, true);
    assert.ok(E.kogels.length === 1 && E.over.kanon === WAPENS.kanon.aantal - 1);
    // ver van alles gebeurt er niets, dichtbij wel
    const V = new Verdwaald(
      { dorp: () => ({ W: {}, brand: () => true }), bos: () => null, chinook: () => false, boete: (n) => n },
      () => 0,
    );
    assert.equal(V.inslag({ x: 9000, z: 9000, raket: true, vrij: true }), null);
    assert.ok(!V.inslag({ x: 9000, z: 9000, raket: true }));
    assert.ok(V.inslag({ ...DORP[0], raket: true, vrij: true }));
  }
  // bijladen: alleen op het veld, en alleen als je blijft staan
  {
    const B = new Bijladen(),
      v = { x: VELD.x, z: VELD.z, staat: true },
      tel = (v, t, vol = false) => {
        const er = [];
        for (let i = 0; i < t / DT; i++) er.push(B.tik(DT, v, vol));
        return er.filter(Boolean);
      };
    assert.deepEqual(tel({ ...v, x: 0 }, 20), []);
    assert.deepEqual(tel({ ...v, staat: false }, 20), []);
    assert.deepEqual(tel(v, 20, true), []);
    assert.deepEqual(tel(v, DUUR / 2), ['begin']);
    assert.ok(Math.abs(B.deel - 0.5) < 0.02);
    assert.deepEqual(tel({ ...v, staat: false }, 1), ['weg']);
    assert.deepEqual(tel(v, DUUR + DT), ['begin', 'klaar']);
  }
  console.log('rekenen goed');
  if (process.env.REKEN) process.exit();
}

// ---- in het spel ----
const s = await server(),
  b = await browser({ leeg: true }),
  p = await b.newPage(
    MOB
      ? { viewport: LIG ? { width: 851, height: 393 } : { width: 393, height: 851 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1280, height: 720 } },
  ),
  foto = async (naam) =>
    BEELD &&
    (await p.screenshot({
      path: path.join(WERK, `drones_${LIG ? 'lig_' : MOB ? 'mob_' : ''}${naam}.jpg`),
      type: 'jpeg',
      quality: 88,
    }));
luister(p);
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
await p.addInitScript((beeld) => {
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
  /** achter de dichtste drone hangen, op d meter, met de neus erheen */
  window.__achter = (d) => {
    const { R, DK } = __md,
      q = DK.W.drones[0],
      l = Math.hypot(q.vx, q.vz) || 1,
      x = q.x - (q.vx / l) * d,
      z = q.z - (q.vz / l) * d;
    R.v.inLucht({ x, y: q.y, z, kijk: Math.atan2(-(q.x - x), -(q.z - z)), vaart: 120 });
  };
  /** rekenen zonder te tekenen */
  window.__vlieg = (tel) => {
    for (let i = 0; i < tel * 30; i++) {
      __md.R.v.tik(1 / 30);
      __md.DK.tik(1 / 30);
    }
  };
  localStorage.setItem('md_kw', beeld ? '"midden"' : '"laag"');
  localStorage.setItem('md_geluid', 'false');
}, BEELD);
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.DK, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// zonder eigen F-35 kom je in de winkel uit
let w = await p.evaluate(async () => {
  const { MI, DK, R, PR } = __md;
  MI.menu();
  document.querySelector('[data-missie=drones] button').click();
  await new Promise((r) => setTimeout(r, 300));
  __frame(2);
  const uit = { v: R.v, aan: DK.W.aan, winkel: !!document.querySelector('dialog[open]') };
  document.querySelector('dialog[open]')?.close();
  PR.verdien(6000);
  PR.koop('f35');
  return uit;
});
assert.ok(!w.v && !w.aan && w.winkel, JSON.stringify(w));

// de missie: je vliegt, met de drones voor je
w = await p.evaluate(async () => {
  const { MI, DK, R } = __md;
  MI.menu();
  document.querySelector('[data-missie=drones] button').click();
  for (let i = 0; i < 300 && !DK.W.aan; i++) await new Promise((r) => setTimeout(r, 100));
  __frame(8);
  return {
    aan: DK.aan,
    soort: R.v?.soort,
    staat: R.v?.staat,
    drones: DK.W.drones.length,
    knop: !document.querySelector('#d_vuur').hidden,
    zin: document.querySelector('#missie').textContent,
    stippen: DK.stippen().length,
  };
});
assert.ok(
  w.aan && w.soort === 'f35' && !w.staat && w.drones === GOLVEN[0].drones && w.knop && w.stippen === 4,
  JSON.stringify(w),
);
assert.match(w.zin, /drone|Golf/);
await foto('1_begin');

// een raket: eerst het doel vast, dan een druk op de knop
const druk = async (aan) => {
  if (!MOB) return p.keyboard[aan ? 'down' : 'up']('KeyB');
  await p.evaluate(
    (soort) => {
      const k = document.querySelector('#d_vuur');
      k.setPointerCapture = () => {};
      k.dispatchEvent(new PointerEvent(soort, { pointerId: 7, bubbles: true }));
    },
    aan ? 'pointerdown' : 'pointerup',
  );
};
w = await p.evaluate(() => {
  __achter(1300);
  __vlieg(1);
  __frame(1);
  const { W } = __md.DK;
  return { vast: W.vast, wapen: W.wapen };
});
assert.deepEqual(w, { vast: true, wapen: 'sidewinder' });
await foto('2_vast');
await druk(true);
await p.evaluate(() => __frame(1));
await druk(false);
w = await p.evaluate(() => {
  __frame(18);
  return { n: __md.DK.W.raketten.length, over: __md.DK.W.over.sidewinder };
});
assert.ok(w.over === 1, JSON.stringify(w));
await foto('3_raket');
w = await p.evaluate(() => {
  const { W } = __md.DK;
  for (let i = 0; i < 200 && !W.neer; i++) __vlieg(1 / 30);
  __frame(3);
  return W.neer;
});
assert.equal(w, 1, 'de raket raakt niet');
await foto('4_raak');

// het kanon: van dichtbij, knop vasthouden
await p.evaluate(() => {
  __achter(260);
  __vlieg(0.3);
});
await druk(true);
w = await p.evaluate(() => {
  const { W } = __md.DK,
    { wapen } = W;
  __frame(6);
  return { wapen, over: W.over.kanon, kogels: W.kogels.length };
});
assert.ok(w.wapen === 'kanon' && w.over < WAPENS.kanon.aantal && w.kogels, JSON.stringify(w));
await foto('5_kanon');
w = await p.evaluate(() => {
  const { W } = __md.DK;
  for (let i = 0; i < 120 && W.neer < 2; i++) __vlieg(1 / 30);
  return W.neer;
});
await druk(false);
assert.equal(w, 2, 'het kanon raakt niet');
assert.equal(await p.evaluate(() => (__frame(1), __md.DK.vuur)), false, 'het kanon blijft schieten');

// de rest, tot en met de beloning
w = await p.evaluate(() => {
  const { DK, PR } = __md,
    { W } = DK,
    was = PR.geld,
    golven = new Set();
  for (let i = 0; i < 200 && !W.klaar; i++) {
    W.vul(); // hier gaat het om de golven, niet om hoe goed er gemikt wordt
    golven.add(W.golf);
    for (const d of W.drones) d.leven = 0;
    if (W.drones.length) {
      __achter(200);
      DK.trekker(true);
    }
    __vlieg(1);
    DK.trekker(false);
  }
  __frame(2);
  return {
    klaar: W.klaar,
    ster: W.sterren,
    golven: golven.size,
    kreeg: PR.geld - was,
    zin: document.querySelector('#melding')?.textContent,
  };
});
assert.ok(w.klaar && w.golven === 3 && w.ster === 3 && w.kreeg >= 600, JSON.stringify(w));

// een gemist schot geeft brand en een boete; wie blust krijgt precies die boete terug, en nooit meer
w = await p.evaluate(async () => {
  const { DK, BL, ZK, PR } = __md,
    uit = {};
  BL.W.rust();
  ZK.W.rust();
  await DK.begin(1);
  DK.op.verdwaald.kans = () => 0;
  const voor = PR.geld;
  DK.inslag({ x: -953.7, z: -999.5, y: 0, raket: true });
  __frame(2);
  uit.boete = voor - PR.geld;
  uit.zin = document.querySelector('#melding')?.textContent;
  uit.brandt = BL.W.brandt;
  for (const v of BL.W.vuur) v.k = 0;
  BL.klaar(3);
  uit.terug = PR.geld - voor;
  uit.zin2 = document.querySelector('#melding')?.textContent;
  // een gewone brand levert daarna weer gewoon loon op
  BL.W.rust();
  BL.brand(2);
  BL.klaar(1);
  uit.loon = PR.geld - voor;
  BL.weg();
  // met een lege beurs kom je niet in de schuld
  PR.staat.geld = 30;
  DK.inslag({ x: -953.7, z: -999.5, y: 0, raket: true });
  uit.leeg = PR.geld;
  BL.klaar(3);
  uit.leegTerug = PR.geld;
  BL.weg();
  return uit;
});
assert.ok(w.boete === BOETE && w.brandt && w.terug === 0 && w.loon > 0, JSON.stringify(w));
assert.match(w.zin, /gemist schot.*Boete: €100/);
assert.match(w.zin2, /boete van €100 terug/);
assert.deepEqual([w.leeg, w.leegTerug], [0, 30]);

// uitstappen stopt de missie
w = await p.evaluate(async () => {
  const { DK, R } = __md;
  await DK.begin(1);
  const aan = DK.W.aan;
  R.klaar?.();
  __frame(2);
  for (let i = 0; i < 27 * 30; i++) DK.tik(1 / 30);
  return { aan, over: !DK.W.aan, knop: document.querySelector('#d_vuur').hidden };
});
assert.deepEqual(w, { aan: true, over: true, knop: true });

// zonder missie: schieten, wisselen, afwerpen, en dan bijladen op het veld
const wapen = async (aan) => {
  if (!MOB) return p.keyboard[aan ? 'down' : 'up']('KeyN');
  await p.evaluate(
    (soort) => {
      const k = document.querySelector('#d_wapen');
      k.setPointerCapture = () => {};
      k.dispatchEvent(new PointerEvent(soort, { pointerId: 8, bubbles: true }));
    },
    aan ? 'pointerdown' : 'pointerup',
  );
};
await p.evaluate(async () => {
  const { DK, R, S, BL, ZK } = __md;
  BL.W.rust();
  ZK.W.rust();
  DK.op.verdwaald.kans = () => 0.99;
  S.zet(-20.5, 6, 0); // hier past het toestel altijd
  await DK.begin(0);
  DK.weg(); // alleen het toestel, geen drones
  DK.W.vul();
  DK.W.kies = null;
  R.v.inLucht({ x: -900, y: 120, z: 900, kijk: 0, vaart: 130 });
  __frame(3);
});
assert.deepEqual(
  await p.evaluate(() => [
    __md.DK.W.aan,
    document.querySelector('#d_vuur').hidden,
    document.querySelector('#d_wapen').hidden,
  ]),
  [false, false, false],
);
await foto('6_vrij');
await wapen(true);
await p.evaluate(() => __frame(1));
await wapen(false);
assert.equal(await p.evaluate(() => __md.DK.W.kies), 'raket');
await druk(true);
await p.evaluate(() => __frame(1));
await druk(false);
w = await p.evaluate(() => ({ aan: __md.DK.W.aan, n: __md.DK.W.raketten.length, stuks: __md.DK.W.stuks }));
assert.deepEqual(w, { aan: false, n: 1, stuks: 5 }, 'B hoort te schieten, niet de missie te beginnen');
// omlaag gemikt: hij slaat in en laat een plek achter
w = await p.evaluate(() => {
  const { DK } = __md,
    q = DK.W.raketten[0],
    { v } = __md.R;
  Object.assign(q, { x: v.x, z: v.z - 260, y: 40, koers: [0, -0.6, -0.8] });
  for (let i = 0; i < 60 && DK.W.raketten.length; i++) __vlieg(1 / 30);
  __frame(3);
  return { n: DK.W.raketten.length, plekken: DK.beeld.plekken.length };
});
assert.deepEqual(w, { n: 0, plekken: 1 });
await foto('7_inslag');
// vasthouden is afwerpen
await wapen(true);
await p.evaluate(() => __vlieg(0.8));
await foto('8_afwerpen');
await p.evaluate(() => __vlieg(0.6));
await wapen(false);
w = await p.evaluate(() => ({ stuks: __md.DK.W.stuks, kies: __md.DK.W.kies, doel: __md.DK.doel?.naam }));
assert.deepEqual(w, { stuks: 0, kies: 'raket', doel: 'BIJLADEN' });
await p.evaluate(() => __frame(3));
await foto('9_heen');
// ergens anders landen vult niets, op het veld wel
w = await p.evaluate(() => {
  const { DK, R, M } = __md,
    { v } = R,
    uit = {};
  v.aantalFlares = 4;
  const zet = (x, z) => {
    v.neerzetten(x, z, 0);
    v.motor = false;
  };
  zet(-20.5, 6);
  __vlieg(8);
  uit.elders = [DK.W.stuks, v.aantalFlares, v.staat];
  // en nu echt: erheen vliegen en landen
  v.inLucht({ x: -1290, y: 60, z: -200, kijk: 0, vaart: 20 });
  v.land(-1300, -262);
  for (let i = 0; i < 60 && !v.staat; i++) __vlieg(1);
  __vlieg(3);
  __frame(2);
  uit.half = [DK.W.stuks, DK.L.deel > 0.4 && DK.L.deel < 0.8];
  return uit;
});
assert.deepEqual(w, { elders: [0, 4, true], half: [0, true] });
await foto('10_laden');
w = await p.evaluate(() => {
  const { DK, R } = __md;
  __vlieg(4);
  __frame(1);
  return {
    stuks: DK.W.stuks,
    flares: R.v.aantalFlares,
    vol: DK.vol,
    zin: document.querySelector('#melding').textContent,
  };
});
assert.ok(w.stuks === 6 && w.flares === 60 && w.vol && /Bijgeladen: 6/.test(w.zin), JSON.stringify(w));
await b.close();
s.stop();
assert.deepEqual(fouten, []);
console.log('drones goed' + (MOB ? ' (telefoon)' : ''));
