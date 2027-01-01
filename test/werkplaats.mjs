// De werkplaats zoals hij online staat: bouwen met npm run build, vanuit het menu openen, een machine kiezen en weer terug naar
// het spel. Een keer aan de wortel van een site zoals bij Netlify, en een keer in een submap zoals bij GitHub Pages, dan op een
// telefoon en vanuit de Sandbox. De voortgang van het spel mag er niet van veranderen.
//   node test/werkplaats.mjs
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { browser, WORTEL } from './gereedschap.mjs';

execSync('npm run build', { cwd: WORTEL, stdio: 'pipe' });
const PUBLIC = path.join(WORTEL, 'public'),
  soort = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
    '.svg': 'image/svg+xml',
  };
for (const f of ['index.html', 'werkplaats.js'])
  assert.ok(fs.statSync(path.join(PUBLIC, 'dev', f)).size > 1000, f + ' zit niet in de bouw');

/** een site die alleen onder deze map bestaat; streep = stuurt /dev door naar /dev/, zoals GitHub Pages doet */
async function site(map, streep) {
  const mis = [],
    s = http.createServer((vraag, antwoord) => {
      const { pathname, search } = new URL(vraag.url, 'http://x'),
        pad = decodeURIComponent(pathname),
        weg = (code, kop = {}) => (antwoord.writeHead(code, kop), antwoord.end());
      if (pad === '/favicon.ico') return weg(204);
      if (!pad.startsWith(map + '/')) return (mis.push(pad), weg(404));
      let f = path.join(PUBLIC, pad.slice(map.length));
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) {
        if (!pad.endsWith('/') && streep) return weg(301, { location: pad + '/' + search });
        f = path.join(f, 'index.html');
      }
      if (!fs.existsSync(f)) {
        // de ranglijst ontstaat pas bij het publiceren
        if (!pad.endsWith('/data/makers.json')) mis.push(pad);
        return weg(404);
      }
      antwoord.writeHead(200, { 'content-type': soort[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(antwoord);
    });
  await new Promise((k) => s.listen(0, k));
  return { url: `http://localhost:${s.address().port}${map}/`, mis, stop: () => s.close() };
}

const VOORTGANG = JSON.stringify({ geld: 137, voertuigen: ['fiets'], stand: { balen: 3, maaier: 1200 } }),
  b = await browser();
for (const { naam, map, streep, vraag, telefoon } of [
  { naam: 'Netlify', map: '', streep: false, vraag: '', telefoon: false },
  { naam: 'GitHub Pages', map: '/maartensdijk-3d', streep: true, vraag: '?modus=sandbox', telefoon: true },
]) {
  const s = await site(map, streep),
    c = await b.newContext(
      telefoon
        ? { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }
        : { viewport: { width: 900, height: 560 } },
    ),
    p = await c.newPage(),
    fouten = [],
    klik = (q) => (telefoon ? p.tap(q) : p.click(q));
  p.on('pageerror', (e) => fouten.push(e.message));
  await p.addInitScript((voortgang) => {
    localStorage.setItem('md_geluid', 'false');
    localStorage.setItem('md_kw', '"laag"');
    if (!localStorage.getItem('md_progressie')) localStorage.setItem('md_progressie', voortgang);
    // het spel zelf hoeft hier niet te tekenen, de werkplaats wel
    if (/\/dev\/?$/.test(location.pathname)) return;
    let rij = [];
    window.requestAnimationFrame = (f) => rij.push(f);
    window.__frame = () => {
      const l = rij;
      rij = [];
      for (const f of l) f(performance.now());
    };
    Element.prototype.requestFullscreen = async () => {};
    if (window.ScreenOrientation) ScreenOrientation.prototype.lock = async () => {};
  }, VOORTGANG);
  const lees = () => p.evaluate(() => localStorage.getItem('md_progressie')),
    spel = async () => {
      await p.waitForFunction(() => window.__md, null, { polling: 100 });
      await p.evaluate(() => document.querySelector('#loop').click());
      if (telefoon) await p.evaluate(() => document.querySelector('#draai button').click());
      if (await p.isVisible('#k_alles')) await klik('#k_alles');
      await p.waitForSelector('#k_menu', { state: 'visible' });
    };
  await p.goto(s.url + vraag);
  await spel();
  const voor = await lees();

  // vanuit het menu naar de werkplaats
  await klik('#k_menu');
  // Vanuit de Sandbox is ook de laatste uitvoering vrij zonder het gewone spel te wijzigen.
  if (vraag === '?modus=sandbox') {
    assert.equal(await p.locator('#trekkermenu option:enabled').count(), 5);
    await p.selectOption('#trekkermenu', 'ultra');
    await p.waitForFunction(() => __md.R.vorm === 'ultra' && !__md.R.wacht, null, { polling: 100 });
    assert.ok(await p.evaluate(() => !__md.R.v));
    assert.equal(await lees(), voor);
  }
  const knop = p.locator('#werkplaatsknop');
  await knop.scrollIntoViewIfNeeded();
  assert.equal(await knop.textContent(), 'Werkplaats');
  const vak = await knop.boundingBox(),
    buur = await p.locator('#meetknop').boundingBox();
  assert.ok(
    Math.abs(vak.height - buur.height) < 2,
    'De knop is niet even hoog als de andere: ' + [vak.height, buur.height],
  );
  await klik('#werkplaatsknop');
  await p.waitForURL(s.url + 'dev/');
  await p.waitForSelector('fieldset:enabled');
  assert.ok(await p.isVisible('#terug'), 'Er is geen weg terug naar het spel');

  // een machine in beeld, en de dorpskaart: allebei uit de map met data naast de werkplaats
  await p.getByRole('button', { name: 'Maaier', exact: true }).dispatchEvent('click');
  await p.waitForFunction(() => document.querySelector('output').textContent.startsWith('Maaier  ·'));
  await p.evaluate(() => document.querySelector('#openkaart').click());
  assert.ok(await p.evaluate(() => document.querySelector('#dorp img').naturalWidth > 100), 'De dorpskaart laadt niet');
  await p.evaluate(() => document.querySelector('#sluitkaart').click());

  // terug naar waar je vandaan kwam, ook naar de Sandbox
  await klik('#terug');
  await p.waitForURL(s.url + vraag);
  await spel();
  assert.equal(await lees(), voor, 'De voortgang van het spel is veranderd');

  assert.deepEqual(s.mis, [], 'Er wordt buiten de site gezocht');

  // Het adres zonder streep aan het eind werkt ook. Stuurt de site zelf niet door, dan heeft de browser het script al een map te
  // hoog gevraagd voordat de pagina zich verbetert; dat is niet erg.
  await p.goto(s.url + 'dev');
  await p.waitForURL(s.url + 'dev/');
  assert.equal(await p.getAttribute('#terug', 'href'), '../');
  await p.waitForSelector('fieldset:enabled');
  assert.deepEqual(fouten, []);
  await c.close();
  s.stop();
  console.log(naam + ': goed');
}
await b.close();
console.log('goed');
