// Speel vanaf het beginscherm zonder verbinding met een andere speler.
import assert from 'node:assert/strict';
import { browser, server } from './gereedschap.mjs';
const s = await server(),
  b = await browser();
try {
  const p = await b.newPage({ viewport: { width: 980, height: 740 } }),
    fouten = [];
  p.on('pageerror', (e) => {
    fouten.push(e.message);
    console.error(e.message);
  });
  await p.addInitScript(() => {
    localStorage.setItem('md_sandbox_kw', '"laag"');
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem('md_geluid', 'false');
    let rij = [],
      tijd = 0;
    window.requestAnimationFrame = (f) => rij.push(f);
    window.stap = (n = 1) => {
      const { M } = __md,
        teken = M.teken;
      // Het ruimtelijke geluid gebruikt ook zonder beeld de positie en kijkrichting van de camera.
      M.teken = (x, y, z, kijk) => {
        M.cam.position.set(x, y, z);
        M.kijk = kijk;
      };
      for (let i = 0; i < n; i++) {
        tijd = Math.max(performance.now(), tijd + 1000 / 60);
        const vorige = rij;
        rij = [];
        for (const f of vorige) f(tijd);
      }
      M.teken = teken;
    };
  });
  const wacht = (f) => p.waitForFunction(f, null, { polling: 100, timeout: 120000 });
  const klik = async (sel) => {
    await p.locator(sel).click({ timeout: 60000 });
  };
  const stap = () => p.evaluate(() => stap(3));
  const geld = () => p.evaluate(() => __md.PR.geld);
  await p.goto(s.url);
  await wacht(() => window.__md);
  await klik('#b_samen');
  await klik('#sm_robot');
  await klik('#dorpsraad .aantallen button:nth-child(3)');
  await klik('#raad_start');
  assert.equal(await p.locator('.raadkaart button').count(), 12);
  assert.equal(await p.locator('.raadspelers section').count(), 4);
  await klik('[data-zet=akker]');
  assert.equal(await p.evaluate(() => __md.dorp.raad.g.zetten.length), 4);
  if (process.env.BEELD === '1') await p.screenshot({ path: 'werk/raad.png' });
  await p.setViewportSize({ width: 375, height: 667 });
  assert.ok(
    await p.evaluate(() => {
      const d = document.querySelector('#dorpsraad');
      return d.scrollWidth <= d.clientWidth + 1;
    }),
  );
  if (process.env.BEELD === '1') await p.screenshot({ path: 'werk/raadmobiel.png' });
  for (let i = 1; i < 14; i++) await klik('[data-zet=werk]');
  assert.match(await p.textContent('#dorpsraad h2'), /Winnaar/);
  await klik('#dorpsraad .dicht');
  assert.equal(await geld(), 0);
  console.log('Robotpartij goed');
  await p.setViewportSize({ width: 980, height: 720 });
  await p.waitForTimeout(500);
  await stap();
  await klik('#k_dorp');
  await klik('#naar_werk');
  await klik('#naar_fabriek');
  await wacht(() => Math.abs(__md.S.x + 1282) < 1);
  await stap();
  for (const [i, lijn] of [
    ['Mengen', 'Vullen', 'Verpakken'],
    ['Mengen', 'Malen', 'Portioneren', 'Verpakken'],
  ].entries()) {
    await klik('#vracht');
    await klik('[data-product="' + i + '"]');
    await klik('[data-stap=Verpakken]');
    for (const stap of lijn) await klik('[data-stap=' + stap + ']');
  }
  assert.equal(await geld(), 145);
  await p.evaluate(() => __md.PR.verdien(55));
  await klik('#k_dorp');
  await klik('#naar_panden');
  await klik('[data-vastgoed=studio]');
  await p.getByRole('button', { name: 'Kopen', exact: true }).click();
  assert.equal(await geld(), 0);
  await p.getByRole('button', { name: 'Huur innen', exact: true }).click();
  assert.equal(await geld(), 15);
  await p.getByRole('button', { name: 'Huur innen', exact: true }).click();
  assert.equal(await geld(), 15);
  await klik('[data-verkoop=studio]');
  await p.getByRole('button', { name: 'Verkopen', exact: true }).click();
  await klik('#munda header button');
  assert.equal(await geld(), 175);
  console.log('Productielijn, kopen, verhuren en verkopen goed');
  await klik('#vracht');
  await klik('#leen_wagen');
  await wacht(() => __md.R.v?.variant === 'vrachtwagen');
  await stap();
  await klik('#vracht');
  await klik('[data-rit=Tolakkerweg]');
  assert.ok(await p.evaluate(() => !!__md.dorp.rit));
  await p.evaluate(() => {
    __md.dorp.onderbreek();
    stap(2);
  });
  assert.equal(await p.evaluate(() => !!__md.dorp.rit), false);
  assert.equal(await geld(), 175);
  await p.evaluate(() => {
    __md.R.klaar();
    stap(3);
  });
  await klik('#k_dorp');
  await klik('#naar_motor');
  await klik('[data-voertuig=motorfiets]');
  await klik('#shopja');
  await klik('#shop .dicht');
  await klik('#k_dorp');
  await klik('#naar_motor');
  await wacht(() => __md.R.v?.variant === 'motorfiets');
  await stap();
  await p.evaluate(() => {
    document.querySelector('#rijhulp details').open = false;
  });
  await klik('#rijhulp summary');
  assert.ok(await p.isVisible('#rijhulp p:first-child'));
  assert.equal(await geld(), 65);
  console.log('Voertuigen en bediening goed');
  await p.evaluate(() => {
    __md.R.klaar();
    stap(3);
  });
  await klik('#k_dorp');
  await klik('#naar_deuren');
  assert.equal(await p.locator('#dorpsmenu .keuzes button').count(), 9);
  await klik('#dorpsmenu .keuzes button:first-child');
  await wacht(() => __md.KH && Math.abs(__md.S.x + 1265) < 1);
  await stap();
  await p.keyboard.press('e');
  await wacht(() => __md.KH.beeld);
  await p.evaluate(() => stap(200));
  await p.keyboard.press('e');
  assert.ok(await p.evaluate(() => __md.KH.zit));
  await p.evaluate(() => {
    const beeld = __md.KH.beeld;
    beeld.visite([1, 2, 3, 4, 5].map((id) => ({ id, saldo: { stoel: 1 + (id % 3) } })));
    stap(90);
    if (beeld.bezoek.size !== 5) throw new Error('Zitplaatsen ontbreken');
    beeld.visite([]);
    if ([...beeld.bezoek.values()].some((p) => p.g.visible)) throw new Error('Bezoek blijft zichtbaar');
  });
  assert.deepEqual(fouten, []);
  console.log('Ingangen en tafel goed');
  const normaal = await p.evaluate(() => localStorage.getItem('md_progressie'));
  await p.goto(s.url + '?modus=sandbox');
  await wacht(() => window.__md);
  await p.press('#b_motorfiets', 'Enter');
  await wacht(() => __md.R.v?.variant === 'motorfiets');
  await stap();
  assert.ok(await p.evaluate(() => __md.PR.mag('f35') && __md.PR.mag('motorfiets') && __md.PR.sandbox));
  await p.keyboard.press('m');
  assert.ok(await p.isVisible('#kaart'));
  await p.keyboard.press('m');
  await klik('#k_auto');
  await wacht(() => __md.R.v?.variant === 'auto');
  assert.equal(await p.getAttribute('#k_motorfiets', 'aria-pressed'), 'false');
  assert.equal(await p.getAttribute('#k_auto', 'aria-pressed'), 'true');
  await p.keyboard.press('Shift+r');
  await wacht(() => __md.R.v?.variant === 'motorfiets');
  await p.keyboard.down('w');
  const afstand = await p.evaluate(() => {
    const { x, z } = __md.R.v;
    stap(90);
    return Math.hypot(__md.R.v.x - x, __md.R.v.z - z);
  });
  await p.keyboard.up('w');
  assert.ok(afstand > 1, 'De motorfiets rijdt niet weg');
  await klik('#k_motorfiets');
  await p.evaluate(() => stap(240));
  assert.ok(await p.evaluate(() => !__md.R.v));
  await klik('#k_dorp');
  await klik('#naar_panden');
  await klik('[data-vastgoed=landhuis]');
  await p.getByRole('button', { name: 'Kopen', exact: true }).click();
  assert.equal(await geld(), 0);
  assert.equal(await p.evaluate(() => localStorage.getItem('md_progressie')), normaal);
  assert.deepEqual(fouten, []);
  console.log('Sandbox goed');
} finally {
  await b.close();
  s.stop();
}
