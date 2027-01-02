// Bosbranden blussen met de Chinook: slingert, vult en stort de waterzak zoals het hoort, is elke brand te blussen, en kun je in
// het spel vullen, vliegen, lossen en betaald krijgen? Met beeld erachter komen er plaatjes in werk/bosbrand_*.jpg.
//   node test/bosbrand.mjs     MOB=1 node test/bosbrand.mjs     MOB=liggend node test/bosbrand.mjs     node test/bosbrand.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import { Bosbrand, PLASSEN, PLEKKEN } from '../src/bosbrand.js';
import { breedte, KABEL, VULHOOG, Waterzak } from '../src/waterzak.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const MOB = !!process.env.MOB,
  LIG = process.env.MOB === 'liggend',
  BEELD = process.argv.includes('beeld'),
  DT = 1 / 30;
{
  // ---- rekenen ----
  let zaad = 7;
  const kans = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647,
    land = (water) => ({ water, grond: () => 0, kroon: () => 0 }),
    plas = (straal) => land((x, z) => Math.hypot(x, z) < straal),
    droog = land(() => false),
    hangt = (Z, y, tel = 8, x = 0) => {
      const er = [];
      for (let i = 0; i < tel / DT; i++) er.push(...Z.tik(DT, [x, y, 0], y - 0.55));
      return er;
    };
  assert.equal(
    breedte((x) => Math.abs(x) < 1, 0, 0),
    0,
  );
  assert.equal(
    breedte((x) => Math.abs(x) < 4, 0, 0),
    3.4,
  );
  assert.equal(
    breedte(() => true, 0, 0),
    7,
  );
  // hij rolt uit in de lucht, hangt recht en onder zijn haak, en gaat weer naar binnen als je landt
  let Z = new Waterzak(droog, kans);
  hangt(Z, 2);
  assert.ok(!Z.hangt, 'de zak hangt al buiten op de grond');
  hangt(Z, 40, 20);
  assert.ok(
    Math.abs(Z.p[1] - (40 - KABEL)) < 0.05 && Math.hypot(Z.p[0], Z.p[2]) < 0.05,
    'de zak hangt niet stil: ' + Z.p,
  );
  // bij optrekken blijft hij achter, na het remmen zwaait hij door, en daarna komt hij tot rust; de kabel rekt nooit
  let x = 0,
    v = 0,
    voor = 0,
    achter = 0;
  for (let i = 0; i < 60 / DT; i++) {
    const tijd = i * DT;
    v = tijd < 6 ? v + 4 * DT : tijd < 12 ? v : Math.max(0, v - 4 * DT);
    x += v * DT;
    Z.tik(DT, [x, 40, 0], 39);
    const d = Math.hypot(Z.p[0] - x, Z.p[1] - 40, Z.p[2]);
    assert.ok(d < KABEL + 0.02, 'de kabel rekt: ' + d);
    achter = Math.min(achter, Z.p[0] - x);
    if (tijd > 12) voor = Math.max(voor, Z.p[0] - x);
  }
  assert.ok(achter < -2 && voor > 2, `hij slingert niet: ${achter} ${voor}`);
  assert.ok(Math.abs(Z.p[0] - x) < 0.6, 'hij blijft slingeren');
  hangt(Z, 2, 4, x);
  assert.ok(!Z.hangt);
  // vullen: laag boven een brede plas, niet te hoog, niet boven land, niet in een smalle sloot en niet in volle vaart
  const vol = (L, y, tel = 14) => {
    const zak = new Waterzak(L, kans);
    hangt(zak, y, tel);
    return zak;
  };
  Z = vol(plas(14), VULHOOG - 1);
  assert.equal(Z.vol, 1, 'de zak loopt niet vol');
  assert.ok(vol(plas(14), VULHOOG - 1, 5).vol < 0.9, 'de zak is meteen vol');
  assert.equal(vol(plas(14), KABEL + 3).vol, 0, 'hij vult zonder het water te raken');
  assert.equal(vol(droog, VULHOOG - 1).vol, 0, 'hij vult op het land');
  assert.equal(
    vol(
      land((a) => Math.abs(a) < 1.5),
      VULHOOG - 1,
    ).vol,
    0,
    'hij vult in een smal slootje',
  );
  const breed = vol(
    land((a) => Math.abs(a) < 4),
    VULHOOG - 1,
    8,
  ).vol;
  assert.ok(breed > 0.3 && breed < 1, 'een brede sloot vult langzamer: ' + breed);
  const vlug = new Waterzak(
    land(() => true),
    kans,
  );
  hangt(vlug, 30, 5);
  for (let i = 0; i < 300; i++) vlug.tik(DT, [i * 0.5, 9.5, 0], 9);
  assert.ok(vlug.vol < 0.1, 'hij vult op volle vaart: ' + vlug.vol);
  // lossen: alles eruit, en de klep valt vanzelf dicht
  hangt(Z, 35, 6);
  assert.ok(Z.klep() && Z.open);
  const er = hangt(Z, 35, 12),
    liter = er.filter((e) => e[0] === 'neer').reduce((s, e) => s + e[3], 0);
  assert.ok(er.some((e) => e[0] === 'leeg') && !Z.open && !Z.vol && !Z.water.length);
  assert.ok(liter > 5000 && liter < 7500, 'er komt ' + liter + ' liter aan');
  assert.ok(!Z.klep(), 'een lege zak kan niet open');

  // elke brand gaat met een paar ladingen uit, en vanzelf nooit
  const W = new Bosbrand(kans);
  let was = null;
  for (let i = 0; i < 100; i++) {
    const p = W.steekAan({ x: 0, z: 0 });
    assert.notEqual(p, was, 'twee keer achter elkaar op dezelfde plek');
    was = p;
  }
  for (let i = 0; i < 6000; i++) assert.ok(!W.tik(0.1).some((w) => w[0] === 'klaar'));
  assert.ok(W.roet > 0.9 && W.vuur.slice(0, 18).every((f) => f.k > 0.95), 'het vuur groeit niet');
  assert.equal(W.vuur.length, 30, 'het vuur hoort uit te breiden tot de grens');
  for (const nr of PLEKKEN.keys()) {
    W.steekAan(null, nr);
    const p = W.plas();
    assert.ok(PLASSEN.includes(p) && W.ver(p.x, p.z) < 1100, 'geen water in de buurt van brand ' + nr);
    let n = 0;
    for (; W.branden && n < 12; n++) {
      const zak = new Waterzak(droog, kans),
        f = W.vuur.reduce((a, b) => (b.k > a.k ? b : a));
      let X = f.x - 8 * 9.4;
      const stuk = (tel) => {
        for (let i = 0; i < tel / DT; i++) {
          X += 8 * DT;
          for (const e of zak.tik(DT, [X, 42, f.z], 41)) if (e[0] === 'neer') W.nat(e[1], e[2], e[3]);
          W.tik(DT);
        }
      };
      stuk(8);
      zak.vol = 1;
      zak.klep();
      stuk(8);
      for (let i = 0; i < 40; i++) W.tik(1);
    }
    assert.ok(!W.branden, `brand ${nr} gaat niet uit`);
    assert.ok(n >= 3 && n <= 9, `brand ${nr}: ${n} ladingen`);
  }
  // snel of laat: een ronde duurt een kleine twee minuten. Laat komen kost meer ladingen, maar het blijft te doen
  const ronden = (laat, nr) => {
    W.steekAan(null, nr);
    for (let i = 0; i < laat * 10; i++) W.tik(0.1);
    const begin = W.vuur.length;
    let n = 0;
    for (; W.branden && n < 30; n++) {
      const f = W.vuur.reduce((a, b) => (b.k > a.k ? b : a));
      for (let q = 0; q < 60; q++) W.nat(f.x + (q / 60 - 0.5) * 16 + (kans() - 0.5) * 3, f.z + (kans() - 0.5) * 5, 105);
      for (let i = 0; i < 1000 && W.branden; i++) W.tik(0.1);
    }
    return [begin, n];
  };
  let [snel, laat] = [0, 0];
  for (const nr of PLEKKEN.keys()) {
    const [a, n] = ronden(50, nr),
      [c, m] = ronden(700, nr);
    assert.ok(a === 18 && c === 30, `brand ${nr}: ${a} ${c}`);
    assert.ok(n < 16 && m < 20, `brand ${nr} is niet meer uit te krijgen: ${n} ${m}`);
    snel += n;
    laat += m;
  }
  assert.ok(laat > snel * 1.2, `laat komen hoort lastiger te zijn: ${snel} ${laat}`);
  // buiten het bos komt het vuur niet
  const kaal = new Bosbrand(kans, { bos: () => false });
  kaal.steekAan(null, 0);
  for (let i = 0; i < 6000; i++) kaal.tik(0.1);
  assert.equal(kaal.vuur.length, 18);
  // hoe sneller, hoe meer sterren
  W.steekAan(null, 0);
  assert.equal(W.sterren, 3);
  W.tijd = W.ruim + 1;
  assert.equal(W.sterren, 2);
  W.tijd = W.ruim * 1.7 + 1;
  assert.equal(W.sterren, 1);
  const los = new Waterzak(droog, kans);
  for (let i = 0; i < 200; i++) los.tik(DT, [0, 62, 0], 62);
  los.vol = 1;
  assert.ok(los.ontkoppel() && !los.hangt && !los.klep());
  const y = los.p[1];
  for (let i = 0; i < 30; i++) los.tik(DT, [i, 62, 0], 62);
  assert.ok(los.p[1] < y - 4 && Math.abs(los.p[0]) < 0.5);
  for (let i = 0; i < 300; i++) los.tik(DT, [80, 62, 0], 62);
  assert.equal(los.uit, 0);
  los.koppel();
  for (let i = 0; i < 120; i++) los.tik(DT, [80, 62, 0], 62);
  assert.ok(los.hangt && los.vol === 0);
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
      path: path.join(WERK, `bosbrand_${LIG ? 'lig_' : MOB ? 'mob_' : ''}${naam}.jpg`),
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
  /** rekenen zonder te tekenen: de Chinook en de brand een aantal tellen verder */
  window.__vlieg = (tel) => {
    const { R, ZK } = __md;
    for (let i = 0; i < tel * 30; i++) {
      R.v.tik(1 / 30);
      ZK.tik(1 / 30);
    }
  };
  /** meteen stil boven deze plek, met de zak recht eronder */
  window.__hang = (x, z, y) => {
    const { v } = __md.R;
    v.inLucht({ x, y, z, kijk: v.kijk, vaart: 0 });
    v.in.h = 0;
  };
  localStorage.setItem('md_kw', beeld ? '"midden"' : '"laag"');
  localStorage.setItem('md_geluid', 'false');
}, BEELD);
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.ZK, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// zonder eigen Chinook kom je in de winkel uit, en niet in de lucht
let w = await p.evaluate(async () => {
  const { MI, ZK, R, PR } = __md;
  MI.menu();
  document.querySelector('[data-missie=bosbrand] button').click();
  await new Promise((r) => setTimeout(r, 300));
  __frame(2);
  const uit = {
    v: R.v,
    wacht: R.wacht,
    brandt: ZK.W.brandt,
    winkel: !!document.querySelector('dialog[open]'),
    zin: document.querySelector('#missie span').textContent,
  };
  document.querySelector('dialog[open]')?.close();
  PR.verdien(3000);
  PR.koop('chinook');
  return uit;
});
assert.ok(!w.v && !w.wacht && !w.brandt && w.winkel, JSON.stringify(w));
assert.match(w.zin, /100 meter/, 'de missie waar je mee bezig was hoort te blijven staan');

// de missie: je hangt in de Chinook in de lucht
w = await p.evaluate(async () => {
  const { MI, ZK, R, PR } = __md;
  MI.menu();
  document.querySelector('[data-missie=bosbrand] button').click();
  for (let i = 0; i < 600 && !ZK.W.brandt; i++) {
    __frame(1); // het spel loopt gewoon door terwijl hij laadt
    await new Promise((r) => setTimeout(r, 30));
  }
  await new Promise((r) => setTimeout(r, 200));
  __frame(3);
  return {
    v: R.v?.soort,
    eigen: PR.eigen('chinook'),
    lucht: !R.v?.staat,
    y: R.v?.pos.y,
    zin: document.querySelector('#missie span').textContent,
    vak: !document.querySelector('#m_zakvak').hidden,
    knop: !document.querySelector('#d_zak').hidden,
    stippen: ZK.stippen().map((q) => q[2]),
    geld: PR.geld,
  };
});
assert.ok(w.v === 'chinook' && w.eigen && w.lucht && w.y > 40 && w.vak && w.knop, JSON.stringify(w));
assert.deepEqual(w.stippen, ['water', 'vuur']);
assert.match(w.zin, /water/);
const { geld } = w;

// elke brand ligt in echt bos op het land, elke plas is breed genoeg en heeft ruimte voor de rotoren
const fout = await p.evaluate(
  ([vuur, plas]) => {
    const { ZK, M } = __md,
      uit = [];
    for (const q of vuur) {
      if (!M.opLand(q.x, q.z, 30)) uit.push(['buiten', q]);
      for (let i = 0; i < 12; i++) {
        const X = q.x + Math.cos(i) * 30,
          Z = q.z + Math.sin(i) * 30;
        if (M.dakhoogte(X, Z) > 1) uit.push(['huis', q]);
      }
      const s = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => {
        const k = M.buiten.stof(q.x + Math.cos(i) * 12, q.z + Math.sin(i) * 12) >> 4;
        return k === 11 || k === 12;
      }).length;
      if (s < 7) uit.push(['geen bos', q, s]);
    }
    for (const q of plas) if (!ZK.Z.land.water(q.x, q.z)) uit.push(['droog', q]);
    // een geploegde akker is geen water
    if (ZK.Z.land.water(82, 335)) uit.push(['akker']);
    return uit;
  },
  [PLEKKEN, PLASSEN],
);
assert.deepEqual(fout, []);

// in het echte bos breidt elke brand uit, met een melding, en alleen in het bos
w = await p.evaluate((n) => {
  const { ZK, M } = __md,
    uit = [];
  for (let nr = 0; nr < n; nr++) {
    ZK.brand(nr);
    for (let i = 0; i < 7000; i++) for (const [wat, q] of ZK.W.tik(0.1)) if (wat === 'groter' && !nr) ZK.groter(q);
    const { vuur } = ZK.W;
    uit.push([
      vuur.length,
      vuur.slice(18).filter((f) => M.dakhoogte(f.x, f.z) || [1, 9].includes(M.bodem(f.x, f.z))).length,
    ]);
  }
  return uit;
}, PLEKKEN.length);
assert.ok(
  w.every(([n, fout]) => n > 22 && n <= 30 && !fout),
  JSON.stringify(w),
);

// naar een vaste brand; eerst vullen
w = await p.evaluate(async () => {
  const { ZK, M, R } = __md;
  ZK.brand(1);
  const q = ZK.W.plas();
  __hang(q.x, q.z, 40);
  // de bomen rond de plas en de brand moeten er zijn
  for (let i = 0; i < 6; i++) {
    __frame(1);
    await new Promise((r) => setTimeout(r, 400));
  }
  const hoog = ZK.stap().zin;
  __hang(q.x, q.z, 9);
  __vlieg(3);
  const half = [ZK.Z.vol, ZK.stap().zin, Math.hypot(R.v.x - q.x, R.v.z - q.z), R.v.pos.y];
  __frame(3);
  return { hoog, half, kop: M.hoogte(q.x, q.z) };
});
assert.match(w.hoog, /zak tot 9 meter/);
assert.ok(w.half[0] > 0.02 && w.half[0] < 1 && /Blijf hangen/.test(w.half[1]), JSON.stringify(w));
assert.ok(w.half[2] < 4, 'je wordt van de plas geduwd: ' + JSON.stringify(w));
await foto('vullen');
// op een telefoon, staand en liggend: de knop, de meter en het kaartje liggen niet over elkaar
const vrij = () =>
  p.evaluate(() => {
    const L = ['#d_zak', '#d_op', '#d_neer', '#d_spring', '#meter', '#mini', '#missie', '#rijhulp']
        .map((q) => [q, document.querySelector(q).getBoundingClientRect()])
        .filter(([, r]) => r.width),
      uit = L.filter(([, r]) => r.left < 0 || r.right > innerWidth || r.bottom > innerHeight).map(
        ([q]) => q + ' eruit',
      );
    L.forEach(([q, a], i) =>
      L.slice(0, i).forEach(([o, c]) => {
        if (a.right > c.left + 1 && a.left < c.right - 1 && a.bottom > c.top + 1 && a.top < c.bottom - 1)
          uit.push(q + ' over ' + o);
      }),
    );
    return uit;
  });
if (MOB) assert.deepEqual(await vrij(), []);
w = await p.evaluate(() => {
  const { ZK } = __md;
  __vlieg(12);
  __frame(2);
  return {
    vol: ZK.Z.vol,
    zin: ZK.stap().zin,
    meter: document.querySelector('#m_zakvak').textContent,
    traag: __md.R.v.last,
  };
});
assert.ok(w.vol === 1 && w.traag === 1, JSON.stringify(w));
assert.match(w.zin, /Vlieg naar de rook. Je hebt 100% water/);
assert.match(w.meter, /100%\s*7\.500 liter/);

// boven het vuur: B, of de druppel, en het water valt op de brand
w = await p.evaluate(async () => {
  const { ZK, M, R } = __md,
    { W } = ZK;
  __hang(W.plek.x, W.plek.z + 6, 42);
  R.v.kijk = 0.4;
  for (let i = 0; i < 5; i++) {
    __frame(1);
    await new Promise((r) => setTimeout(r, 400));
  }
  __vlieg(12);
  __frame(2);
  return { kruin: M.hoogte(W.plek.x, W.plek.z), top: Math.max(...ZK.beeld.kronen), zin: ZK.stap().zin, k: W.kracht };
});
assert.ok(w.top > 5, 'er staan geen bomen bij de brand: ' + JSON.stringify(w));
assert.match(w.zin, MOB ? /Tik op de druppel/ : /Druk op B/);
const kracht = w.k;
await foto('brand');
if (MOB) await p.evaluate(() => document.querySelector('#d_zak').click());
else await p.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB', key: 'b' })));
w = await p.evaluate(() => {
  const { ZK } = __md;
  __vlieg(1.6);
  __frame(2);
  return { open: ZK.Z.open, water: ZK.Z.water.length, zin: ZK.stap().zin };
});
assert.ok(w.open && w.water > 40 && w.zin === 'Het water valt!', JSON.stringify(w));
await foto('lossen');
w = await p.evaluate(() => {
  const { ZK } = __md;
  __vlieg(8);
  __frame(1);
  return { vol: ZK.Z.vol, k: ZK.W.kracht, open: ZK.Z.open };
});
assert.ok(!w.vol && !w.open && w.k < kracht * 0.85, JSON.stringify([w, kracht]));

// zo vaak als nodig: vullen en lossen tot het uit is
w = await p.evaluate(() => {
  const { ZK, R, PR } = __md,
    { W, Z } = ZK;
  let n = 0;
  for (; W.branden && n < 10; n++) {
    const f = W.vuur.reduce((a, c) => (c.k > a.k ? c : a)),
      q = W.plas();
    __hang(q.x, q.z, 9);
    __vlieg(16);
    if (Z.vol < 1) return { fout: 'niet vol', n, vol: Z.vol };
    __hang(f.x, f.z, 40);
    __vlieg(5);
    ZK.los();
    __vlieg(8);
  }
  __frame(2);
  return {
    n,
    klaar: W.klaar,
    geld: PR.geld,
    tekst: document.querySelector('#melding').textContent,
    vaker: PR.voltooid('bosbrand'),
    v: R.v?.soort,
  };
});
assert.ok(w.klaar && w.vaker && w.n >= 2 && w.v === 'chinook', JSON.stringify(w));
assert.equal(w.geld - geld, w.klaar * 150 + 150);
assert.match(w.tekst, /De bosbrand is uit!/);
await foto('klaar');

// het is je eigen Chinook, dus je vliegt gewoon door; zonder brand hangt er geen zak
w = await p.evaluate(() => {
  const { ZK, R } = __md;
  __vlieg(30);
  __frame(2);
  const uit = { vliegt: R.v?.soort === 'chinook' && !R.v.landt && !R.uit, zak: ZK.Z.hangt };
  R.v.neerzetten(R.v.x, R.v.z, 0);
  R.klaar();
  __frame(2);
  return { ...uit, vak: document.querySelector('#m_zakvak').hidden, v: R.v };
});
assert.ok(w.vliegt && !w.zak && w.vak && !w.v, JSON.stringify(w));
// en ver weg wordt de zwarte plek opgeruimd
w = await p.evaluate(() => {
  const { ZK, S } = __md;
  S.zet(-600, 100, 0);
  __frame(2);
  return { plek: ZK.W.plek, stippen: ZK.stippen().length };
});
assert.ok(!w.plek && !w.stippen, JSON.stringify(w));
assert.deepEqual(fouten, []);
console.log('bosbrand goed');
await b.close();
s.stop();
