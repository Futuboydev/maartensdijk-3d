// Munda: panden met een foto kopen, verbouwen en weer verkopen, en zien dat het huis in het dorp verandert. MOB=1 = telefoon.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bij, breedte, geldig, inPand, keuzes, PANDEN, plekBij, uitPand } from '../src/pand.js';
import { Progressie, VASTGOED } from '../src/progressie.js';
import { browser, luister, server } from './gereedschap.mjs';

// elk pand heeft een plek, een foto, en iets om te verbouwen
assert.deepEqual(Object.keys(PANDEN).sort(), Object.keys(VASTGOED).sort());
for (const id of Object.keys(PANDEN)) {
  assert.ok(fs.statSync(new URL(`../public/beeld/pand_${id}.webp`, import.meta.url)).size > 5000);
  assert.ok(Object.keys(keuzes(id)).length >= 3);
  const [x, z] = uitPand(id, [breedte(id) / 2, 3]),
    [l, d] = inPand(id, x, z);
  assert.ok(Math.abs(l - breedte(id) / 2) < 1e-6 && Math.abs(d - 3) < 1e-6 && bij(id, x, z));
  const p = plekBij(id);
  assert.ok(!bij(id, p.x, -p.y), 'je komt op straat aan, niet in huis');
}
assert.deepEqual(geldig('landhuis', { dak: 'oranje', gevel: 'wit', kozijn: 'paars', constructor: 'ja' }), {
  gevel: 'wit',
});

// geld: een keer betalen, meer huur, en 80% terug
{
  const vak = {},
    bewaar = { lees: (k, v) => vak[k] ?? v, zet: (k, v) => (vak[k] = JSON.parse(JSON.stringify(v))) };
  vak.progressie = { geld: 30000, vastgoed: [] };
  const k = new Progressie({ bewaar });
  assert.equal(k.verbouw('dorpswoning', 'gevel', 'wit'), false);
  assert.ok(k.koopVastgoed('dorpswoning'));
  assert.equal(k.geld, 5000);
  assert.equal(k.verbouw('dorpswoning', 'gevel', 'paars'), false);
  assert.ok(k.verbouw('dorpswoning', 'gevel', 'wit'));
  assert.equal(k.geld, 2500);
  assert.equal(k.huurVan('dorpswoning'), 275);
  assert.ok(k.verbouw('dorpswoning', 'gevel', 'blauw'));
  assert.equal(k.geld, 2500);
  assert.equal(k.verbouw('dorpswoning', 'dak', 'bruin'), false);
  const weer = new Progressie({ bewaar });
  assert.deepEqual(weer.panden, { dorpswoning: { gevel: 'blauw' } });
  assert.equal(weer.verkoopprijs('dorpswoning'), 22000);
  assert.ok(weer.verkoopVastgoed('dorpswoning'));
  assert.equal(weer.geld, 24500);
  assert.deepEqual(new Progressie({ bewaar }).panden, {});
}

const mob = !!process.env.MOB,
  s = await server(),
  b = await browser({ leeg: true }),
  p = await b.newPage(
    mob
      ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1000, height: 700 } },
  ),
  fouten = [],
  beeld = process.env.BEELD;
luister(p);
p.on('pageerror', (e) => fouten.push(e.message));
try {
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
    try {
      localStorage.setItem('md_kw', '"laag"');
      localStorage.setItem('md_geluid', 'false');
      localStorage.setItem('md_progressie', JSON.stringify({ geld: 9000, voertuigen: [], vastgoed: [], missies: {} }));
    } catch {}
  });
  await p.goto(s.url);
  await p.waitForFunction(() => window.__md?.PB && window.__md.R?.vloot?.auto, null, { timeout: 120000, polling: 200 });
  const kleuren = () =>
      p.evaluate(() => {
        const { PB } = __md,
          uit = {};
        for (const [o, d] of PB.zoek('studio').uit)
          for (const w of ['gevel', 'dak', 'kozijn'])
            for (const j of d[w])
              (uit[w] ||= []).push(
                [...(o.userData.verf || new Uint8Array(o.userData.bron.k)).slice(j * 4, j * 4 + 4)].join(),
              );
        return JSON.stringify(uit);
      }),
    even = () => p.evaluate(() => __frame(24)),
    open = () => p.evaluate(() => document.querySelector('#k_munda').click()),
    // het beeld loopt hier met de hand, dus ook klikken gaat zonder te wachten op het volgende beeld
    klik = (q) => p.evaluate((q) => document.querySelector(`#munda ${q}`).click(), q),
    zeg = (w) =>
      p.evaluate((w) => [...document.querySelectorAll('#munda button')].find((k) => k.textContent === w).click(), w),
    foto = async (naam) => beeld && (await p.screenshot({ path: `${beeld}_${naam}.png` }));
  // gewoon beginnen, zodat het spel achter het venster loopt
  await p.evaluate(() => {
    document.querySelector('#loop').click();
  });
  await p.waitForFunction(() => (__frame(2), !document.querySelector('#spel').hidden), null, { polling: 200 });
  await p.evaluate(() => new Promise((klaar) => setTimeout(klaar, 700)));
  await p.evaluate(() => __frame(5));
  const oud = await kleuren();
  await open();
  assert.ok(await p.evaluate(() => document.querySelector('#munda').open));
  assert.equal(await p.locator('#mundalijst .pandkaart').count(), 7);
  await p.waitForFunction(() => document.querySelector('#mundalijst img').naturalWidth === 640, null, { polling: 200 });
  assert.ok(
    await p.evaluate(() => {
      const v = document.querySelector('#munda');
      return v.scrollWidth <= v.clientWidth + 1;
    }),
  );
  await foto('lijst');
  await klik('[data-vastgoed=studio]');
  await foto('pand');
  await klik('[data-doe=koop]');
  await zeg('Kopen');
  assert.match(await p.locator('#munda [role=status]').textContent(), /van jou/);
  await even();
  // het bord staat er, en het huis is nog hetzelfde
  assert.ok(await p.evaluate(() => !!__md.PB.los.studio));
  assert.equal(await kleuren(), oud);
  await p.evaluate(() => __md.PR.verdien(5000));
  for (const w of ['gevel-blauw', 'dak-antraciet', 'kozijn-groen', 'zon-ja', 'tuin-ja']) await klik(`[data-werk=${w}]`);
  assert.equal(await p.locator('[data-werk=gevel-blauw]').getAttribute('aria-pressed'), 'true');
  assert.ok(
    await p.evaluate(() => {
      const v = document.querySelector('#munda');
      return v.scrollWidth <= v.clientWidth + 1;
    }),
  );
  await foto('verbouw');
  await even();
  const na = JSON.parse(await kleuren()),
    eerst = JSON.parse(oud);
  for (const w of ['gevel', 'dak', 'kozijn']) assert.notDeepEqual(na[w], eerst[w], w);
  assert.ok(na.gevel.every((k) => k === '98,116,138,5') && na.dak.every((k) => k.endsWith(',12')));
  // erheen: je staat voor het huis, op straat
  await klik('[data-doe=naar]');
  await p.evaluate(() => new Promise((klaar) => setTimeout(klaar, 1500)));
  await p.evaluate(() => __frame(30));
  const plek = await p.evaluate(() => [__md.S.x, __md.S.z]),
    [l, d] = inPand('studio', ...plek);
  assert.ok(l > -3 && l < 11 && d > -14 && d < 0, `je staat bij ${l}, ${d}`);
  await foto('straat');
  // verkopen: alles weer zoals het was
  await open();
  await klik('[data-vastgoed=studio]');
  await klik('[data-doe=verkoop]');
  await zeg('Verkopen');
  await even();
  assert.equal(await kleuren(), oud);
  assert.ok(await p.evaluate(() => !Object.keys(__md.PB.los).length));
  await p.keyboard.press('Escape');
  assert.ok(
    await p.evaluate(() => document.querySelector('#munda').open && !document.querySelector('#mundalijst').hidden),
  );
  await p.keyboard.press('Escape');
  assert.ok(await p.evaluate(() => !document.querySelector('#munda').open));
  assert.deepEqual(fouten, []);
  console.log('Munda goed');
} finally {
  await b.close();
  s.stop();
}
