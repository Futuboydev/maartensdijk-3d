// Als nieuwe speler vanaf het startscherm sparen, annuleren, kopen en opnieuw beginnen.
import assert from 'node:assert/strict';
import { browser, server } from './gereedschap.mjs';
import { startscherm } from './startscherm.mjs';

const s = await server(),
  b = await browser({ leeg: true });
try {
  for (const mobiel of [false, true]) {
    const p = await b.newPage(
      mobiel
        ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
        : { viewport: { width: 1000, height: 700 } },
    );
    p.setDefaultTimeout(120000);
    const fouten = [];
    p.on('pageerror', (e) => fouten.push(e.message));
    await p.addInitScript((mobiel) => {
      // Net als in ui.mjs de afmetingen zelf kiezen, ook na een verzoek om volledig scherm.
      Element.prototype.requestFullscreen = async () => {};
      if (window.ScreenOrientation) ScreenOrientation.prototype.lock = async () => {};
      let rij = [],
        tijd = 0;
      window.requestAnimationFrame = (f) => rij.push(f);
      window.stap = () => {
        tijd = Math.max(performance.now(), tijd + 250);
        const vorige = rij;
        rij = [];
        for (const f of vorige) f(tijd);
      };
      localStorage.setItem('md_kw', '"laag"');
      localStorage.setItem('md_geluid', 'false');
      if (mobiel) localStorage.setItem('md_taal', '"en"');
    }, mobiel);
    const klik = (sel) => (mobiel ? p.tap(sel) : p.click(sel));
    const wacht = () => p.waitForFunction(() => window.__md, null, { polling: 100, timeout: 120000 });
    const lees = () => p.evaluate(() => JSON.parse(localStorage.getItem('md_progressie')));
    await p.goto(s.url);
    await wacht();
    await startscherm(p, mobiel, false);
    await klik('#b_motorfiets');
    assert.ok(await p.isVisible('#shop[open]'));
    assert.match(await p.textContent('#shopbericht'), mobiel ? /€110 more.*Motorcycle/ : /€110 nodig.*Motorfiets/);
    await klik('#shop .dicht');
    assert.ok(await p.isVisible('#begin'));
    await klik('#b_auto');
    assert.ok(await p.isVisible('#shop'));
    assert.equal(await p.locator('#shoplijst button:enabled').count(), 0);
    assert.match(await p.textContent('#shopbericht'), mobiel ? /€180 more/ : /€180 nodig/);
    await klik('#shop .dicht');
    if (mobiel) await klik('#loop');
    else await p.press('#loop', 'Enter');
    await p.waitForTimeout(500);
    assert.ok(await p.evaluate(() => !__md.S.fiets && !__md.R.v));
    // De echte looplus op een kort vrij stukje weg. Kaartsprongen tellen niet mee.
    await p.evaluate(() => {
      const { S, M } = __md,
        teken = M.teken;
      M.teken = () => {};
      S.zet(-20, 6, Math.PI / 2);
      stap();
      for (let i = 0; i < 120; i++) {
        S.zet(-20, 6, Math.PI / 2);
        S.t.v = S.t.snel = 1;
        stap();
      }
      S.stop();
      M.teken = teken;
      M.R.getContext().finish();
    });
    assert.equal((await lees()).geld, 40);
    if (mobiel) {
      await p.setViewportSize({ width: 667, height: 375 });
      await klik('#k_fiets');
    } else await p.keyboard.press('f');
    const fiets = '[data-voertuig="fiets"]';
    assert.ok(await p.isVisible('#shop'));
    assert.equal(await p.textContent('#shopgeld'), mobiel ? 'Balance: €40' : 'Saldo: €40');
    assert.ok(
      await p.evaluate(() => {
        const d = document.querySelector('#shop');
        return d.scrollWidth === d.clientWidth && d.offsetWidth <= innerWidth && d.offsetHeight <= innerHeight;
      }),
    );
    for (const vorm of ['akkerpro', 'ultra', 'vierwieler'])
      assert.ok(await p.isDisabled('#trekkershop option[value="' + vorm + '"]'));
    await klik(fiets);
    assert.ok(await p.isVisible('#shopvraag'));
    assert.equal((await lees()).geld, 40);
    if (mobiel) await klik('#shopnee');
    else await p.keyboard.press('Escape');
    assert.ok(await p.isVisible('#shoplijst'));
    assert.equal((await lees()).geld, 40);
    await klik(fiets);
    await klik('#shopja');
    assert.equal((await lees()).geld, 0);
    assert.deepEqual((await lees()).voertuigen, ['fiets']);
    assert.equal(await p.isDisabled(fiets), true);
    await klik('#shop .dicht');
    if (mobiel) await p.setViewportSize({ width: 390, height: 844 });
    // Dezelfde startplek, nu via een gedeelde link.
    await p.evaluate(() => history.replaceState(null, '', '#-20.5,-6,268.6'));
    await p.reload({ waitUntil: 'domcontentloaded' });
    await wacht();
    await startscherm(p, mobiel, true);
    if (mobiel) await klik('#loop');
    else await p.press('#loop', 'Enter');
    await p.waitForTimeout(500);
    await klik('#k_fiets');
    assert.equal(await p.evaluate(() => __md.S.fiets), true);
    await klik('#k_fiets');
    await klik('#k_menu');
    await klik('#shopknop');
    assert.match(await p.textContent(fiets), mobiel ? /Owned/ : /In bezit/);
    assert.equal((await lees()).geld, 0);
    {
      // De afleverbeweging zelf wordt in balen.mjs getest. Volg hier de teller via het erf tot aan de kassa.
      await klik('#shop .dicht');
      if (mobiel) await p.setViewportSize({ width: 667, height: 375 });
      // zonder eigen trekker opent de shop
      await klik('#k_trekker');
      assert.ok(await p.isVisible('#shop'));
      await p.evaluate(() => {
        document.querySelector('#shop').close();
        __md.PR.verdien(350);
        __md.PR.koop('trekker');
      });
      await klik('#k_trekker');
      await p.waitForFunction(() => __md.R.v?.soort === 'trekker' && __md.BK.klaar, null, {
        polling: 100,
      });
      await p.evaluate(() => {
        const { BK, M } = __md,
          teken = M.teken;
        M.teken = () => {};
        stap();

        BK.B.gebracht += 8;
        for (let i = 0; i < 10; i++) stap();
        M.teken = teken;
      });
      assert.equal((await lees()).geld, 250);
      assert.equal((await lees()).stand.balen, 8);
      // Vrijgespeelde uitvoeringen zijn direct te kiezen via dezelfde bediening, zonder aanschaf.
      await p.evaluate(() => {
        __md.R.v.neerzetten(-23.2, -145.2, (-77 * Math.PI) / 180);
        __md.R.v.v = 0;
      });
      const wissel = () => (mobiel ? klik('#d_vorm') : p.keyboard.press('y'));
      await p.evaluate(() => (__md.R.v.v = 4));
      await wissel();
      assert.equal(await p.evaluate(() => __md.R.v.vorm), 'groot', 'niet wisselen tijdens het rijden');
      await p.evaluate(() => (__md.R.v.v = 0));
      await wissel();
      await p.waitForFunction(() => __md.R.v.vorm === 'akkerpro', null, { polling: 100 });
      assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('md_trekker'))), 'akkerpro');
      // De balen kunnen er al zijn terwijl de kippers nog laden.
      await p.waitForFunction(() => (stap(), __md.BK.EK.klaar && __md.BK.GK.klaar), null, { polling: 150 });
      await p.evaluate(() => {
        const { BK, M } = __md,
          teken = M.teken;
        M.teken = () => {};
        BK.GK.W.vrachten++;
        for (let i = 0; i < 10; i++) stap();
        M.teken = teken;
      });
      assert.equal((await lees()).geld, 470);
      await wissel();
      await p.waitForFunction(() => __md.R.v.vorm === 'ultra', null, { polling: 100 });
      assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('md_trekker'))), 'ultra');
      if (mobiel) {
        await klik('#k_menu');
        await klik('#shopknop');
      } else await p.keyboard.press('Shift+g');
      assert.ok(await p.isVisible('#shop'));
      assert.equal(await p.inputValue('#trekkershop'), 'ultra');
      await p.selectOption('#trekkershop', 'akkerpro');
      await p.waitForFunction(() => __md.R.v.vorm === 'akkerpro' && !__md.R.wacht, null, { polling: 100 });
      assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('md_trekker'))), 'akkerpro');
      await p.selectOption('#trekkershop', 'ultra');
      await p.waitForFunction(() => __md.R.v.vorm === 'ultra' && !__md.R.wacht, null, { polling: 100 });
      assert.equal((await lees()).geld, 470);
      assert.match(
        await p.textContent('#shopmissies'),
        mobiel ? /Ultra tractor available/ : /Ultra-trekker beschikbaar/,
      );
      await klik('[data-voertuig="auto"]');
      await klik('#shopja');
      assert.equal((await lees()).geld, 290);
      assert.deepEqual((await lees()).voertuigen, ['fiets', 'trekker', 'auto']);
    }
    // Ook na een rit met de trein klopt het saldo op de menuknop al vóór je de winkel opent.
    await klik('#shop .dicht');
    const saldo = (await lees()).geld;
    await p.evaluate(() => __md.PR.trein(0, 3));
    await klik('#k_menu');
    const bedrag = '€' + (saldo + 240);
    assert.ok((await p.textContent('#shopknop')).endsWith(bedrag));
    await klik('#shopknop');
    assert.ok((await p.textContent('#shopgeld')).endsWith(bedrag));
    // De motor is naast de auto te koop en te besturen, ook zonder eigen auto.
    await klik('#shop .dicht');
    await klik('#k_motorfiets');
    await klik('[data-voertuig="motorfiets"]');
    await klik('#shopja');
    assert.equal((await lees()).geld, saldo + 240 - 110);
    await klik('#shop .dicht');
    await klik('#k_motorfiets');
    await p.waitForFunction(() => __md.R.v?.variant === 'motorfiets', null, { polling: 100 });
    assert.equal(await p.getAttribute('#k_motorfiets', 'aria-pressed'), 'true');
    assert.equal(await p.getAttribute('#k_auto', 'aria-pressed'), 'false');
    if (mobiel) {
      await p.setViewportSize({ width: 360, height: 640 });
      await klik('#k_motorfiets');
    } else await p.keyboard.press('r');
    assert.ok(await p.evaluate(() => !__md.R.v));
    assert.equal(await p.getAttribute('#k_motorfiets', 'aria-pressed'), 'false');
    assert.equal(await p.isVisible('#shop'), false);
    await p.reload({ waitUntil: 'domcontentloaded' });
    await wacht();
    assert.equal(await p.evaluate(() => __md.R.vorm), 'ultra');
    await klik('#loop');
    await klik('#k_menu');
    assert.equal(await p.inputValue('#trekkermenu'), 'ultra');
    await p.selectOption('#trekkermenu', 'akkerpro');
    await p.waitForFunction(() => __md.R.vorm === 'akkerpro' && !__md.R.wacht, null, { polling: 100 });
    assert.ok(await p.evaluate(() => !__md.R.v));
    assert.deepEqual(fouten, []);
    await p.close();
    console.log(mobiel ? 'Telefoon: goed' : 'Computer: goed');
  }
} finally {
  await b.close();
  s.stop();
}
