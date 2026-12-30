// Telt in de werkplaats of het beeld op stand Normaal onder de driehoekengrens blijft. Altijd op dezelfde plek en hetzelfde uur,
// en pas als het hele dorp geladen is: zolang er huizen bij komen, zegt de telling niets.
//   node dev/driehoekgrens.mjs                    de keuzes die er eerder boven zaten
//   ALLES=1 node dev/driehoekgrens.mjs            elke keuze
//   node dev/driehoekgrens.mjs "Vrij vliegen"     alleen die
import { context } from 'esbuild';
import assert from 'node:assert/strict';
import { bouwopties } from './bouwopties.mjs';
import { browser } from '../test/gereedschap.mjs';
import { GRENS } from '../test/zwaar.mjs';

const UITSCHIETER = 1.06, // een beeld waarin een stuk schaduw of spiegeling meegaat mag iets hoger, net als in test/rijlicht.mjs
  AANLOOP = 30, // zoveel beelden heeft hij hooguit nodig om bij te sturen nadat je iets anders kiest
  METEN = 60,
  ZWAAR = ['Sportwagen', 'Trekker groot', 'Helikopter', 'Chinook', 'Fiets', 'Vrij vliegen'];

const bouw = await context(bouwopties),
  { port } = await bouw.serve({ host: '127.0.0.1', port: 0, servedir: 'public' }),
  b = await browser(),
  te = [];
try {
  // minder beeldpunten scheelt tijd en verandert niets aan het aantal driehoeken
  const p = await b.newPage({ viewport: { width: 640, height: 440 }, deviceScaleFactor: 0.5 }),
    fouten = [];
  p.on('pageerror', (e) => fouten.push(e.message));
  p.setDefaultTimeout(500000);
  await p.route('**/favicon.ico', (r) => r.fulfill({ status: 204 }));
  await p.goto(`http://127.0.0.1:${port}/dev/?kwaliteit=midden`);
  await p.waitForSelector('fieldset:enabled');
  await p.waitForFunction(() => document.querySelector('canvas').dataset.dorp === 'compleet', null, { polling: 500 });
  await p.locator('#tijdstip').fill('16');
  await p.locator('#jaar').selectOption('zomer');
  const plek = await p.locator('#plek option:checked').textContent(),
    alle = await p.locator('#lijst button').allTextContents(),
    kies = process.argv.slice(2),
    namen = kies.length ? kies : process.env.ALLES ? alle : ZWAAR;
  console.log(`${plek}, zomer, 16:00, stand Normaal`);
  for (const naam of namen) {
    assert.ok(alle.includes(naam), 'Onbekende keuze: ' + naam);
    await p.getByRole('button', { name: naam, exact: true }).dispatchEvent('click');
    await p.waitForFunction(
      (n) =>
        document.querySelector('fieldset:enabled') &&
        document.querySelector('output').textContent.startsWith(n + '  ·'),
      naam,
    );
    const n = await p.evaluate(
      (aantal) =>
        new Promise((klaar) => {
          const uit = [];
          requestAnimationFrame(function tel() {
            uit.push(Number(document.querySelector('output').textContent.match(/(\d+) driehoeken/)?.[1]));
            if (uit.length < aantal) requestAnimationFrame(tel);
            else klaar(uit);
          });
        }),
      AANLOOP + METEN,
    );
    const m = n.slice(AANLOOP).sort((a, b) => a - b),
      [midden, top] = [m[m.length >> 1], m.at(-1)];
    assert.ok(m[0] > 1000, naam + ': er is niets geteld');
    console.log(
      `${naam.padEnd(15)} mediaan ${midden}, hoogste ${top}, tijdens de aanloop ${Math.max(...n.slice(0, AANLOOP))}`,
    );
    if (midden > GRENS || top > GRENS * UITSCHIETER) te.push(naam);
  }
  assert.deepEqual(fouten, []);
} finally {
  await b.close();
  await bouw.dispose();
}
assert.deepEqual(te, [], `Boven de ${GRENS} driehoeken: ${te.join(', ')}`);
console.log('goed');
