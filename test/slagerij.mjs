// Loopt als bezoeker bij 1906 naar binnen, maakt een keer ossenworst en een keer paté, en loopt weer naar buiten. Rekent eerst na
// of je overal bij kunt, wat je verdient en of er buiten niets in de weg staat.
//   node test/slagerij.mjs            laptop
//   MOB=1 node test/slagerij.mjs      telefoon, liggend; MOB=2 staand
//   REKEN=1 node test/slagerij.mjs    alleen het rekenwerk
// Met beeld erachter komen er plaatjes in werk/slagerij_*.jpg.
import path from 'path';
import assert from 'node:assert/strict';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { dorp, json } from './dorp.mjs';
import { LAND, NOORD, Vlakte, WEST } from '../src/buiten.js';
import { FABRIEK } from '../src/ingangen.js';
import {
  AANTAL,
  CEL,
  DEUR,
  KIJK,
  KRUIDEN,
  LOON,
  MAAT,
  naarDorp,
  naarHal,
  PLEK,
  POT,
  potL,
  PRODUCTEN,
  SLUIS,
  Slagerij,
  SPUL,
  STAPTAL,
  stoepVast,
} from '../src/slagerij.js';

/** kijkrichting vanaf een plek naar een punt in de hal */
const kijkNaar = (l, r, [a, b]) => {
    const [x0, z0] = naarDorp(l, r),
      [x1, z1] = naarDorp(a, b);
    return Math.atan2(x0 - x1, z0 - z1);
  },
  sta = (l, r, naar = [l + 1, r]) => {
    const [x, z] = naarDorp(l, r);
    return { x, z, vx: 0, vz: 0, kijk: kijkNaar(l, r, naar) };
  },
  /** waar je staat en waar je naar kijkt, bij elke stap van het werk */
  HIER = {
    jas: () => [1.5, -1.6, [1.6, -3]],
    was: () => [1.7, 1.8, [1.7, 3]],
    kies: (K, p) => [4.45, 2.2, [5.2, p ? 2.6 : 1.8]],
    krat: (K) => [6.9, -1.4, [K.product.vlees === 'rund' ? 4.8 : 9, -1.5]],
    molen: () => [10.3, 0, [10.3, -2]],
    bak: () => [10.3, 0, [10.3, -2]],
    stort: () => [13.4, 0.3, [13.4, -2]],
    kruid: (K) => [13.4, 0.3, [potL(KRUIDEN.indexOf(K.product.kruiden.find((k) => !K.in.includes(k)))), POT.r]],
    start: () => [13.4, 0.3, [13.4, -2]],
    mengt: () => [13.4, 0.3, [13.4, -2]],
    bak2: () => [13.4, 0.3, [13.4, -2]],
    vuller: () => [13.5, 4.2, [14.7, 3.6]],
    vul: () => [13.5, 4.4, [14.8, 4.4]],
    vult: () => [13.5, 4.4, [14.8, 4.4]],
    rek: () => [13.5, 4.4, [14.8, 4.4]],
    hang: () => [14.4, 8.4, [14.5, 10]],
    rookt: () => [14.4, 8.4, [14.5, 10]],
    snij: () => [9.6, 9.2, [10, 10.6]],
    sluit: () => [8.8, 9.2, [8.6, 10.6]],
    doos: () => [8.8, 9.2, [8.2, 10.6]],
    zet: () => [3.9, 6.85, [2, 6.85]],
  },
  /** wanneer je op stop drukt */
  RAAK = (K) => K.meter > (K.groen[0] + K.groen[1]) / 2;

// ---- rekenen, zonder browser ----
{
  const [l, r] = naarHal(...naarDorp(7, -1));
  assert.ok(Math.hypot(l - 7, r + 1) < 1e-6);
  assert.ok(Math.abs(-Math.sin(KIJK) - DEUR.u[0]) < 1e-6);
  const K = new Slagerij();
  K.binnen = true;
  for (const [n, [a, b, c, d]] of Object.entries(SPUL)) assert.ok(K.vastIn((a + b) / 2, (c + d) / 2), n);
  /** waar je kunt komen vanaf de voordeur */
  const vak = 0.15,
    bereik = () => {
      const gezien = new Set(),
        rij = [[0.9, 0]];
      while (rij.length) {
        const [a, b] = rij.pop(),
          s = `${Math.round(a / vak)},${Math.round(b / vak)}`;
        if (gezien.has(s) || a < 0.3 || K.vastIn(a, b)) continue;
        gezien.add(s);
        rij.push([a + vak, b], [a - vak, b], [a, b + vak], [a, b - vak]);
      }
      return (q) => {
        const [a, b, ver] = q;
        return [...gezien].some((s) => {
          const [i, j] = s.split(',').map((e) => e * vak);
          return Math.hypot(i - a, j - b) < ver - 0.3;
        });
      };
    };
  // met een vuile jas kom je niet verder dan de sluis
  let kan = bereik();
  assert.ok(
    kan(PLEK.jas) && kan(PLEK.was) && !kan(PLEK.scherm) && !kan(PLEK.pallet),
    'de schuifdeur houdt je niet tegen',
  );
  K.schoon = true;
  for (let i = 0; i < 90; i++) K.tik(1 / 60, sta(1, 0));
  K.opnieuw();
  kan = bereik();
  for (const n in PLEK) assert.ok(kan(PLEK[n]), `je kunt niet bij: ${n}`);
  assert.ok(
    !K.vastIn((CEL.deur[0] + CEL.deur[1]) / 2, CEL.voor) && !K.vastIn(SLUIS.diep, (SLUIS.deur[0] + SLUIS.deur[1]) / 2),
  );

  // twee keer een heel product, een keer foutloos en een keer slordig
  const maak = (K, p, slordig) => {
    let uit = null,
      tijd = 0,
      stil = 0,
      stap = 0;
    const s = sta(1, 0);
    while (!uit && tijd < 400) {
      const hier = HIER[K.fase]?.(K, p);
      if (hier) Object.assign(s, sta(...hier));
      assert.ok(!hier || !K.vastIn(hier[0], hier[1]), 'je staat ergens in: ' + K.fase);
      assert.ok(K.stap >= stap, 'terug in de tijd');
      stap = K.stap;
      const loopt = ['mengt', 'vult', 'rookt'].includes(K.fase);
      if (hier && (loopt ? (slordig ? K.meter > 0.05 : RAAK(K)) : tijd - stil > 0.3)) {
        if (slordig && K.fase === 'kruid') Object.assign(s, sta(13.4, 0.3, [potL(3), POT.r])); // kruidnagel hoort nergens in
        const w = K.doe(s);
        if (w) stil = tijd;
        if (w?.[0] === 'fout') (Object.assign(s, sta(...hier)), (slordig = K.mis < 3 ? slordig : 'klaar'));
        if (w?.[0] === 'fout' && K.mis > 2) while (K.fase === 'kruid') K.doe(sta(...HIER.kruid(K)));
        if (w?.[0] === 'zet') uit = w;
      }
      K.tik(1 / 60, s);
      tijd += 1 / 60;
    }
    return [uit, tijd];
  };
  for (const [i, p] of PRODUCTEN.entries()) {
    const [vast, per] = p.loon,
      [goed, tijd] = maak(K, i);
    assert.deepEqual(goed, ['zet', i, 4, vast + 4 * per, true]);
    assert.ok(tijd > 30 && tijd < 90, `${p.id} duurt ${tijd.toFixed(0)} tellen`);
    assert.equal(K.fase, 'kies', 'na het werk kun je meteen opnieuw kiezen');
    const [slecht] = maak(K, i, true);
    assert.deepEqual(slecht, ['zet', i, 0, vast, false], 'slordig werk levert het vaste bedrag op');
    console.log(p.id, '€' + slecht[3], 'tot €' + goed[3], 'in', tijd.toFixed(0), 'tellen zonder lopen');
  }
  assert.deepEqual(LOON, [60, 180]);
  assert.deepEqual([K.best, K.klaar], [[4, 4], 4]);
  // het verkeerde vlees blijft staan
  K.doe(sta(...HIER.kies(K, 0)));
  assert.deepEqual(K.doe(sta(6.9, -1.4, [9, -1.5])), ['verkeerd', 'varken']);
  assert.equal(K.fase, 'krat');
  assert.equal(AANTAL, 3);

  // buiten: het pad naar de deur is vrij, en je botst tegen wat er op de stoep staat
  const M = dorp();
  M.buiten = new Vlakte(
    WEST,
    NOORD,
    LAND,
    await M.L.bin('buiten_grond.bin'),
    new Uint8Array(1024 * 1024),
    new Uint8Array(await M.L.bin('buiten_soort.bin')),
  );
  M.muurBij = stoepVast;
  for (let l = -8; l < -0.5; l += 0.25)
    for (const r of [-0.3, 0, 0.3]) assert.ok(!M.vast(...naarDorp(l, r), 0), `buiten vast op ${l}, ${r}`);
  assert.ok(M.vast(...naarDorp(0.6, 0), 0), 'de gevel houdt je niet tegen');
  assert.ok(
    M.vast(...naarDorp(-0.55, 1.55), 0) && M.vast(...naarDorp(-0.84, 12.8), 0),
    'je loopt door de spullen op de stoep',
  );
  assert.ok(!M.vast(FABRIEK.x, -FABRIEK.y, 0), 'je springt midden in iets');
  assert.ok(json('slagerij.json').delen.length === 1);
  assert.ok(MAAT.diep === 16 && STAPTAL === 9);
}
console.log('rekenen goed');
if (process.env.REKEN) process.exit(0);

// ---- als bezoeker ----
const mob = +process.env.MOB || 0,
  metBeeld = process.argv.includes('beeld'),
  s = await server(),
  b = await browser(),
  p = await (
    await b.newContext(
      mob
        ? {
            viewport: mob > 1 ? { width: 390, height: 844 } : { width: 844, height: 390 },
            isMobile: true,
            hasTouch: true,
          }
        : { viewport: { width: 1280, height: 720 } },
    )
  ).newPage(),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => /THREE.*(Shader|Program)|ERROR:/.test(m.text()) && fouten.push(m.text().slice(0, 900)));
luister(p);
await p.addInitScript(() => {
  window.requestAnimationFrame = (f) => {
    window.__f = f;
    return 1;
  };
  window.__stap = (n, blind) => {
    const { M } = window.__md,
      teken = M.teken;
    if (blind) M.teken = () => {};
    window.__t ??= performance.now() + 1e4;
    for (let i = 0; i < n; i++) window.__f?.((window.__t += 1000 / 60));
    M.teken = teken;
  };
  try {
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem('md_geluid', 'true');
  } catch {}
});
const stap = (n, blind = true) => p.evaluate(([n, b]) => __stap(n, b), [n, blind]),
  foto = async (n) => {
    // ook zonder foto's een keer tekenen: zo valt een kapotte shader op
    await stap(metBeeld ? 10 : 1, false);
    if (!metBeeld) return;
    await p.evaluate(() => __md.M.R.getContext().finish());
    const naam = path.join(WERK, `slagerij_${['', 'mob_', 'staand_'][mob]}${n}.jpg`);
    await p.screenshot({ path: naam, quality: 90, type: 'jpeg', timeout: 120000 });
  },
  zet = (l, r, naar, h = -0.12) =>
    p.evaluate(
      ([x, z, k, h]) => {
        __md.S.zet(x, z, k);
        __md.S.hoogte = h;
      },
      [...naarDorp(l, r), kijkNaar(l, r, naar), h],
    ),
  loop = async (n) => {
    await p.evaluate(() => (__md.S.t.v = 1));
    await stap(n);
    await p.evaluate(() => (__md.S.t.v = 0));
  },
  lees = () =>
    p.evaluate(() => {
      const K = __md.SL.K,
        toon = (q) => {
          const e = document.querySelector(q);
          return e.hidden ? null : e.textContent.trim();
        };
      return {
        binnen: __md.SL.binnen,
        zaal: !!__md.M.zaal,
        fase: K.fase,
        meter: K.meter,
        groen: K.groen,
        in: [...K.in],
        best: [...K.best],
        geld: __md.PR.geld,
        x: __md.S.x,
        z: __md.S.z,
        knop: toon('#k_slagerij')?.replace(/\s*E$/, ''),
        balk: toon('#werkmeter'),
        kaartje: toon('#missie'),
        meld: document.querySelector('#melding').textContent,
      };
    }),
  druk = async () => {
    await (mob ? p.tap('#k_slagerij') : p.keyboard.press('e'));
    await stap(1);
  };
/** niets valt over elkaar en alles past op het scherm */
const past = async (waar) => {
  const mis = await p.evaluate(() => {
    const V = ['#k_slagerij', '#werkmeter', '#missie', '#saldi', '#mini', '#k_alles', '#taken', '#knoppen']
      .map((k) => [k, document.querySelector(k)])
      .filter(([, e]) => e && !e.hidden && e.offsetWidth && getComputedStyle(e).visibility !== 'hidden')
      .map(([k, e]) => [k, e.getBoundingClientRect()]);
    const uit = V.filter(
      ([, r]) => r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1,
    ).map(([k]) => k + ' valt van het scherm');
    for (const [i, [k, a]] of V.entries())
      for (const [q, c] of V.slice(i + 1))
        if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1)
          uit.push(k + ' ligt over ' + q);
    return uit;
  });
  assert.deepEqual(mis, [], waar);
};
const [bx, bz] = naarDorp(-6, 0);
await p.goto(`${s.url}#${bx.toFixed(0)},${(-bz).toFixed(0)},21`);
await p.waitForFunction(() => window.__md, null, { timeout: 60000, polling: 100 });
await (mob ? p.tap('#loop') : p.click('#loop'));
await p.waitForTimeout(260);
await stap(2, false);
if (mob === 2) await p.tap('#draai button');
await p.waitForFunction(() => (__stap(1, true), __md.SL && __md.M.buitenKlaar), null, {
  timeout: 240000,
  polling: 100,
});
await zet(-5.5, 0, [0, 0], 0);
await stap(5);
await foto('buiten');
await zet(-2.6, 0, [0, 0], 0);
await loop(75);
let q = await lees();
assert.ok(q.binnen && q.zaal, 'je komt niet binnen');
assert.match(q.meld, /Welkom bij 1906/);
await stap(40);
assert.match((await lees()).kaartje, /schone jas/, 'het kaartje zegt niet wat je moet doen');
await foto('binnen');
// de mensen komen er later bij
await p.waitForFunction(() => (__stap(1, true), __md.SL.beeld?.collega), null, { timeout: 60000, polling: 100 });

/** een heel product, met de knop zoals een bezoeker */
const maak = async (i) => {
  const W = new Slagerij();
  W.p = i;
  let gezien = new Set();
  for (let n = 0; n < 200; n++) {
    q = await lees();
    if (q.fase === 'kies' && gezien.has('zet')) return;
    const hier = HIER[q.fase]?.(Object.assign(W, { in: q.in }), i);
    if (!hier) {
      await stap(30);
      continue;
    }
    await zet(...hier);
    await stap(2);
    if (!gezien.has(q.fase)) {
      gezien.add(q.fase);
      await past(q.fase);
      await foto(PRODUCTEN[i].id + '_' + q.fase);
    }
    q = await lees();
    const loopt = ['mengt', 'vult', 'rookt'].includes(q.fase);
    if (q.fase === 'stort' || q.fase === 'start') assert.match(q.knop, /Tumbler/);
    if (q.fase === 'mengt') assert.match(q.balk, /Tumbler/);
    assert.equal(!!q.balk, loopt, 'de meter hoort alleen te staan als er iets loopt: ' + q.fase);
    if (loopt) {
      // wachten tot de wijzer in het groen staat
      for (let k = 0; k < 90 && q.meter < q.groen[0] + 0.05; k++) {
        await stap(q.meter < q.groen[0] - 0.15 ? 16 : 3);
        q = await lees();
      }
      assert.ok(q.meter < q.groen[1], 'de wijzer gaat te snel');
    }
    assert.ok(q.knop, 'geen knop bij ' + q.fase);
    await druk();
    if (q.fase !== 'vul' || gezien.has('blik')) continue;
    // je draait vanzelf naar de worst die groeit, tot je zelf rondkijkt
    gezien.add('blik');
    const kijkt = () => p.evaluate(() => [__md.S.kijk, __md.S.hoogte]);
    await stap(50);
    const [k, h] = await kijkt();
    await foto(PRODUCTEN[i].id + '_blik');
    assert.ok(Math.abs(k - kijkNaar(hier[0], hier[1], [14.75, 4.35])) < 0.05 && h < -0.35, 'je kijkt niet mee');
    await p.evaluate(() => (__md.S.kijk += 0.4));
    await stap(8);
    assert.ok(Math.abs((await kijkt())[0] - k - 0.4) < 0.01, 'zelf rondkijken gaat niet voor');
  }
  assert.fail('het werk komt niet af: ' + JSON.stringify(q));
};
let geld = q.geld;
for (const [i, pr] of PRODUCTEN.entries()) {
  await maak(i);
  q = await lees();
  const loon = pr.loon[0] + 4 * pr.loon[1];
  assert.equal(q.geld - geld, loon, 'het loon klopt niet');
  assert.equal(await p.evaluate(() => __md.PR.stand.charcuterie), i + 1);
  assert.equal(q.best[i], 4);
  assert.match(q.meld, /5 van de 5 sterren/);
  geld = q.geld;
}
assert.deepEqual(JSON.parse(await p.evaluate(() => localStorage.getItem('md_slagerij'))), [4, 4]);
// weglopen met een half product, zelf naar buiten
await zet(...HIER.kies(null, 0));
await stap(2);
await druk();
await zet(1.6, 0, [0, 0], 0);
await loop(110);
q = await lees();
assert.ok(!q.binnen && !q.zaal && !q.knop && !q.balk && naarHal(q.x, q.z)[0] < -1, 'je komt niet buiten');
assert.match(q.meld, /weggelopen/);
// weer naar binnen, nu met de knop bij het laadperron, en dan met de kaart weg
await zet(-3, 3, [0, 0], 0);
await stap(12);
await (mob ? p.tap('#vracht') : p.keyboard.press('e'));
await stap(2);
await (mob ? p.tap('#naar_binnen') : p.click('#naar_binnen'));
await stap(5);
q = await lees();
assert.ok(q.binnen && q.fase === 'jas', 'de jas hangt weer aan de haak');
await (mob ? p.tap('#mini') : p.keyboard.press('m'));
await p.locator('#plekken button').nth(1).click();
await p.waitForFunction(() => !__md.SL.binnen, null, { timeout: 5000, polling: 50 });
await stap(3);
q = await lees();
assert.ok(!q.zaal && !q.knop && Math.hypot(...naarHal(q.x, q.z)) > 40, 'de kaart brengt je niet weg');
assert.deepEqual(fouten, []);
console.log('goed');
await b.close();
s.stop();
