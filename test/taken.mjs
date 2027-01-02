// Het menu en de missies. Alles wat je kunt doen heeft een knop met een naam, in een menu dat uitklapt. Niets valt over iets anders heen, en een missie brengt je naar het begin en zegt wat je moet doen.
// BEELD=1 maakt plaatjes in werk/.
import assert from 'node:assert/strict';
import path from 'path';
import { WERK, browser, luister, server } from './gereedschap.mjs';

const s = await server(),
  b = await browser(),
  fouten = [];

async function pagina(opties) {
  const c = await b.newContext({ robots: 2, ...opties }),
    p = await c.newPage();
  luister(p);
  p.on('pageerror', (e) => fouten.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem('md_geluid', 'false');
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
  await p.goto(s.url);
  await p.waitForFunction(() => window.__md, null, { polling: 200, timeout: 240000 });
  await p.press('#loop', 'Enter');
  await p.waitForTimeout(500);
  p.stap = (n = 3, teken = false) => p.evaluate(([n, q]) => stap(n, q), [n, teken]);
  p.wacht = (f) => p.waitForFunction(f, null, { polling: 200, timeout: 240000 });
  p.foto = async (naam) => {
    if (process.env.BEELD !== '1') return;
    for (let i = 0; i < 3; i++) await p.stap(1, true);
    await p.screenshot({ path: path.join(WERK, `taken_${naam}.png`) });
  };
  await p.stap(8);
  await p.evaluate(() => document.querySelector('#draai button')?.click());
  await p.wacht(() => (stap(2), __md.RO && __md.BK.EK.klaar));
  await p.wacht(() => (stap(3), document.querySelectorAll('#saldi .speler').length === 3));
  return p;
}
/** wat er te zien is mag niet over elkaar heen vallen, en niet buiten beeld */
const VAK = ['#saldi', '#straat', '#missie', '#knoppen', '#vervoer', '#taken', '#k_alles', '#k_uit', '#mini', '#meter'];
const netjes = async (p, wat) => {
  await p.evaluate(() => document.querySelector('#rijhulp details')?.removeAttribute('open'));
  await p.stap(8);
  await p.waitForTimeout(330); // de balk schuift
  const fout = await p.evaluate((VAK) => {
    const L = VAK.map((k) => [k, document.querySelector(k)])
        .filter(([, el]) => el.checkVisibility() && !el.closest('.leeg'))
        .map(([k, el]) => [k, el.getBoundingClientRect()]),
      uit = [];
    L.forEach(([k, a], i) => {
      if (a.left < 0 || a.top < 0 || a.right > innerWidth + 0.5 || a.bottom > innerHeight + 0.5)
        uit.push(k + ' buiten beeld');
      for (const [l, c] of L.slice(0, i))
        if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1)
          uit.push(`${k} over ${l}`);
    });
    return uit;
  }, VAK);
  assert.deepEqual(fout, [], wat);
};
/** een telefoon speelt schermvullend, en dan mag de test de maat niet veranderen */
const maat = async (p, width, height) => {
  await p.evaluate(() => document.fullscreenElement && document.exitFullscreen());
  await p.waitForTimeout(150);
  await p.setViewportSize({ width, height });
};
const dicht = (p) => p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
/** elke knop met wat er dan opengaat */
const OPENT = {
  k_missies: '#missies',
  k_munda: '#munda',
  k_shop: '#shop',
  k_werk: '#dorpsmenu',
  k_race: '#racekies',
  k_ringen: '#ringkies',
  k_spoor: '#treinkies',
  k_gebouwen: '#dorpsmenu',
};
/** een missie uit de lijst beginnen; ze staan per soort in een la */
const kies = async (p, id) => {
  const la = p.locator(`details:has([data-missie=${id}])`);
  if (!(await la.evaluate((d) => d.open))) await la.locator('summary').click();
  await p.click(`[data-missie=${id}] button`);
};
const stapNu = (p) => p.evaluate(() => (stap(12), document.querySelector('#missie').innerText.replace(/\s+/g, ' ')));

try {
  // ---- computer ----
  {
    const p = await pagina({ viewport: { width: 1200, height: 675 } });
    // alles zit achter Menu, op Camera na
    assert.equal(await p.isVisible('#boven'), false);
    assert.ok(await p.isVisible('#k_camera'));
    await p.click('#k_alles');
    for (const id of [...Object.keys(OPENT), 'k_voetbal', 'k_gids']) {
      assert.ok(await p.isVisible('#' + id), id + ' is niet te zien');
      assert.ok((await p.innerText('#' + id)).trim().length > 2, id + ' heeft geen naam');
    }
    await p.keyboard.press('Escape');
    assert.equal(await p.isVisible('#boven'), false);
    for (const [id, venster] of Object.entries(OPENT)) {
      await p.click('#' + id);
      assert.ok(await p.isVisible(venster), `${id} opent ${venster} niet`);
      await dicht(p);
    }
    await p.click('#k_voetbal');
    await p.wacht(() => (stap(2), !document.querySelector('#vooraf').hidden));
    await p.click('#v_stop');
    // de rondleiding aan en weer uit
    await p.click('#k_gids');
    await p.stap(3);
    assert.ok(await p.isVisible('#gids'));
    await p.click('#k_gids');
    await p.stap(3);
    // een nieuwe speler heeft meteen iets te doen: lopen
    assert.match(await stapNu(p), /Loop 100 meter Loop met W A S D\. Nog 100 meter/);
    await p.foto('lopen');
    for (const [breed, hoog] of [
      [1024, 700],
      [1200, 675],
      [1366, 768],
      [1920, 1080],
    ]) {
      await p.setViewportSize({ width: breed, height: hoog });
      await netjes(p, `te voet, ${breed} breed`);
    }
    await p.setViewportSize({ width: 1200, height: 675 });
    await p.evaluate(() => __md.PR.loop(60));
    assert.match(await stapNu(p), /Nog 40 meter/);
    await p.evaluate(() => __md.PR.loop(60));
    assert.match(await stapNu(p), /Kies je volgende missie/);
    // de lijst: wat gedaan is staat op gedaan, en Begin brengt je er meteen heen
    await p.click('#missie b');
    assert.ok(await p.locator('[data-missie=lopen] button').isDisabled());
    assert.ok((await p.locator('.missielijst li').count()) >= 12);
    await p.foto('lijst');
    await kies(p, 'maaier');
    await p.wacht(() => (stap(3), __md.R.v?.soort === 'trekker' && __md.BK.metMaaier));
    assert.match(await stapNu(p), /Maai 1.000 m² gras Rijd naar het groene weiland op de kaart\. \d+ m/);
    assert.equal(await p.locator('#missie .pijl').isVisible(), true);
    await p.foto('maaien');
    for (const breed of [1024, 1200, 1366]) {
      await p.setViewportSize({ width: breed, height: 700 });
      await netjes(p, `op de trekker, ${breed} breed`);
    }
    // op het weiland: dan maaien, en de streep loopt mee met wat je maait
    await p.evaluate(() => {
      const { R, M } = __md,
        { x, z } = M.weiland;
      R.v.neerzetten(x, z, 0);
      stap(3);
    });
    assert.match(await stapNu(p), /Maaien: druk op E/);
    // een andere machine kiezen haalt de maaier eraf
    await p.evaluate(() => __md.MI.menu());
    await kies(p, 'balen');
    await p.wacht(() => (stap(3), __md.BK.metWagen));
    assert.match(await stapNu(p), /Rijd naast een baal/);
    assert.equal(await p.evaluate(() => __md.BK.metMaaier), false);
    await p.evaluate(() => __md.MI.menu());
    await kies(p, 'giertank');
    await p.wacht(() => (stap(3), __md.BK.TK.W.trekker === __md.R.v));
    assert.match(await stapNu(p), /Bemest 1.000 m² gras (Rijd naar de mestsilo|Vullen: druk op E)/);
    assert.ok(await p.isVisible('#m_giervak'));
    assert.equal(await p.evaluate(() => __md.BK.metWagen), false);
    // met de auto: de balk blijft vrij van de meters
    await p.evaluate(() => {
      __md.R.klaar();
      __md.PR.verdien(400);
      __md.PR.koop('auto');
      __md.S.zet(-20.5, 6, 0);
      stap(3);
    });
    await p.click('#k_auto');
    await p.wacht(() => (stap(3), __md.R.v?.soort === 'auto'));
    for (const breed of [1024, 1200, 1366]) {
      await p.setViewportSize({ width: breed, height: 700 });
      await netjes(p, `in de auto, ${breed} breed`);
    }
    // de vracht: vanaf waar je ook bent naar 1906, in de vrachtwagen, en dan een rit kiezen
    await p.setViewportSize({ width: 1200, height: 675 });
    await p.evaluate(() => (__md.PR.kreegWagen('kast', 'blauw'), __md.MI.menu()));
    await kies(p, 'vracht');
    await p.wacht(() => (stap(3), __md.R.v?.variant === 'bakwagen' && document.querySelector('[data-rit]')));
    await p.click('[data-rit=Maertensplein]');
    assert.match(await stapNu(p), /Breng de lading naar Maertensplein/);
    // stoppen met volgen, en dat onthouden
    await p.click('#missie .stop');
    await p.stap(8);
    assert.equal(await p.isVisible('#missie'), false);
    assert.equal(await p.evaluate(() => localStorage.getItem('md_missie')), 'null');
    await p.close();
    console.log('computer goed');
  }
  // ---- telefoon, staand en liggend ----
  {
    const p = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    assert.equal(await p.isVisible('#taken'), false);
    await p.tap('#k_alles');
    for (const id of [
      ...Object.keys(OPENT),
      'k_voetbal',
      'k_gids',
      'k_fiets',
      'k_f35',
      'k_kaart',
      'k_foto',
      'k_menu',
    ]) {
      assert.ok(await p.isVisible('#' + id), id + ' zit niet in het menu');
      const { breed, hoog, tekst } = await p.evaluate((id) => {
        const k = document.querySelector('#' + id),
          v = k.getBoundingClientRect(),
          q = k.querySelector('b');
        return { breed: v.width, hoog: v.height, tekst: q.scrollWidth - k.clientWidth };
      }, id);
      assert.ok(breed >= 44 && hoog >= 44 && tekst <= 0, `${id}: ${breed} bij ${hoog}, tekst ${tekst} te breed`);
    }
    assert.equal(await p.getAttribute('#k_alles', 'aria-expanded'), 'true');
    await p.foto('menu');
    // ernaast tikken klapt het dicht
    await p.touchscreen.tap(200, 830);
    await p.stap(2);
    assert.equal(await p.isVisible('#boven'), false);
    // en kiezen ook
    await p.tap('#k_missies');
    assert.ok(await p.isVisible('#missies'));
    assert.equal(await p.evaluate(() => document.querySelector('#boven').classList.contains('open')), false);
    for (const breed of [390, 320, 520]) {
      await maat(p, breed, 844);
      assert.ok(
        await p.locator('#missies').evaluate((d) => d.scrollWidth <= d.clientWidth),
        'Missies schuiven buiten beeld op ' + breed + ' pixels',
      );
    }
    await dicht(p);
    for (const [breed, hoog] of [
      [390, 844],
      [360, 640],
      [844, 390],
      [667, 375],
    ]) {
      await maat(p, breed, hoog);
      await netjes(p, `telefoon te voet, ${breed} bij ${hoog}`);
    }
    await maat(p, 390, 844);
    await p.tap('#k_trekker');
    await p.wacht(() => (stap(3), __md.R.v?.soort === 'trekker'));
    for (const [breed, hoog] of [
      [390, 844],
      [844, 390],
    ]) {
      await maat(p, breed, hoog);
      await netjes(p, `telefoon op de trekker, ${breed} bij ${hoog}`);
    }
    // uitstappen kan met een tik
    await p.tap('#k_uit');
    await p.wacht(() => (stap(3), !__md.R.v));
    assert.equal(await p.isVisible('#k_uit'), false);
    await p.close();
    console.log('telefoon goed');
  }
  assert.deepEqual(fouten, []);
} finally {
  await b.close();
  s.stop();
}
