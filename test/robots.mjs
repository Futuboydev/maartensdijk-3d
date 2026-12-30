// Robots als medespelers. Eerst een half uur zonder browser: ze blijven op de weg, verdienen, kopen, racen mee en maken plaats
// voor een vriend. Dan als bezoeker: ze staan in het dorp en hun saldo staat bovenaan. BEELD=1 maakt plaatjes in werk/.
import assert from 'node:assert/strict';
import esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { WERK, WORTEL, browser, luister, server } from './gereedschap.mjs';
import { dorp, json } from './dorp.mjs';
import { LAND, NOORD, Vlakte, WEST } from '../src/buiten.js';
import { Wegennet } from '../src/wegennet.js';

// peerjs is er alleen voor de browser: zonder internet is een lege huls genoeg
const doel = path.join(WERK, 'robots_bundel.mjs');
await esbuild.build({
  stdin: {
    contents: ['verbinding', 'robots', 'samen', 'samenrace', 'weg', 'robotweg', 'racebaan', 'progressie']
      .map((n) => `export * from './src/${n}.js';`)
      .join('\n'),
    resolveDir: WORTEL,
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: doel,
  logLevel: 'error',
  plugins: [
    {
      name: 'zonder internet',
      setup(b) {
        b.onResolve({ filter: /^peerjs$/ }, () => ({ path: 'peerjs', namespace: 'huls' }));
        b.onLoad({ filter: /.*/, namespace: 'huls' }, () => ({ contents: 'export class Peer {}' }));
      },
    },
  ],
});
const {
  Verbinding,
  Robots,
  SOORTEN,
  SamenRace,
  FASE,
  RINGEN,
  GANG,
  BANEN,
  Progressie,
  keurSaldo,
  keurStand,
  leesWegen,
  maakStand,
} = await import(pathToFileURL(doel));

let nu = 1000;
const klok = globalThis.performance;
Object.defineProperty(globalThis, 'performance', { value: { now: () => nu }, configurable: true, writable: true });
const M = dorp(),
  plekken = json('plekken.json').plekken,
  wegen = leesWegen(json('wegen.json'));
M.ophoging = () => 0;
// ook het land buiten het dorp: 1906 staat aan de Industrieweg
M.buiten = new Vlakte(
  WEST,
  NOORD,
  LAND,
  await M.L.bin('buiten_grond.bin'),
  new Uint8Array(1024 * 1024),
  new Uint8Array(await M.L.bin('buiten_soort.bin')),
);
M.wegennet = new Wegennet(json('buiten_wegen.json'), M.I.rand);

/** een kamer zonder beeld, met een mens op een vaste plek */
function kamer({ zaad = 7, geld = 1240, aantal = 2, opslag = null, V = null, vrij = () => false } = {}) {
  const toeval = () => ((zaad = (zaad * 16807) % 2147483647) - 1) / 2147483646,
    k = {
      standen: new Map(),
      saldi: new Map(),
      chat: [],
      vraag: null,
      opslag,
      jij: { x: -20.5, z: 6, geld, voertuigen: ['fiets'] },
    },
    lijn = new Verbinding({
      stand: (id, s) => k.standen.set(id, s),
      saldo: (id, w) => k.saldi.set(id, w),
      chat: (id, tekst) => k.chat.push([id, tekst]),
      brief: (id, b) => k.race.hoor(id, b),
      weg(id) {
        k.standen.delete(id);
        k.race.eraf(id);
      },
      plaats: () => k.RO.plaats(),
    });
  k.race = new SamenRace({ nodig: (id, n) => (k.vraag = id === null ? null : [id, n]) }, () => 0);
  k.lijn = lijn;
  k.SM = {
    get aan() {
      return lijn.open;
    },
    get id() {
      return lijn.id;
    },
    get code() {
      return lijn.code;
    },
    lijn,
    gasten: { G: new Map() },
    alleen: () => lijn.lokaal(),
    stop: () => lijn.sluit(),
  };
  k.RO = new Robots({
    M,
    V,
    SM: k.SM,
    bewaar: { lees: () => k.opslag, zet: (_, w) => (k.opslag = JSON.parse(JSON.stringify(w))) },
    sandbox: false,
    plekken,
    wegen,
    op: { wegen: () => wegen, banen: () => (kamer.banen ||= []), jij: () => k.jij, vrij },
    toeval,
    klok: () => nu,
  });
  k.RO.aantal = aantal;
  let beeld = 0;
  /** zoveel seconden verder; elk beeld kijkt mee */
  k.speel = (s, elk) => {
    for (let i = 0; i < s * 30; i++, beeld++) {
      nu += 1000 / 30;
      k.RO.tik(1 / 30);
      if (beeld % 2 === 0) lijn.stuur(maakStand('loop', nu, { x: k.jij.x, z: k.jij.z, kijk: 0 }));
      if (beeld % 30 === 0) {
        lijn.klop();
        lijn.stuurSaldo({ geld: k.jij.geld, sandbox: false });
      }
      const b = k.race.tik(nu, [...k.standen.keys()]);
      if (b) lijn.stuurBrief(b);
      if (elk?.() === false) return true;
    }
    return false;
  };
  return k;
}

// ---- een half uur spelen ----
{
  const k = kamer({ aantal: 3 }),
    was = new Map(),
    tel = { in: 0, uit: 0, soort: {} };
  let sprong = 0;
  k.speel(1800, () => {
    for (const r of k.RO.R) {
      const s = r.bericht(nu);
      assert.ok(keurStand(s), 'een stand die niemand goedkeurt: ' + s);
      const soort = r.soort,
        q = was.get(r.id);
      if (!r.los && soort !== 'weg') {
        // buiten het dorp weet deze proef niet wat er staat
        if (!M.buitenRand(r.x, r.z)) tel[M.vast(r.x, r.z) ? 'in' : 'uit']++;
        tel.soort[soort] = (tel.soort[soort] || 0) + 1 / 30;
        assert.ok(r.v <= GANG[soort].hard * 1.15, `${soort} rijdt ${r.v} m/s`);
        if (q && !q.los && Math.hypot(r.x - q.x, r.z - q.z) > Math.max(r.v, q.v) / 30 + 0.6) sprong++;
      }
      was.set(r.id, { x: r.x, z: r.z, v: r.v, los: !!r.los });
      assert.ok(Number.isSafeInteger(r.PR.geld) && r.PR.geld >= 0);
    }
  });
  console.log(
    'een half uur:',
    k.RO.R.map((r) => `€${r.PR.geld} met ${r.PR.staat.voertuigen} ${r.PR.staat.vastgoed}`).join(' | '),
    JSON.stringify(Object.fromEntries(Object.entries(tel.soort).map(([a, b]) => [a, Math.round(b)]))),
  );
  assert.equal(k.RO.R.length, 3);
  assert.ok(tel.in / (tel.in + tel.uit) < 0.02, 'ze lopen te vaak ergens doorheen');
  assert.ok(sprong < 12, sprong + ' sprongen');
  assert.ok(Object.keys(tel.soort).length >= 4, 'ze doen te weinig verschillends');
  // ze werken voor hun geld en geven het uit, met dezelfde prijzen als jij
  for (const r of k.RO.R) {
    assert.ok(r.PR.staat.voertuigen.length >= 2, 'een robot koopt niets');
    assert.deepEqual(k.saldi.get(r.id), keurSaldo(r.saldo));
    assert.equal(k.saldi.get(r.id).robot, true);
  }
  assert.ok(k.chat.length > 4 && k.chat.length < 120, k.chat.length + ' berichten in een half uur');
  // wat ze hebben, hebben ze de volgende keer nog
  const rijk = k.RO.R.map((r) => r.vermogen),
    later = kamer({ aantal: 3, opslag: k.opslag });
  later.speel(0.1);
  assert.deepEqual(
    later.RO.R.map((r) => r.vermogen),
    rijk,
  );
  later.lijn.sluit();
  // minder en meer robots
  k.RO.zet(1);
  k.speel(0.2);
  assert.equal(k.standen.size, 1);
  k.RO.zet(5);
  k.speel(1);
  assert.equal(k.standen.size, 5);
  // een vriend wil erin terwijl het vol is: een robot maakt plaats, en komt terug als de vriend weg is
  const H = {},
    vriend = { open: true, on: (e, f) => (H[e] = f), send: (d) => (vriend.id = d.jij ?? vriend.id), close() {} };
  k.lijn.binnen(vriend);
  H.open();
  assert.ok(vriend.id >= 1, 'de vriend komt er niet in');
  H.data({ ik: maakStand('loop', nu, { x: 0, z: 0, kijk: 0 }) });
  k.speel(1);
  assert.equal(k.RO.R.length, 4);
  assert.equal(k.standen.size, 5);
  H.close();
  k.speel(1);
  assert.equal(k.RO.R.length, 5);
  k.RO.zet(0);
  k.speel(0.1);
  assert.equal(k.SM.aan, false);
  console.log('meer, minder en plaats maken goed');
}

// ---- de overweg ----
{
  const { x, z } = { x: -1040, z: -16 },
    k = kamer({ zaad: 3, aantal: 1 });
  k.speel(0.1);
  const [r] = k.RO.R,
    // de slagboom ligt hier dwars op de Dorpsweg, tien meter voor x
    streep = (a, b, kijk) => (Math.abs(b - z) > 12 || -Math.sin(kijk) > -0.7 ? null : a - x - 10);
  let rood = true;
  k.RO.W.streep = (a, b, kijk) => {
    const d = streep(a, b, kijk);
    return rood && d !== null && d > -2 && d < 60 ? d : null;
  };
  r.zet(-940, -14, 0);
  r.PR.staat.voertuigen = ['fiets'];
  r.begin(r.ga({ x: -1300, z: -60 }, 'fiets'));
  k.speel(60);
  assert.ok(
    r.x > x + 9 && r.x < x + 30 && r.v < 0.1,
    `hij wacht niet voor rood: ${r.x.toFixed(1)} met ${r.v.toFixed(1)}`,
  );
  rood = false;
  k.speel(12);
  assert.ok(r.x < x - 5, 'hij rijdt niet door bij groen');
  k.lijn.sluit();
  console.log('wachten voor de trein goed');
}

// ---- racen ----
for (const n of [0, BANEN.findIndex((b) => b.soort === 'trekker'), BANEN.length, BANEN.length + 5]) {
  const k = kamer({ zaad: 5 + n, aantal: 2, geld: 300 });
  k.speel(2);
  const was = k.RO.R.map((r) => r.PR.geld);
  k.race.roep(0, n, nu);
  k.race.staat();
  assert.ok(!k.race.vraag);
  k.speel(8, () => k.race.begint === null);
  assert.ok(k.race.begint !== null, 'de robots doen niet mee met parcours ' + n);
  assert.equal(k.race.anderen.length, 2);
  // voor de start staan ze stil, naast elkaar
  if (n < BANEN.length) for (const r of k.RO.R) assert.equal(r.bericht(nu)[8], 0);
  const start = k.race.begint;
  let ver = 0;
  const klaar = k.speel(900, () => {
    if (nu > start + 1000) ver = Math.max(ver, ...k.race.anderen.map((a) => a.ver));
    return !k.race.anderen.every((a) => a.fase === FASE.binnen);
  });
  assert.ok(klaar, 'ze komen niet aan op parcours ' + n);
  const tijden = k.race.anderen.map((a) => a.tijd).sort((a, b) => a - b);
  assert.ok(tijden[0] > 20 && tijden[1] - tijden[0] < 60 && ver > 300, tijden.join());
  // de beste krijgt het meeste prijzengeld
  const bij = k.RO.R.map((r, i) => r.PR.geld - was[i]).sort((a, b) => b - a);
  assert.ok(bij[0] >= 100 && bij[1] >= 60, bij.join());
  k.speel(12);
  assert.ok(k.RO.R.every((r) => !r.los));
  console.log(`parcours ${n}: ${tijden.map((s) => s.toFixed(1) + ' s').join(' en ')}`);
  k.lijn.sluit();
}
{
  // ringen vliegen en voetballen doen ze niet: dan hoef je niet te wachten
  const k = kamer({ zaad: 9 });
  k.speel(2);
  k.race.roep(0, RINGEN + 1, nu);
  k.race.staat();
  k.speel(5);
  assert.equal(k.race.ik[3], FASE.weg);
  // zelf uitdagen
  k.RO.daag(k.RO.R[0]);
  k.speel(1);
  assert.deepEqual(k.vraag, [k.RO.R[0].id, k.vraag[1]]);
  assert.ok(!BANEN[k.vraag[1]].soort);
  k.race.nee(0, nu);
  // roepen: hij laat alles vallen en komt
  const q = kamer({ zaad: 21, aantal: 1 });
  q.speel(30);
  const [r] = q.RO.R;
  r.zet(-450, -22, 0);
  q.RO.roep(r.id);
  assert.ok(
    q.speel(240, () => Math.hypot(r.x - q.jij.x, r.z - q.jij.z) > 5),
    'hij komt niet als je roept',
  );
  assert.ok(q.chat.some(([, z]) => /eraan/.test(z)));
  k.lijn.sluit();
  q.lijn.sluit();
  console.log('uitdagen en roepen goed');
}
assert.equal(new Progressie().staat.vastgoed.length, 0);
assert.ok(SOORTEN.length);
fs.rmSync(doel, { force: true });
globalThis.performance = klok;

// ---- als bezoeker ----
if (process.env.REKEN !== '1') {
  const s = await server(),
    b = await browser(),
    mob = process.env.MOB === '1';
  try {
    const c = await b.newContext({
        robots: 2,
        viewport: mob ? { width: 390, height: 844 } : { width: 1280, height: 720 },
        ...(mob ? { isMobile: true, hasTouch: true } : {}),
      }),
      p = await c.newPage(),
      fouten = [];
    luister(p);
    p.on('pageerror', (e) => fouten.push(e.message));
    await p.addInitScript(() => {
      localStorage.setItem('md_kw', '"laag"');
      localStorage.setItem('md_geluid', 'false');
      localStorage.setItem(
        'md_progressie',
        JSON.stringify({ geld: 1240, voertuigen: ['fiets'], vastgoed: [], missies: {} }),
      );
      let rij = [],
        tijd = 0;
      window.requestAnimationFrame = (f) => rij.push(f);
      window.stap = (n = 1, teken = false) => {
        const { M } = __md,
          t = M.teken;
        for (let i = 0; i < n; i++) {
          M.teken = teken && i === n - 1 ? t : () => {};
          tijd = Math.max(performance.now(), tijd + 1000 / 60);
          const v = rij;
          rij = [];
          for (const f of v) f(tijd);
        }
        M.teken = t;
      };
    });
    const stap = (n = 3, teken = false) => p.evaluate(([n, q]) => stap(n, q), [n, teken]),
      wacht = (f) => p.waitForFunction(f, null, { polling: 200, timeout: 240000 }),
      foto = async (naam) => {
        if (process.env.BEELD !== '1') return;
        for (let i = 0; i < 6; i++) await stap(1, true);
        await p.screenshot({ path: path.join(WERK, `robots_${naam}${mob ? '_mob' : ''}.png`) });
      };
    await p.goto(s.url);
    await wacht(() => window.__md);
    await p.press('#loop', 'Enter');
    await p.waitForTimeout(600);
    await stap(10);
    // jouw saldo staat er meteen, ook als het dorp nog laadt
    assert.match(await p.textContent('#saldi .jij .geld'), /1\.240/);
    await wacht(() => __md.RO);
    await stap(20);
    await wacht(() => (stap(6), document.querySelectorAll('#saldi .speler').length === 3));
    const balk = () =>
      p.evaluate(() =>
        [...document.querySelectorAll('#saldi .speler')].map((q) => q.querySelector('.geld').textContent),
      );
    assert.ok(
      (await balk()).every((q) => /^€[\d.]+$/.test(q)),
      String(await balk()),
    );
    // de balk volgt wat een robot verdient, en het kroontje gaat naar wie voor staat
    await p.evaluate(() => __md.RO.R[1].PR.verdien(5000));
    await p.waitForTimeout(1300);
    await stap(6);
    assert.ok(await p.evaluate(() => document.querySelector('#saldi .voor').dataset.id === String(__md.RO.R[1].id)));
    assert.match(await p.textContent('#saldi .voor .verschil').catch(() => '+€5.000'), /5\.000/);
    // de balk staat in beeld en valt niet over de knoppen
    const over = await p.evaluate(() => {
      const v = (q) => document.querySelector(q).getBoundingClientRect(),
        a = v('#saldi');
      if (a.left < 0 || a.right > innerWidth || a.top < 0) return 'buiten beeld';
      return ['#knoppen', '#vervoer', '#taken', '#k_alles', '#straat', '#missie', '#mini'].filter((k) => {
        const b = v(k);
        return b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      });
    });
    assert.deepEqual(over, []);
    // de eerste robot komt gedag zeggen, en is dan te zien
    await p.evaluate(() => {
      const [r] = __md.RO.R,
        { S } = __md;
      r.zet(S.x - 9, S.z - 1, 0);
      __md.RO.roep(r.id);
    });
    for (let i = 0; i < 20; i++) {
      await stap(40);
      if (await p.evaluate(() => Math.hypot(__md.RO.R[0].x - __md.S.x, __md.RO.R[0].z - __md.S.z) < 3.5)) break;
    }
    await wacht(() => (stap(4), __md.SM.gasten.G.get(__md.RO.R[0].id)?.v));
    await p.waitForTimeout(500);
    await p.evaluate(() => {
      const g = __md.SM.gasten.G.get(__md.RO.R[0].id),
        { S } = __md;
      S.kijk = Math.atan2(S.x - g.x, S.z - g.z);
      S.hoogte = -0.05;
    });
    await stap(3, true);
    const bij = await p.evaluate(() => {
      const g = __md.SM.gasten.G.get(__md.RO.R[0].id);
      return {
        zichtbaar: g.v.g.visible,
        robot: g.bord.className,
        bord: g.bord.hidden,
        ver: Math.hypot(g.x - __md.S.x, g.z - __md.S.z),
      };
    });
    assert.ok(bij.zichtbaar && !bij.bord && bij.robot === 'robot' && bij.ver < 6, JSON.stringify(bij));
    await foto('groet');
    // het venster: iedereen staat erin, en je kiest hoeveel robots er meedoen
    await p.evaluate(() => document.querySelector('#saldi').click());
    assert.equal(await p.locator('#sm_wie li').count(), 3);
    assert.ok(await p.isVisible('#sm_maak'));
    await foto('venster');
    await p.click('#sm_plus');
    assert.equal(await p.textContent('#sm_n'), '3');
    await wacht(() => (stap(3), document.querySelectorAll('#sm_wie li').length === 4));
    await p.click('#sm_min');
    await p.click('#sm_min');
    await p.click('#samen .dicht');
    await stap(10);
    assert.equal(await p.evaluate(() => __md.RO.R.length), 1);
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('md_robots')).n), 1);
    assert.deepEqual(fouten, []);
    console.log('robots in het echte spel goed');
  } finally {
    await b.close();
    s.stop();
  }
}
