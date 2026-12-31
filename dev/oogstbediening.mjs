// Echte dorpsomgeving op een nagebootste telefoon. Er worden geen spelbestanden aangepast.
import { browser } from '../test/gereedschap.mjs';
import assert from 'node:assert/strict';

const b = await browser();
try {
  const pagina = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  pagina.setDefaultTimeout(120000);
  const fouten = [];
  pagina.on('pageerror', (e) => fouten.push(e.message));
  // Een bestaande spelstand mag door de werkplaats niet gewijzigd worden.
  const spel = {
    md_progressie: JSON.stringify({ geld: 235, voertuigen: ['trekker'], missies: {}, stand: { balen: 3 } }),
    md_kw: JSON.stringify('midden'),
    md_jaar: JSON.stringify('winter'),
  };
  await pagina.addInitScript((waarden) => {
    if (sessionStorage.getItem('oogstproef')) return;
    for (const [k, v] of Object.entries(waarden)) localStorage.setItem(k, v);
    sessionStorage.setItem('oogstproef', '1');
  }, spel);
  await pagina.route('**/favicon.ico', (r) => r.fulfill({ status: 204 }));
  await pagina.goto('http://127.0.0.1:' + (process.env.DEV_POORT || 8081) + '/dev/?kwaliteit=laag');
  await pagina.waitForSelector('fieldset:enabled');

  const kies = async (naam) => {
    const knop = pagina.getByRole('button', { name: naam, exact: true });
    await knop.tap();
    await pagina.waitForFunction(
      (n) => !document.querySelector('fieldset').disabled && document.querySelector('output').textContent.startsWith(n),
      naam,
    );
    assert.equal(await knop.getAttribute('aria-pressed'), 'true');
  };
  const hand = pagina.locator('#machineproef'),
    animatie = pagina.locator('#speel'),
    model = pagina.locator('#modelgegevens');
  const getal = (t) => pagina.waitForFunction((v) => document.querySelector('#modeltotaal').textContent === v, t);
  async function schuif(sleutel, uiteinde) {
    const invoer = hand.locator('input[name="' + sleutel + '"]');
    await invoer.scrollIntoViewIfNeeded();
    const vak = await invoer.boundingBox();
    assert.ok(vak && vak.x >= 0 && vak.x + vak.width <= 390, sleutel + ' buiten scherm');
    await pagina.touchscreen.tap(vak.x + (uiteinde === 'max' ? vak.width - 2 : 2), vak.y + vak.height / 2);
    assert.equal(await invoer.inputValue(), await invoer.getAttribute(uiteinde), sleutel + ' aangeraakt');
    assert.equal(await animatie.getAttribute('aria-pressed'), 'false', 'aanraken stopt animatie');
  }
  async function standen(verwacht) {
    for (const [sleutel, waarde] of Object.entries(verwacht)) {
      assert.equal(await hand.locator('input[name="' + sleutel + '"]').inputValue(), String(waarde), sleutel);
    }
    assert.equal(await hand.locator('input').count(), Object.keys(verwacht).length);
  }

  await kies('Maïshakselaar');
  await getal('20.788 driehoeken');
  await animatie.tap();
  assert.equal(await animatie.getAttribute('aria-pressed'), 'true');
  await schuif('pijp', 'max');
  await schuif('klep', 'max');
  await schuif('laag', 'max');
  await schuif('toeren', 'max');
  await standen({ pijp: 110, klep: 100, laag: 100, toeren: 100 });
  // Zonder eerst terug te zetten, wisselen naar een andere machine.
  await kies('Gele kipper');
  await standen({ kiep: 0, vol: 0 });
  await getal('13.016 driehoeken');
  await schuif('kiep', 'max');
  await schuif('vol', 'max');
  await getal('14.498 driehoeken');
  await model.locator('summary').tap();
  const rij = model.locator('tbody tr', { hasText: 'vracht' });
  assert.equal(await rij.locator('td').nth(1).textContent(), '1');
  await kies('Maïshakselaar');
  await standen({ pijp: 0, klep: 30, laag: 0, toeren: 0 });
  await getal('20.788 driehoeken');
  await kies('Gele kipper');
  await standen({ kiep: 0, vol: 0 });
  await getal('13.016 driehoeken');
  await schuif('vol', 'max');
  await getal('14.498 driehoeken');
  await hand.getByRole('button', { name: 'Beginstand onderdelen' }).tap();
  await standen({ kiep: 0, vol: 0 });
  await getal('13.016 driehoeken');
  await kies('Lopen');
  assert.equal(await hand.isVisible(), false);
  assert.equal(await model.isVisible(), false);
  assert.deepEqual(await pagina.evaluate(() => Object.fromEntries(Object.entries(localStorage))), spel);

  await pagina.reload();
  await pagina.waitForSelector('fieldset:enabled');
  assert.deepEqual(await pagina.evaluate(() => Object.fromEntries(Object.entries(localStorage))), spel);
  assert.deepEqual(fouten, []);
  console.log('Aanraakbediening, machinewissels en ongewijzigde spelopslag geslaagd');
} finally {
  await b.close();
}
