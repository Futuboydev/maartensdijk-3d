// Bij elk voertuig en elke machine: valt op het scherm niets over iets anders heen, en niets buiten beeld? Op de computer en op de
// telefoon, staand en liggend.
//   node test/schermvrij.mjs          SCHERM=telefoon of computer voor een van beide, ALLEEN=f35,balen voor
//   een paar ervan, BEELD=1 maakt beelden in werk/vrij_*.png van wat fout is
import assert from 'node:assert/strict';
import path from 'path';
import { WERK, browser, luister, server } from './gereedschap.mjs';
import { MACHINES } from '../src/erf.js';

const s = await server(),
  b = await browser(),
  fouten = [],
  gevonden = [];
const ALLEEN = process.env.ALLEEN?.split(','),
  deze = (k) => !ALLEEN || ALLEEN.includes(k);
const RIJDEN = ['fiets', 'auto', 'motorfiets', 'vrachtwagen', 'trekker', 'heli', 'f35', 'chinook'].filter(deze);
/** werk dat je alleen via het venster met missies begint */
const WERKEN = ['voeren', 'akker'].filter(deze);

async function kijk(naam, opties, maten) {
  const c = await b.newContext({ robots: 2, ...opties }),
    p = await c.newPage(),
    mobiel = !!opties.isMobile;
  luister(p);
  p.on('pageerror', (e) => fouten.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem('md_geluid', 'false');
    // alles een beetje stuk, dan staat dat ook op de meter
    localStorage.setItem(
      'md_sandbox_conditie',
      JSON.stringify(
        Object.fromEntries(
          ['auto', 'motorfiets', 'trekker', 'heli', 'f35', 'chinook'].map((k) => [k, { s: 0.2, d: [] }]),
        ),
      ),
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
  await p.goto(s.url + '?modus=sandbox');
  await p.waitForFunction(() => window.__md, null, { polling: 200, timeout: 240000 });
  await p.press('#loop', 'Enter');
  await p.waitForTimeout(500);
  const stap = (n = 3, teken = false) => p.evaluate(([n, q]) => window.stap(n, q), [n, teken]),
    wacht = (f, a) => p.waitForFunction(f, a, { polling: 200, timeout: 240000 });
  await stap(2, true); // een echt beeld, dan weet het geluid waar je staat
  await stap(8);
  await p.evaluate(() => document.querySelector('#draai button')?.click());
  await wacht(() => (window.stap(2), __md.BK.klaar && __md.BK.EK.klaar && __md.R.vloot.chinook));
  /** op elke maat: alles wat te zien is paarsgewijs vergelijken */
  const netjes = async (wat) => {
    for (const [breed, hoog] of maten) {
      await p.evaluate(() => document.fullscreenElement && document.exitFullscreen());
      await p.setViewportSize({ width: breed, height: hoog });
      await stap(8);
      await p.waitForTimeout(330); // balken schuiven
      const fout = await p.evaluate(() => {
        // knoppen en vakken; wat over het hele scherm ligt telt niet mee
        const L = [
          ...document.querySelectorAll(
            '#spel > :not(#duim, #pedalen, #boven, #bordjes, #ingangen, #helm, #joy, #melding, #draai)',
          ),
          ...document.querySelectorAll('#duim > button, #pedalen > button, #boven > nav'),
        ]
          .filter(
            (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest('.leeg'),
          )
          .map((el) => [el, el.getBoundingClientRect()])
          .filter(([, v]) => v.width > 1 && v.height > 1);
        const uit = [];
        L.forEach(([e, a], i) => {
          if (a.left < -0.5 || a.top < -0.5 || a.right > innerWidth + 0.5 || a.bottom > innerHeight + 0.5)
            uit.push(`#${e.id} buiten beeld`);
          for (const [f, c] of L.slice(0, i))
            if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1)
              uit.push(`#${e.id} over #${f.id}`);
        });
        // een melding mag even over de uitleg heen, maar niet over de missie of een knop
        const m = document.querySelector('#melding'),
          was = m.textContent;
        m.textContent = 'Loop door de grote groene deuren de melkstal in.';
        const a = m.getBoundingClientRect();
        if (a.top < 1 || a.left < 0 || a.right > innerWidth || a.bottom > innerHeight)
          uit.push('#melding buiten beeld');
        for (const [e, c] of L)
          if (
            (e.id === 'missie' || e.matches('button')) &&
            a.left < c.right - 1 &&
            c.left < a.right - 1 &&
            a.top < c.bottom - 1 &&
            c.top < a.bottom - 1
          )
            uit.push(`#melding over #${e.id}`);
        m.textContent = was;
        return uit;
      });
      for (const f of fout) gevonden.push(`${naam} ${breed}x${hoog}, ${wat}: ${f}`);
      if (process.env.BEELD === '1' && (fout.length || process.env.ALLES)) {
        await stap(1, true);
        await p.screenshot({ path: path.join(WERK, `vrij_${wat.replace(/ /g, '-')}_${breed}.png`) });
      }
    }
  };
  const af = () =>
    p.evaluate(() => {
      document.querySelectorAll('dialog[open]').forEach((d) => d.close());
      if (__md.S.fiets) document.querySelector('#k_fiets').click();
      if (__md.R.v) __md.R.klaar();
      stap(3);
    });

  // met een missie erbij staat er het meeste in beeld
  await p.evaluate(() => __md.MI.volg('race'));
  await netjes('te voet');
  for (const soort of RIJDEN) {
    await af();
    await p.evaluate(() => (__md.S.zet(-20.5, 6, 0), stap(3)));
    await p.evaluate((k) => document.querySelector('#k_' + k).click(), soort);
    await wacht((k) => (stap(3), k === 'fiets' ? __md.S.fiets : (__md.R.v?.variant || __md.R.v?.soort) === k), soort);
    await netjes(soort);
    // onderweg staat er soms meer in beeld
    await p.keyboard.down('KeyW');
    await stap(90);
    await p.keyboard.up('KeyW');
    await netjes(soort + ' rijdend');
  }
  const begin = (id) =>
    p.evaluate((id) => {
      __md.MI.volg(id);
      __md.MI.begin(id);
      stap(3);
    }, id);
  for (const machine of MACHINES.filter(deze)) {
    await af();
    await begin(machine);
    await wacht(() => (stap(3), __md.BK.hangt));
    await netjes(`${machine} op het erf`);
    await p.evaluate(() => {
      const { x, z } = __md.M.weiland;
      __md.R.v.neerzetten(x, z, 0);
      stap(5);
    });
    await p.keyboard.press('KeyE');
    await stap(90);
    await netjes(`${machine} aan het werk`);
    await p.keyboard.press('KeyE');
    await stap(120);
  }
  for (const werk of WERKEN) {
    await af();
    await begin(werk);
    await wacht(() => (stap(3), __md.R.v?.soort === 'trekker'));
    await stap(60);
    await netjes(werk);
  }
  await c.close();
}

try {
  if (process.env.SCHERM !== 'telefoon')
    await kijk('computer', { viewport: { width: 1200, height: 675 } }, [
      [1024, 700],
      [1366, 768],
      [1920, 1080],
    ]);
  if (process.env.SCHERM !== 'computer')
    await kijk('telefoon', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, [
      [390, 844],
      [360, 640],
      [844, 390],
      [667, 375],
      [820, 1180],
      [1180, 820],
    ]);
  console.log(gevonden.join('\n'));
  assert.deepEqual(fouten, []);
  assert.equal(gevonden.length, 0, gevonden.length + ' keer valt er iets over iets anders heen');
  console.log('alles staat vrij van elkaar');
} finally {
  await b.close();
  s.stop();
}
