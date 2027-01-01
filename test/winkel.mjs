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
    // wat je nog niet hebt staat alleen in de shop
    for (const id of ['b_auto', 'b_motorfiets', 'b_f35']) assert.equal(await p.isVisible('#' + id), false, id);
    if (mobiel) await klik('#loop');
    else await p.press('#loop', 'Enter');
    await p.waitForTimeout(500);
    assert.ok(await p.evaluate(() => !__md.S.fiets && !__md.R.v));
    await klik('#k_alles');
    for (const id of ['vervoer', 'k_auto', 'k_ringen']) assert.equal(await p.isVisible('#' + id), false, id);
    await klik('#k_shop');
    assert.ok(await p.isVisible('#shop'));
    assert.equal(await p.locator('#shoplijst button:enabled').count(), 0);
    await klik('#shop .dicht');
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
      await klik('#k_shop');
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
    // welke trekker je waarmee verdient staat bij de missies
    await klik('#shopmissies');
    for (const [id, naam] of [
      ['balen', 'Akkerpro|Field Pro'],
      ['gelekipper', 'Ultra'],
    ])
      assert.match(await p.textContent(`[data-missie=${id}]`), new RegExp(naam));
    await klik('#missies .dicht');
    await p.evaluate(() => document.querySelector('#k_menu').click());
    for (const vorm of ['akkerpro', 'ultra', 'vierwieler'])
      assert.ok(await p.isDisabled('#trekkermenu option[value="' + vorm + '"]'));
    await klik('#menu .dicht');
    await p.evaluate(() => document.querySelector('#k_shop').click());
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
    await klik('#k_shop');
    assert.match(await p.textContent(fiets), mobiel ? /Owned/ : /In bezit/);
    assert.equal((await lees()).geld, 0);
    {
      // De afleverbeweging zelf wordt in balen.mjs getest. Volg hier de teller via het erf tot aan de kassa.
      await klik('#shop .dicht');
      if (mobiel) await p.setViewportSize({ width: 667, height: 375 });
      // zonder eigen trekker opent de shop
      assert.equal(await p.isVisible('#k_trekker'), false);
      if (!mobiel) await p.keyboard.press('x');
      else await p.evaluate(() => document.querySelector('#k_trekker').click());
      assert.ok(await p.isVisible('#shop'));
      await p.evaluate(() => {
        document.querySelector('#shop').close();
        __md.PR.verdien(350);
        __md.PR.koop('trekker');
        // buiten de shop om gekocht, dus de knop staat nog niet in het menu
        document.querySelector('#k_trekker').click();
      });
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
      await p.evaluate(() => document.querySelector('#k_menu').click());
      assert.equal(await p.inputValue('#trekkermenu'), 'ultra');
      await p.selectOption('#trekkermenu', 'akkerpro');
      await p.waitForFunction(() => __md.R.v.vorm === 'akkerpro' && !__md.R.wacht, null, { polling: 100 });
      assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('md_trekker'))), 'akkerpro');
      await p.selectOption('#trekkermenu', 'ultra');
      await p.waitForFunction(() => __md.R.v.vorm === 'ultra' && !__md.R.wacht, null, { polling: 100 });
      assert.equal((await lees()).geld, 470);
      await klik('#menu .dicht');
      if (mobiel) {
        await klik('#k_shop');
      } else await p.keyboard.press('Shift+g');
      // van de shop naar de missies en weer terug
      await klik('#shopmissies');
      assert.ok((await p.isVisible('#missies')) && !(await p.isVisible('#shop')));
      await klik('#missies .dicht');
      await p.evaluate(() => document.querySelector('#k_shop').click());
      assert.ok(await p.isVisible('#shop'));
      assert.ok(await p.isVisible('#shop'));
      await klik('[data-voertuig="auto"]');
      await klik('#shopja');
      assert.equal((await lees()).geld, 290);
      assert.deepEqual((await lees()).voertuigen, ['fiets', 'trekker', 'auto']);
    }
    // Ook na een rit met de trein klopt het saldo meteen.
    await klik('#shop .dicht');
    const saldo = (await lees()).geld;
    await p.evaluate(() => __md.PR.trein(0, 3));
    const bedrag = '€' + (saldo + 240);
    await klik('#k_shop');
    assert.ok((await p.textContent('#shopgeld')).endsWith(bedrag));
    // De motor is naast de auto te koop en te besturen, ook zonder eigen auto.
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
