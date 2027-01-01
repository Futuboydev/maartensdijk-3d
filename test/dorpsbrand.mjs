// Een brand in het dorp die overslaat op de huizen: waarschuwingen, zwarte muren, en blussen met de waterzak onder de Chinook.
//   node test/dorpsbrand.mjs        MOB=1 op een telefoon, UIT=map voor plaatjes
import assert from 'node:assert/strict';
import { PAND } from '../src/blus.js';
import { browser, server } from './gereedschap.mjs';

const s = await server(),
  b = await browser(),
  MOB = !!process.env.MOB,
  p = await b.newPage(
    MOB
      ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1280, height: 720 } },
  ),
  fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => /WebGLProgram|Shader Error/.test(m.text()) && fouten.push(m.text().slice(0, 900)));
await p.addInitScript(() => {
  window.requestAnimationFrame = (f) => ((window.__f = f), 1);
  window.__stap = (n, blind) => {
    const { M } = window.__md,
      t = M.teken;
    if (blind) M.teken = () => {};
    window.__t ??= performance.now() + 1e4;
    for (let i = 0; i < n; i++) window.__f?.((window.__t += 1000 / 30));
    M.teken = t;
  };
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md && !document.querySelector('#loop').disabled, null, { polling: 100 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.waitForFunction(() => window.__md?.V?.klaar, null, { polling: 200 });
await p.waitForFunction(() => (__stap(1, true), __md.R.vloot?.auto && __md.ZK), null, { polling: 300 });
const foto = async (naam) => {
  await p.evaluate(() => __stap(3));
  if (process.env.UIT) await p.screenshot({ path: `${process.env.UIT}/${naam}.png` });
};
const lees = () =>
  p.evaluate(() => {
    const { BL, ZK, M } = __md,
      { W } = BL;
    return {
      panden: W.panden.length,
      branden: W.branden,
      meldingen: window.__zinnen,
      zwart: M.U.uSchroeiN.value,
      stap: BL.stap(),
      aan: ZK.aan,
      vol: ZK.Z.vol,
      hangt: ZK.Z.hangt,
      klaar: W.klaar,
      stippen: ZK.stippen().map((q) => q[2]),
      knop: !document.querySelector('#d_zak').hidden,
      vlakken: M.R.info.render.triangles,
    };
  });
// een brand waar niemand naar omkijkt; jij staat op een afstand
await p.evaluate(async () => {
  const { BL, M, S } = __md;
  window.__zinnen = [];
  const was = BL.op.melding;
  BL.op.melding = (zin, ms) => (window.__zinnen.push(zin), was(zin, ms));
  BL.brand(8);
  await M.laadDak();
  const { x, z } = BL.W.plek;
  S.zet(x - 60, z + 30, 0);
  __stap(30, true);
});
let q = await lees();
assert.deepEqual([q.panden, q.zwart, q.aan], [0, 0, false]);
assert.deepEqual(q.stippen, ['vuur'], 'de brand staat niet op de kaart');
await p.evaluate(() => {
  const { BL } = __md,
    { W, S } = BL;
  while (W.panden.length < 12 && W.tijd < 800) {
    for (const w of W.tik(0.1, S, null)) void w;
  }
  __stap(40, true);
});
q = await lees();
assert.ok(q.panden >= 12 && q.zwart === q.panden, JSON.stringify(q));
assert.ok(
  q.meldingen.some((z) => /slaat over op een gebouw/.test(z)),
  JSON.stringify(q.meldingen),
);
// van de straat af: vlammen uit het dak en zwarte muren
const kijk = (ver, hoog) =>
  p.evaluate(
    ([ver, hoog]) => {
      const { BL, M, S } = __md,
        { W } = BL,
        f = W.panden.filter((v) => v.k > 0).sort((a, b) => b.zwart - a.zwart)[0] || W.panden[0],
        [x, z] = W.uit(f.x, f.z);
      // een plek met vrij zicht op dat huis
      let beste = null;
      for (let w = 0; w < 6.28; w += 0.2) {
        const a = x + Math.cos(w) * ver,
          c = z + Math.sin(w) * ver;
        if (M.vast(a, c) || !M.opLand(a, c)) continue;
        let vrij = 0;
        for (let d = ver; d > 4; d -= 1) if (M.hoogte(x + Math.cos(w) * d, z + Math.sin(w) * d) < 1.5) vrij++;
        if (!beste || vrij > beste[2]) beste = [a, c, vrij];
      }
      S.zet(beste[0], beste[1], Math.atan2(beste[0] - x, beste[1] - z));
      S.hoogte = hoog;
      __stap(4, true);
    },
    [ver, hoog],
  );
await kijk(24, 0.12);
await p.evaluate(() => __stap(60, true));
await foto('straat');
q = await lees();
assert.ok(q.vlakken < 450000, `${q.vlakken} driehoeken`);

// met de Chinook: de zak hangt eruit, het kaartje wijst naar het water
await p.evaluate(async () => {
  const { R, BL, S } = __md,
    { x, z } = BL.W.plek;
  await R.neem('chinook');
  const { v } = R;
  v.motor = true;
  v.inLucht({ x: x + 90, y: 38, z: z + 60, kijk: Math.atan2(90, 60), vaart: 0 });
  S.zet(x + 90, z + 60, v.kijk);
  __stap(150, true);
});
q = await lees();
assert.ok(q.aan && q.hangt && q.knop, 'er hangt geen waterzak onder de Chinook: ' + JSON.stringify(q));
assert.match(q.stap.zin, /Vlieg naar het water/);
assert.ok(q.stap.naar && q.stippen.includes('water') && q.stippen.includes('vuur'));
await foto('lucht');
// vol water boven het heetste huis, en de klep open
const voor = q.branden;
const na = await p.evaluate(() => {
  const { R, BL, ZK } = __md,
    { W } = BL,
    { v } = R;
  ZK.Z.vol = 1;
  const f = W.panden.filter((q) => q.k > 0).sort((a, b) => b.k - a.k)[0],
    [x, z] = W.uit(f.x, f.z);
  v.inLucht({ x, y: 34, z, kijk: 0, vaart: 0 });
  __stap(90, true);
  const zin = BL.stap().zin,
    was = W.branden;
  window.__zak = [x, z];
  ZK.los();
  __stap(70, true);
  return { zin, was, vol: ZK.Z.vol, open: ZK.Z.open };
});
assert.match(na.zin, /om het water te lossen|Tik op de druppel/);
assert.ok(na.vol < 1, 'er valt geen water');
await foto('lossen');
await p.evaluate(() => __stap(150, true));
q = await lees();
assert.ok(q.branden < na.was && q.branden < voor + 4, `het water helpt niet: ${na.was} -> ${q.branden}`);
// de rest ook: dan is het meteen klaar, en met zoveel huizen voor een ster
await p.evaluate(() => {
  const { W } = __md.BL;
  for (let i = 0; i < 400 && W.branden; i++) {
    const f = W.naaste(0, 0);
    W.natte(f.x, f.z, 400);
  }
  __stap(6, true);
});
q = await lees();
assert.equal(q.klaar, 1);
assert.ok(q.zwart >= 12 && !q.aan, 'de schade hoort nog even te blijven');
await p.evaluate(() => {
  const { R } = __md;
  __stap(1);
  R.v && __md.BL.op.uitVoertuig();
});
await kijk(24, 0.12);
await p.evaluate(() => __stap(30, true));
await foto('daarna');
// de grootste brand kost per beeld weinig rekenwerk
const ms = await p.evaluate(() => {
  const { BL, M } = __md,
    { W } = BL;
  BL.brand(8);
  for (let i = 0; i < 6000; i++) W.tik(0.1, BL.S, null);
  const t = performance.now();
  for (let i = 0; i < 200; i++) {
    BL.tik(0.016);
    BL.beeld.bij(M.cam.position);
  }
  return [W.panden.length, (performance.now() - t) / 200];
});
console.log(`${ms[0]} gebouwen: ${ms[1].toFixed(2)} ms per beeld`);
assert.ok(ms[0] === PAND.meest && ms[1] < 4, ms.join());
// en na een tijdje is alles weer heel
await p.evaluate(() => {
  const { BL } = __md;
  BL.weg();
  for (let i = 0; i < 1600; i++) BL.beeld.schroei(0.1);
});
q = await lees();
assert.equal(q.zwart, 0);
assert.deepEqual(fouten, []);
console.log(`goed: 12 huizen, ${voor} vuren, na een zak ${na.was} -> minder`);
await b.close();
await s.dicht?.();
process.exit(0);
