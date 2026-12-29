// Meet de zichtbare werklastteller van de werkplaats op een vaste plek, zonder spel- of beeldcode te wijzigen.
import assert from 'node:assert/strict';
import { browser } from '../test/gereedschap.mjs';

const keuzes = [
  'Sportwagen',
  'Trekker groot',
  'Helikopter',
  'Chinook',
  'Fiets',
  'Vrij vliegen',
  'Maïshakselaar',
  'Gele kipper',
];
const namen = process.argv.length > 2 ? process.argv.slice(2) : keuzes;
assert.ok(
  namen.every((naam) => keuzes.includes(naam)) && new Set(namen).size === namen.length,
  'Kies een of meer bekende voertuigen, zonder herhaling',
);
const wachttijd = Number(process.env.DEV_WACHT || 300000);
assert.ok(Number.isInteger(wachttijd) && wachttijd > 0 && wachttijd <= 600000, 'Ongeldige DEV_WACHT');
const grens = 450000;
const opwarmen = 30;
const meten = 30;
const b = await browser();
const pagina = await b.newPage({ viewport: { width: 640, height: 440 } });
const fouten = [];
try {
  pagina.setDefaultTimeout(wachttijd);
  pagina.on('pageerror', (e) => fouten.push(e.message));
  pagina.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('favicon')) fouten.push(m.text());
  });
  await pagina.route('**/favicon.ico', (r) => r.fulfill({ status: 204 }));
  await pagina.goto('http://127.0.0.1:' + (process.env.DEV_POORT || 8081) + '/dev/?kwaliteit=midden');
  await pagina.waitForFunction(
    () =>
      document.querySelector('fieldset:enabled') ||
      document.querySelector('output')?.textContent.startsWith('Laden mislukt'),
  );
  assert.ok(await pagina.locator('fieldset:enabled').count(), await pagina.locator('output').textContent());
  await pagina.locator('#tijdstip').fill('16');
  await pagina.locator('#jaar').selectOption('zomer');
  assert.equal(await pagina.locator('#tijdwaarde').textContent(), '16:00');
  const plek = await pagina.locator('#plek option:checked').textContent();
  console.log(`Normaal, 640 × 440, ${plek}, zomer 16:00; ${opwarmen} aanloopbeelden + ${meten} meetbeelden per keuze.`);

  const samenvatting = (reeks) => {
    const gesorteerd = [...reeks].sort((a, b) => a - b);
    const midden = Math.floor(gesorteerd.length / 2);
    return {
      min: gesorteerd[0],
      mediaan: gesorteerd.length % 2 ? gesorteerd[midden] : (gesorteerd[midden - 1] + gesorteerd[midden]) / 2,
      max: gesorteerd.at(-1),
      boven: reeks.filter((n) => n > grens).length,
    };
  };

  for (const naam of namen) {
    const knop = pagina.getByRole('button', { name: naam, exact: true });
    await knop.dispatchEvent('click');
    await pagina.waitForFunction(
      (n) =>
        document.querySelector('fieldset:enabled') &&
        document.querySelector('output').textContent.startsWith(n + '  ·  '),
      naam,
    );
    assert.equal(await knop.getAttribute('aria-pressed'), 'true', naam);
    // De werkplaats werkt de teller iedere animatieframe bij. Lees hem op opeenvolgende frames, ook als het getal gelijk blijft.
    // Geen invoer en geen automatische werktuiganimatie: alleen het stilstaande gekozen beeld en het verder laden van het dorp.
    const reeks = await pagina.evaluate(
      ({ aantal, naam, wachttijd }) =>
        new Promise((klaar, fout) => {
          const uit = [];
          let verzoek;
          const timer = setTimeout(() => {
            cancelAnimationFrame(verzoek);
            fout(new Error('Niet genoeg beelden voor ' + naam));
          }, wachttijd);
          function beeld() {
            const tekst = document.querySelector('output').textContent;
            const getal = tekst.match(/(?:^|\s)([1-9]\d*) driehoeken(?:\s|$)/);
            const positie = tekst.match(/X -?[\d.]+ · Z -?[\d.]+(?:\s+·\s+Hoogte [\d.]+ m)?/);
            if (
              !document.querySelector('fieldset:enabled') ||
              !tekst.startsWith(naam + '  ·  ') ||
              !getal ||
              !positie
            ) {
              clearTimeout(timer);
              fout(new Error('Onverwachte werkplaatsstatus: ' + tekst));
              return;
            }
            uit.push({ aantal: Number(getal[1]), positie: positie[0] });
            if (uit.length === aantal) {
              clearTimeout(timer);
              klaar(uit);
            } else verzoek = requestAnimationFrame(beeld);
          }
          verzoek = requestAnimationFrame(beeld);
        }),
      { aantal: opwarmen + meten, naam, wachttijd },
    );
    assert.equal(reeks.length, opwarmen + meten, naam);
    assert.ok(
      reeks.every((r) => Number.isSafeInteger(r.aantal) && r.aantal > 0),
      naam,
    );
    assert.equal(new Set(reeks.map((r) => r.positie)).size, 1, naam + ' is bewogen tijdens de meting');
    const getallen = reeks.map((r) => r.aantal);
    console.log(
      JSON.stringify({
        naam,
        positie: reeks[0].positie,
        eerste: getallen[0],
        aanloop: samenvatting(getallen.slice(0, opwarmen)),
        meting: samenvatting(getallen.slice(opwarmen)),
        laatste: getallen.at(-1),
        grens,
        meetbeelden: meten,
      }),
    );
  }
  assert.deepEqual(fouten, []);
  console.log('Meting afgerond; dit zijn tellingen van de werkplaats, geen FPS-meting of harde prestatiecheck.');
} finally {
  await b.close();
}
