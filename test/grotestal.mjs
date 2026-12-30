// De grote stal waar je doorheen rijdt. Eerst zonder beeld: gaan de poorten op tijd open, past elke trekker met wagen erdoor,
// blijven balen binnen liggen, en klopt het licht op elk uur? Daarna als bezoeker: lopen, rijden, nacht, regen en de kaart.
//   node test/grotestal.mjs     MOB=1 als telefoon, BEELD=0 rekent alleen, met beeld erachter komen er plaatjes in werk/
import assert from 'node:assert/strict';
import path from 'path';
import { dorp, json, langs, metStal } from './dorp.mjs';
import { browser, luister, server, WERK } from './gereedschap.mjs';
import { VORMEN } from '../src/boer.js';
import { Balen } from '../src/balen.js';
import { Regie } from '../src/camera.js';
import { zonnestand } from '../src/daglicht.js';
import { DEUR } from '../src/grotestal.js';
import { Stallicht } from '../src/grotestallicht.js';
import { Rit } from '../src/rit.js';
import { laadModel } from '../src/voertuig.js';
import { Zon } from '../src/zon.js';

const DT = 1 / 60,
  M = dorp(),
  H = metStal(M),
  Sp = { x: 0, z: 0, kijk: 0, t: {}, joy: [0, 0], zet: (x, z, kijk) => Object.assign(Sp, { x, z, kijk }) },
  MIDDEN = 15.75, // het midden van de voergang
  /** plek in de stal als [x, noord] */
  plek = (s, l) => {
    const [x, z] = H.uit(s, l);
    return [x, -z];
  },
  wie = (s, l, snelheid = 0) => {
    const [x, z] = H.uit(s, l);
    return [{ x, z, snelheid }];
  };

// ---- poorten, muren en dak ----
{
  const vast = (s, l) => M.vast(...H.uit(s, l)) || !!M.hinder(...H.uit(s, l)),
    wacht = (n, ...w) => {
      for (let i = 0; i < n * 60; i++) H.tik(DT, ...w);
    };
  assert.ok(Math.hypot(DEUR.x - H.poorten[0][0], DEUR.z - H.poorten[0][1]) < 0.05, 'De ingang op de kaart klopt niet');
  assert.ok(DEUR.u[0] * H.lx + DEUR.u[1] * H.lz > 0.9999);
  wacht(5, wie(MIDDEN, 120));
  assert.equal(H.stand, 0, 'De poorten staan open terwijl er niemand is');
  assert.ok(vast(MIDDEN, H.l0) && vast(MIDDEN, H.l1), 'Je kunt door een dichte poort');
  wacht(5, wie(MIDDEN, 60));
  assert.equal(H.stand, 1, 'De poorten gaan niet open als je eraan komt');
  // wie met 40 km/u aankomt, hoeft niet te remmen
  H.stand = H.wil = 0;
  for (let l = -80, n = 0; l < H.l0 - 3; l += 11 * DT, n++) {
    H.tik(DT, wie(MIDDEN, l, 11));
    if (l > H.l0 - 4) assert.ok(H.stand > 0.98, 'De poort is nog niet open als je er hard op af rijdt');
  }
  // van het dak af kom je altijd naast de muur terecht, en wie ernaast staat blijft staan
  for (let s = H.s0; s < H.s1; s += 1.7)
    for (let l = H.l0; l < H.l1; l += 1.9) {
      const [x, z] = H.naast(...H.uit(s, l)),
        ver = Math.min(s - H.s0, H.s1 - s, l - H.l0, H.l1 - l);
      assert.ok(!H.binnen(x, z, -1.4) && Math.hypot(x - H.uit(s, l)[0], z - H.uit(s, l)[1]) < ver + 1.6);
    }
  assert.deepEqual(H.naast(...H.uit(MIDDEN, -5)), H.uit(MIDDEN, -5));
  for (let l = -8; l < 58; l += 0.1)
    for (const s of [13.3, MIDDEN, 18.2]) assert.ok(!vast(s, l), `De voergang is niet vrij op ${s}, ${l.toFixed(1)}`);
  for (const [s, l] of [
    [H.s0, 20],
    [H.s1, 20],
    [6, H.l0],
    [6, H.l1],
    [11.6, 20],
    [20.8, 30],
  ])
    assert.ok(vast(s, l), `Je loopt dwars door de stal op ${s}, ${l}`);
  assert.equal(M.bodem(...H.uit(MIDDEN, 20)), 1, 'Binnen ligt geen beton');
  // een baal in de poort houdt hem open
  const baal = H.uit(15, H.l1);
  wacht(5, wie(MIDDEN, 120), (x, z) => Math.hypot(baal[0] - x, baal[1] - z) < 0.6);
  assert.equal(H.stand, 1, 'De poort klemt een baal vast');
  // het dak: de camera mag eronder, niet erin of erdoor
  for (let s = 0.6; s < 21.5; s += 0.5) {
    const top = H.nok(s),
      [x, z] = H.uit(s, 20);
    assert.ok(top > 4.9 && top < 8.7, 'Het dak klopt niet op ' + s);
    assert.equal(M.terrein.dakhoogte(x, z, 2), 0, 'Onder het dak is geen ruimte');
    assert.ok(M.terrein.dakhoogte(x, z, top) > 4, 'De camera kan door het dak');
  }
  assert.equal(M.terrein.dakhoogte(...H.uit(MIDDEN, H.l0), 3), 0, 'De camera kan niet door de poort');
  assert.ok(M.terrein.dakhoogte(...H.uit(6, H.l0), 3) > 4, 'De camera kan door de muur');
}

// ---- het licht, van zonsopgang tot in de nacht ----
{
  const zon = new Zon(),
    { uZon, uZonkleur, uStrooi } = zon.U,
    m = json('grotestal.json').licht,
    L = new Stallicht(new Uint8Array(await M.L.bin('grotestal_licht.bin')), m, H),
    [ns, hoog, nl] = L.maat,
    nz = hoog / 4,
    /** [oost, noord, west, zuid] of [op, neer, warm, binnen] op een plek, in plak p */
    lees = (s, l, z, p) => {
      const i = ((Math.round(l + 1.5) * hoog + p * nz + Math.round(z / 0.5 - 0.5)) * ns + Math.round(s + 0.5)) * 4;
      return [...L.A.subarray(i, i + 4)];
    },
    op = (uur, nat = 0) => {
      zon.zet(uur);
      return L.bij(uZon.value, uZonkleur.value, uStrooi.value, nat);
    },
    som = (z) => z[0] + z[1] + z[2] + z[3];
  assert.equal(L.A.length, ns * hoog * nl * 4);
  assert.ok(op(16) && !op(16) && !op(16.02), 'Het licht wordt opnieuw uitgerekend terwijl er niets veranderde');
  const vier = lees(10, 20, 1, 0);
  assert.ok(som(vier) > 90 && Math.max(...vier) < 250, `Om vier uur is het binnen te licht of te donker: ${vier}`);
  assert.equal(lees(10, 20, 1, 1)[3], 255);
  assert.equal(lees(-1, 20, 1, 1)[3], 0, 'Buiten de muur telt als binnen');
  // 's ochtends komt de zon van het oosten, 's middags van het westen
  op(8);
  const ochtend = lees(10, 20, 2, 0);
  op(17);
  const middag = lees(10, 20, 2, 0);
  assert.ok(ochtend[0] / ochtend[2] > (1.3 * middag[0]) / middag[2], `De zon draait niet mee: ${ochtend} en ${middag}`);
  // regen haalt de zon weg, en laat zo hooguit de hemel over
  op(16);
  const droog = som(lees(4, 20, 2, 0));
  op(16, 1);
  assert.ok(som(lees(4, 20, 2, 0)) < droog, 'In de regen is het binnen even licht');
  // 's nachts blijft alleen de hemel over, en de lampen staan er los van
  op(0);
  const nacht = som(lees(4, 20, 2, 0));
  assert.ok(nacht > 0 && nacht < droog, 'De zon schijnt binnen midden in de nacht');
  assert.ok(lees(MIDDEN, 20, 1, 3)[0] > 40, 'De lampen geven geen licht op de voergang');
  assert.ok(lees(4, 20, 1, 3)[0] > 15, 'Bij de koeien brandt geen licht');
  for (const uur of [0, 5.5, 6.3, 9, 12, 14, 18.2, 21]) {
    op(uur);
    const [w, o, z] = ['west', 'oost', 'zuid'].map((k) => L.gewicht(uZon.value)[k]);
    assert.ok(
      [w, o, z].every((v) => Number.isFinite(v) && v >= 0 && v < 1.6) && (!w || !o),
      `Zon om ${uur}: ${[w, o, z]}`,
    );
    const { y } = zonnestand(uur);
    assert.ok(y < 0.02 || w || o || z, 'De zon staat op, maar telt binnen niet mee');
  }
}

// ---- met trekker en wagen erdoorheen, en de lading erin kiepen ----
const zonderBeeld = { schaduw() {}, bij() {} },
  model = await laadModel(M.L, 'balen'),
  wiel = await laadModel(M.L, 'trekker');
for (const vorm of Object.keys(VORMEN)) {
  const R = Object.assign(new Rit({ M, S: Sp, kaart: null, naam: () => '' }), { vorm });
  M.vloot.length = 0;
  M.leven = [H];
  const t = await R.haal('trekker'),
    BL = new Balen(M, {}).begin(model, wiel, zonderBeeld),
    regie = new Regie(M);
  M.fov = 54;
  H.stand = H.wil = 0;
  t.toon(true);
  t.motor = true;
  // vanaf het erf recht op de zuidpoort af, met een volle wagen
  const [x, y] = plek(MIDDEN, -15),
    koers = Math.atan2(-H.lx, -H.lz);
  t.neerzetten(x, -y, koers);
  BL.koppel(t);
  assert.ok(t.hang(BL.wagen), vorm + ': de wagen past niet op het erf voor de stal');
  const lading = BL.L.filter((b) => b.groep === 'land').slice(0, 8);
  lading.forEach((b, i) => {
    BL.los(b);
    BL.vakken[i] = b;
    b.vak = i;
    b.zet('kar');
  });
  regie.begin(t);
  let inMuur = 0,
    hoogst = 0,
    schok = 0,
    vorig = null,
    tijd = 0;
  const stap = (dt) => {
      tijd += dt;
      t.tik(dt);
      BL.tik(dt);
      H.tik(dt, [t], (x, z) => !!M.hinder(x, z, H));
      // de camera erachter komt nergens in een muur of door het dak
      const c = regie.tik(dt, t),
        [, l] = H.in(c.x, c.z);
      if (H.dak(c.x, c.z, c.y) > c.y) inMuur++;
      // en hij verspringt niet: bij de poort zakt hij rustig
      if (vorig) schok = Math.max(schok, Math.hypot(c.x - vorig[0], c.y - vorig[1], c.z - vorig[2]) / dt);
      vorig = [c.x, c.y, c.z];
      if (H.binnen(t.x, t.z, 2) && !H.binnen(c.x, c.z) && l > H.l0 && l < H.l1) inMuur++;
      if (H.binnen(t.x, t.z)) hoogst = Math.max(hoogst, c.y);
    },
    rem = () => {
      for (const k in t.in) t.in[k] = 0;
      for (let i = 0; i < 240 && Math.abs(t.v) > 0.05; i++) {
        t.in.rem = t.v > 0.35 ? 1 : 0;
        stap(DT);
      }
      t.in.rem = 0;
    };
  let r = langs(t, stap, [plek(MIDDEN, -15), plek(MIDDEN, 0), plek(MIDDEN, 31)], 5);
  assert.equal(r, 0, `${vorm}: raakt iets op weg naar binnen`);
  rem();
  assert.ok(H.binnen(t.x, t.z) && H.binnen(...BL.wagen.uit(-2.9, 0)), vorm + ': de wagen staat niet binnen');
  BL.lossen();
  for (let i = 0; i < 40 / DT && !(BL.wagen.rustig && lading.every((b) => b.waar === 'ligt')); i++) stap(DT);
  assert.equal(BL.aantal, 0, vorm + ': de wagen komt binnen niet leeg');
  for (const b of lading) {
    assert.ok(H.binnen(b.p.x, b.p.z, 0.4), `${vorm}: een baal ligt niet binnen maar op ${H.in(b.p.x, b.p.z)}`);
    assert.ok(BL.staatVrij(b, b.p.x, b.p.z), `${vorm}: een baal ligt in een muur of het voerhek`);
  }
  // aan de andere kant er weer uit; daarna gaat de poort achter je dicht en liggen de balen er nog
  const [s0, l0] = H.in(t.x, t.z);
  r = langs(t, stap, [plek(s0, l0), plek(MIDDEN, 40), plek(MIDDEN, 58)], 5);
  assert.equal(r, 0, `${vorm}: raakt iets op weg naar buiten`);
  rem();
  assert.ok(!H.binnen(...BL.wagen.uit(-3.4, 0)), vorm + ': de wagen staat nog binnen');
  assert.equal(inMuur, 0, `${vorm}: de camera zit ${inMuur} beelden in een muur of het dak`);
  assert.ok(schok < 14, `${vorm}: de camera verspringt, met ${schok.toFixed(0)} m/s`);
  assert.ok(hoogst > 2 && hoogst < 8.3, `${vorm}: binnen hangt de camera op ${hoogst.toFixed(1)} m`);
  const ver = wie(MIDDEN, 110);
  for (let i = 0; i < 300; i++) H.tik(DT, ver, (x, z) => !!M.hinder(x, z, H));
  assert.equal(H.stand, 0, vorm + ': de poort gaat niet dicht als je weg bent');
  assert.ok(lading.every((b) => b.waar === 'ligt' && H.binnen(b.p.x, b.p.z)));
  console.log(vorm, 'erdoorheen en gelost in', Math.round(tijd), 's, camera tot', hoogst.toFixed(1), 'm hoog');
}
console.log('de grote stal klopt');
if (process.env.BEELD === '0') process.exit(0);

// ---- als bezoeker ----
const MOB = !!process.env.MOB,
  metBeeld = process.argv.includes('beeld'),
  s = await server(),
  b = await browser(),
  p = await (
    await b.newContext(
      MOB
        ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
        : { viewport: { width: 960, height: 540 } },
    )
  ).newPage(),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => /THREE.*(Shader|Program)|ERROR:/.test(m.text()) && fouten.push(m.text().slice(0, 900)));
luister(p);
await p.addInitScript(() => {
  // zelf bepalen wanneer er een beeld komt, en meestal alleen rekenen: tekenen duurt hier lang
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
    localStorage.setItem('md_tijdstip', '"middag"');
  } catch {}
});
const stap = (n, blind = true) => p.evaluate(([n, b]) => __stap(n, b), [n, blind]),
  foto = async (n) => {
    // ook zonder foto's een keer tekenen: zo valt een kapotte shader op
    await stap(metBeeld ? 12 : 1, false);
    if (!metBeeld) return;
    await p.evaluate(() => __md.M.R.getContext().finish());
    const naam = path.join(WERK, `grotestal_${MOB ? 'mob_' : ''}${n}.jpg`);
    await p.screenshot({ path: naam, quality: 90, type: 'jpeg', timeout: 120000 });
  },
  /** jij, of de trekker waar je in zit, op een plek in de stal met je neus naar het noorden; draai in graden naar rechts */
  zet = (s, l, draai = 0) =>
    p.evaluate(
      ([x, z, kijk]) => {
        const { R, S } = __md;
        if (!R.v) return S.zet(x, z, kijk);
        R.v.neerzetten(x, z, kijk);
        R.v.v = 0;
        R.R.begin(R.v);
      },
      [...H.uit(s, l), Math.atan2(-H.lx, -H.lz) - (draai * Math.PI) / 180],
    ),
  vooruit = async (n) => {
    await p.evaluate(() => (__md.S.t.v = 1));
    await stap(n);
    await p.evaluate(() => (__md.S.t.v = 0));
  },
  /** iets kiezen bij de instellingen, en niet wachten tot de regen op gang komt of ophoudt */
  kies = (vak, waarde) =>
    p.evaluate(
      ([v, w]) => {
        document.querySelector(`#${v} input[value="${w}"]`).click();
        const weer = __md.M.leven.find((q) => 'nat' in q && 'doel' in q);
        weer.zet(weer.doel, true);
      },
      [vak, waarde],
    ),
  lees = async () => {
    const q = await p.evaluate(() => {
      const { GS, M, R, S } = __md,
        { x, z } = R.v || S,
        c = M.cam.position;
      return {
        x,
        z,
        cam: [c.x, c.y, c.z],
        stand: GS.stal?.stand,
        binnen: GS.stal?.binnen(x, z),
        zie: GS.beeld?.los.every((o) => o.visible),
        nacht: M.U.uDaglicht.value.z,
        meld: document.querySelector('#melding').textContent,
      };
    });
    [q.s, q.l] = H.in(q.x, q.z);
    return q;
  };
const [bx, by] = plek(MIDDEN, -44);
await p.goto(`${s.url}#${bx.toFixed(0)},${by.toFixed(0)},17`);
await p.waitForFunction(() => window.__md && !document.querySelector('#loop').disabled, null, { polling: 100 });
await (MOB ? p.tap('#loop') : p.click('#loop'));
await p.waitForTimeout(260);
await stap(2, false);
await p.waitForFunction(() => (__stap(1, true), __md.GS.stal && __md.R.vloot.trekker), null, { polling: 100 });
await stap(1, false);
let q = await lees();
assert.ok(!q.stand && !q.zie, 'De poort staat open terwijl je nog ver weg bent');
await zet(MIDDEN, -17);
await stap(200);
q = await lees();
assert.equal(q.stand, 1);
assert.match(q.meld, /grote stal/);
await foto('buiten');
assert.ok((await lees()).zie, 'Door de open poort zie je niets');
await zet(MIDDEN, -2.5);
await vooruit(240);
q = await lees();
assert.ok(q.binnen && q.l > 1.5, `Je komt niet binnen, maar tot ${q.l.toFixed(1)}`);
await foto('lopen');
// in de fotostand kun je omhoog tot onder het dak
await (MOB ? p.tap('#k_foto') : p.keyboard.press('p'));
await stap(2);
await p.evaluate(() => (__md.S.t.op = 1));
await stap(400);
await p.evaluate(() => (__md.S.t.op = 0));
await foto('foto');
q = await lees();
assert.ok(q.cam[1] > 5 && q.cam[1] < H.nok(q.s), `In de fotostand kom je binnen op ${q.cam[1].toFixed(1)} m`);
await (MOB ? p.tap('#f_klaar') : p.keyboard.press('Escape'));
await stap(2);
// in de regen, met een natte straat buiten en een droge vloer binnen
await kies('weer', 'regen');
await zet(14.6, 9, -25);
await foto('regen');
assert.equal(await p.evaluate(() => __md.M.nat), 1, 'Het regent niet');
await kies('weer', 'droog');
await kies('jaar', 'winter');
await zet(17.5, 34, 200);
await foto('winter');
await kies('jaar', 'zomer');
// 's nachts met de trekker van het erf naar binnen: de lampen branden, en de camera blijft onder het dak
await kies('tijdstip', 'nacht');
await zet(MIDDEN, -16);
await stap(2);
await p.evaluate(async () => {
  await __md.R.neem('trekker');
});
await zet(MIDDEN, -16);
await stap(30);
await foto('nacht');
q = await lees();
assert.ok(q.nacht > 0.9 && !q.binnen);
await vooruit(330);
q = await lees();
assert.ok(q.binnen, `De trekker komt niet binnen, maar tot ${q.l.toFixed(1)}`);
await foto('rijden');
q = await lees();
assert.ok(q.cam[1] < H.nok(H.in(q.cam[0], q.cam[2])[0]), 'De camera hangt boven het dak');
await vooruit(420);
q = await lees();
assert.ok(q.l > H.l1 + 3, `De trekker komt er niet uit, maar tot ${q.l.toFixed(1)}`);
await p.evaluate(() => {
  for (let i = 0; i < 400 && __md.R.v; i++) {
    __md.R.stapUit();
    __stap(1, true);
  }
});
// wie met de helikopter op het dak landt en uitstapt, zakt er niet doorheen
for (const [s, l] of [
  [3, 20],
  [MIDDEN, 8],
]) {
  const d = await p.evaluate(
    async ([x, z]) => {
      const { R, S, GS } = __md,
        v = await R.neem('heli');
      v.neerzetten(x, z, 0);
      const { y } = v.pos;
      __stap(2, true);
      R.stapUit();
      return { y, in: !!R.v, binnen: GS.stal.binnen(S.x, S.z), ver: Math.hypot(S.x - x, S.z - z) };
    },
    H.uit(s, l),
  );
  assert.ok(d.y > 4 && !d.in && !d.binnen && d.ver < 25, `Van het dak op ${s}, ${l}: ${JSON.stringify(d)}`);
}
// met het licht van de stal erbij vraagt geen shader om meer texturen dan elke videokaart aankan
const meest = await p.evaluate(() => {
  const { R } = __md.M,
    gl = R.getContext(),
    TEX = [gl.SAMPLER_2D, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_SHADOW];
  return Math.max(
    ...R.info.programs.map(({ program }) => {
      const L = Array.from({ length: gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) }, (_, i) =>
        gl.getActiveUniform(program, i),
      );
      return L.some((u) => u.name === 'tBin') ? L.filter((u) => TEX.includes(u.type)).length : 0;
    }),
  );
});
console.log('hooguit', meest, 'texturen in een shader');
assert.ok(meest > 9 && meest <= 16, 'Een shader gebruikt meer texturen dan mag');
// en via de kaart sta je voor de deur
await zet(MIDDEN, 90);
await (MOB ? p.tap('#k_kaart') : p.keyboard.press('m'));
const bord = p.locator('#plekken button').filter({ hasText: 'Grote stal' });
assert.equal(await bord.count(), 1);
await bord.click();
await p.waitForFunction(() => (__stap(1, true), __md.GS.stal.poorten[0][0] + 12 > __md.S.x), null, { polling: 100 });
await p.waitForTimeout(260);
await stap(200);
q = await lees();
assert.ok(q.l < 0 && q.l > -8 && Math.abs(q.s - MIDDEN) < 2 && q.stand === 1, `De kaart zet je op ${q.s}, ${q.l}`);
assert.deepEqual(fouten, []);
console.log('goed', MOB ? 'op de telefoon' : 'als bezoeker');
await b.close();
s.stop();
