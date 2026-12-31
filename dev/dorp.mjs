import { browser } from '../test/gereedschap.mjs';
import assert from 'node:assert/strict';

const kwaliteit = process.env.DEV_KWALITEIT || 'laag';
assert.ok(['laag', 'midden'].includes(kwaliteit), 'Kies laag of midden voor DEV_KWALITEIT');
console.log('Werkplaats op stand', kwaliteit === 'midden' ? 'Normaal' : 'Laag');

const wachttijd = Number(process.env.DEV_WACHT || 120000);
assert.ok(Number.isInteger(wachttijd) && wachttijd > 0 && wachttijd <= 600000, 'Ongeldige DEV_WACHT');
const b = await browser();
const pagina = await b.newPage({ viewport: { width: 640, height: 440 } });
const fouten = [];
try {
  pagina.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('favicon')) fouten.push(m.text().slice(0, 200));
  });

  pagina.on('response', (r) => {
    if (r.status() >= 400) console.log(r.url());
  });
  pagina.on('pageerror', (e) => fouten.push(e.message));
  pagina.setDefaultTimeout(wachttijd);
  await pagina.route('**/favicon.ico', (route) => route.fulfill({ status: 204 }));
  await pagina.goto('http://127.0.0.1:' + (process.env.DEV_POORT || 8081) + '/dev/?kwaliteit=' + kwaliteit);
  await pagina.waitForFunction(() => {
    const tekst = document.querySelector('output')?.textContent;
    return document.querySelector('fieldset:enabled') || tekst?.startsWith('Laden mislukt');
  });
  assert.ok(await pagina.locator('fieldset:enabled').count(), await pagina.locator('output').textContent());
  // De werkplaats gebruikt het echte spellicht, ook bij schemer en nacht.
  for (const [uur, tijd] of [
    [0, '00:00'],
    [6.25, '06:15'],
    [13, '13:00'],
    [17.75, '17:45'],
    [16, '16:00'],
  ]) {
    await pagina.locator('#tijdstip').fill(String(uur));
    assert.equal(await pagina.locator('#tijdwaarde').textContent(), tijd);
    await pagina.evaluate(
      () => new Promise((klaar) => requestAnimationFrame(() => requestAnimationFrame(() => klaar()))),
    );
  }
  const metAnimatie = new Set([
    'Maaier',
    'Hark',
    'Balenpers',
    'Kipper',
    'Maïshakselaar',
    'Gele kipper',
    'Giertank',
    'Opraapwagen',
  ]);
  const animatie = pagina.locator('#speel');
  const hoogte = new Set(['Helikopter', 'F-35', 'Chinook', 'Vrij vliegen']);
  for (const naam of [
    'Sportwagen',
    'Maaier',
    'Hark',
    'Balenpers',
    'Kipper',
    'Maïshakselaar',
    'Gele kipper',
    'Giertank',
    'Opraapwagen',
    'Trekker klein',
    'Trekker groot',
    'Helikopter',
    'F-35',
    'Chinook',
    'Fiets',
    'Vrij vliegen',
    'Lopen',
  ]) {
    const keuze = pagina.getByRole('button', { name: naam, exact: true });
    await keuze.dispatchEvent('click');
    await pagina.waitForFunction((n) => document.querySelector('output').textContent.startsWith(n), naam);
    assert.equal(await keuze.getAttribute('aria-pressed'), 'true', naam);
    assert.equal(await animatie.isVisible(), metAnimatie.has(naam), naam + ' animatieknop');
    assert.equal(await pagina.locator('#hoger').isVisible(), hoogte.has(naam), naam + ' hoogteknop');
    if (metAnimatie.has(naam)) {
      assert.equal(await animatie.getAttribute('aria-pressed'), 'false', naam + ' staat stil');
      await animatie.focus();
      await animatie.press('Space');
      assert.equal(await animatie.getAttribute('aria-pressed'), 'true', naam + ' speelt');
      await pagina.evaluate(
        () => new Promise((klaar) => requestAnimationFrame(() => requestAnimationFrame(() => klaar()))),
      );
      await animatie.click();
      assert.equal(await animatie.getAttribute('aria-pressed'), 'false', naam + ' gepauzeerd');
    }
    const model = pagina.locator('#modelgegevens');
    if (['Lopen', 'Vrij vliegen'].includes(naam)) {
      assert.equal(await model.isVisible(), false, naam + ' geen model');
    } else {
      await model.waitFor({ state: 'visible' });
      await pagina.waitForFunction(() => /^[1-9]/.test(document.querySelector('#modeltotaal').textContent));
      if (naam === 'Maïshakselaar' || naam === 'Gele kipper') {
        await model.locator('summary').click();
        const getal = naam === 'Maïshakselaar' ? '20.788 driehoeken' : '13.016 driehoeken';
        await pagina.waitForFunction((t) => document.querySelector('#modeltotaal').textContent === t, getal);
        const rij = model.locator('tbody tr', { hasText: naam === 'Maïshakselaar' ? 'trommel' : 'karwiel' });
        assert.equal(await rij.locator('td').nth(1).textContent(), '4');
        await model.locator('summary').click();
      }
    }
    const hand = pagina.locator('#machineproef');
    assert.equal(await hand.isVisible(), ['Maïshakselaar', 'Gele kipper'].includes(naam), naam + ' handstanden');
    if (await hand.isVisible()) {
      // De schuiven zijn rechtstreeks bereikbaar met het toetsenbord.
      await animatie.click();
      const schuif = hand.locator('input').first();
      await schuif.focus();
      await schuif.press('End');
      assert.equal(await animatie.getAttribute('aria-pressed'), 'false');
      assert.equal(await schuif.inputValue(), await schuif.getAttribute('max'));
      if (naam === 'Gele kipper') {
        await hand.locator('input[name="vol"]').fill('100');
        await pagina.waitForFunction(() => document.querySelector('#modeltotaal').textContent === '14.498 driehoeken');
      }
      await hand.getByRole('button', { name: 'Beginstand onderdelen' }).click();
      if (naam === 'Gele kipper')
        await pagina.waitForFunction(() => document.querySelector('#modeltotaal').textContent === '13.016 driehoeken');
      assert.equal(await schuif.inputValue(), '0');
      await animatie.click();
      assert.equal(await animatie.getAttribute('aria-pressed'), 'true');
      await animatie.click();
    }
    if (naam === 'Vrij vliegen') {
      await pagina.locator('#hoger').focus();
      await pagina.keyboard.down('Space');
      try {
        await pagina.waitForFunction(
          () => Number(document.querySelector('output').textContent.match(/Hoogte ([\d.]+)/)?.[1]) > 33,
        );
      } finally {
        await pagina.keyboard.up('Space');
      }
    }
    const tekst = await pagina.locator('output').textContent();
    assert.match(tekst, /[1-9]\d* driehoeken/);
    console.log(tekst);
  }
  assert.deepEqual(fouten, []);
} catch (e) {
  // Meld ook de zichtbare laadstatus en de browserfouten als de 3D-proef afbreekt.
  console.error(
    'Werkplaatsstatus:',
    await pagina
      .locator('output')
      .textContent({ timeout: 5000 })
      .catch(() => 'onbereikbaar'),
  );
  if (fouten.length) console.error('Browserfouten:', fouten);
  throw e;
} finally {
  await b.close();
}
