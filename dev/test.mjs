import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

// Echte kaart en startplekken, zonder de volledige 3D-wereld te laden.
const { rand } = JSON.parse(await readFile('public/data/dorp.json', 'utf8'));
const { plekken } = JSON.parse(await readFile('public/data/plekken.json', 'utf8'));

const vervangers = `
import {start} from './werkplaats.js';
class Motor {
 I={rand:${JSON.stringify(rand)}};
 L={json:async()=>({plekken:${JSON.stringify(plekken)}})};
 R={info:{render:{triangles:100}}}; G={plaatjes(){}};
 B={}; dag={zet:uur=>{window.lichtUur=uur}};
 async laadBasis(){} async laadRest(){} kwaliteit(){} maat(){} seizoen(){} teken(x,y,z){window.werkplaatsPlek={x,y,z}} vast(){return false}
}
class Rit {
 R={stand:{},draai(){},schuif(){}};
 duim={op:0,neer:0};
 async neem(soort){return this.v={soort,lucht:['heli','f35','chinook'].includes(soort),toon(){}}}
 klaar(){this.v=null}
 camera(n){this.R.stand[this.v.soort]=n||'boven'}
 async wissel(){return true}
 tik(){window.duim={...this.duim};return {}}
}
class EigenFiets {static async laad(){return new EigenFiets()} op(){} af(){} toon(){} tik(){}}
`;
const bundel = await build({
  stdin: { contents: vervangers + '\nstart(Motor,Rit,EigenFiets)', resolveDir: process.cwd() + '/dev' },
  bundle: true,
  write: false,
});
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
try {
  const p = await b.newPage({ hasTouch: true });
  const fouten = [];
  p.on('pageerror', (e) => fouten.push(e.message));
  p.setDefaultTimeout(9000);
  p.on('console', (m) => console.log(m.text()));
  p.on('pageerror', console.log);
  await p.route('http://localhost/**', (route) => {
    const pad = new URL(route.request().url()).pathname;
    if (pad === '/dev/') return route.fulfill({ path: 'dev/index.html' });
    if (pad === '/dev/werkplaats.js')
      return route.fulfill({ contentType: 'text/javascript', body: bundel.outputFiles[0].text });
    if (pad === '/data/kaart.webp') return route.fulfill({ path: 'public/data/kaart.webp' });
    return route.abort();
  });
  await p.goto('http://localhost/dev/');
  await p.waitForSelector('fieldset:enabled');
  // Spatie bedient een knop met focus, niet het achterliggende voertuig.
  await p.getByRole('button', { name: 'Vrij vliegen', exact: true }).focus();
  await p.keyboard.press('Space');
  await p.waitForFunction(() => document.querySelector('output').textContent.startsWith('Vrij vliegen'));
  for (const [uur, tijd] of [
    [0, '00:00'],
    [6.25, '06:15'],
    [13, '13:00'],
    [17.75, '17:45'],
  ]) {
    await p.locator('#tijdstip').fill(String(uur));
    assert.equal(await p.locator('#tijdwaarde').textContent(), tijd);
    assert.equal(await p.locator('#tijdstip').getAttribute('aria-valuetext'), tijd);
    assert.equal(await p.evaluate(() => window.lichtUur), uur);
  }
  for (const naam of [
    'Vrij vliegen',
    'Fiets',
    'Sportwagen',
    'Helikopter',
    'F-35',
    'Chinook',
    'Trekker klein',
    'Trekker groot',
    'Lopen',
  ]) {
    await p.getByRole('button', { name: naam, exact: true }).click();
    await p.waitForFunction((n) => document.querySelector('output').textContent.startsWith(n), naam);
    if (naam === 'Sportwagen') {
      for (const id of ['draai', 'plus', 'min', 'camera', 'rond', 'rij']) await p.click('#' + id);
      await p.waitForFunction(() => document.querySelector('output').textContent.includes('Achter de auto'));
    }
  }
  await p.fill('#notitie', 'Boom bij het kruispunt');
  await p.click('#markeer');
  await p.waitForSelector('#punten button');
  await p.reload();
  await p.selectOption('#plek', '1');
  const opPlek = (x, z) =>
    p.waitForFunction(
      (tekst) => document.querySelector('output').textContent.includes(tekst),
      'X ' + x.toFixed(1) + ' · Z ' + z.toFixed(1),
    );
  await opPlek(plekken[1].x, -plekken[1].y);
  await p.click('#openkaart');
  assert.equal(await p.locator('#dorp button').count(), 1);
  const [west, zuid, oost, noord] = rand;
  const kaart = await p.locator('#dorp img').boundingBox();
  const stip = await p.locator('#dorp button').boundingBox();
  assert.ok(Math.abs(stip.x + stip.width / 2 - kaart.x - (kaart.width * (plekken[0].x - west)) / (oost - west)) < 1);
  assert.ok(
    Math.abs(stip.y + stip.height / 2 - kaart.y - (kaart.height * (noord - plekken[0].y)) / (noord - zuid)) < 1,
  );
  await p.keyboard.press('Escape');
  await opPlek(plekken[1].x, -plekken[1].y);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click('#openkaart');
  await p.click('#dorp button');
  await opPlek(plekken[0].x, -plekken[0].y);
  await p.click('#openkaart');
  const mobiel = await p.locator('#dorp img').boundingBox();
  const x = Math.ceil(mobiel.x) + 1,
    y = Math.ceil(mobiel.y) + 1;
  await p.mouse.click(x, y);
  await opPlek(
    west + ((x - mobiel.x) / mobiel.width) * (oost - west),
    ((y - mobiel.y) / mobiel.height) * (noord - zuid) - noord,
  );
  await p.click('#punten button:first-child');
  await opPlek(plekken[0].x, -plekken[0].y);
  await p.click('#punten button:last-child');
  await p.waitForSelector('#punten button', { state: 'detached' });
  await p.reload();
  await p.waitForSelector('fieldset:enabled');
  assert.equal(await p.locator('#punten button').count(), 0);

  // Vrij vliegen op een liggende en staande telefoon, met twee vingers tegelijk.
  await p.setViewportSize({ width: 844, height: 390 });
  await p.getByRole('button', { name: 'Vrij vliegen', exact: true }).click();
  await p.waitForFunction(() => document.querySelector('output').textContent.startsWith('Vrij vliegen'));
  const liggend = await p.locator('canvas').boundingBox();
  assert.equal(liggend.x, 0);
  assert.equal(liggend.width, 844);
  assert.equal(await p.locator('#hoger').isVisible(), true);
  await p.setViewportSize({ width: 390, height: 844 });
  const invoer = await p.context().newCDPSession(p);
  const tik = (type, touchPoints) => invoer.send('Input.dispatchTouchEvent', { type, touchPoints });
  const nu = () => p.evaluate(() => window.werkplaatsPlek);
  const begin = await nu();
  const verzet = { x: 42, y: 170, id: 1 };
  await tik('touchStart', [{ ...verzet, y: 240 }]);
  await tik('touchMove', [verzet]);
  await p.waitForFunction(
    ({ x, z }) => Math.hypot(window.werkplaatsPlek.x - x, window.werkplaatsPlek.z - z) > 1,
    begin,
  );
  const hoger = await p.locator('#hoger').boundingBox();
  const voorStijgen = await nu();
  await tik('touchStart', [verzet, { x: hoger.x + hoger.width / 2, y: hoger.y + hoger.height / 2, id: 2 }]);
  await p.waitForFunction(
    ({ x, y, z }) =>
      window.werkplaatsPlek.y > y + 1 && Math.hypot(window.werkplaatsPlek.x - x, window.werkplaatsPlek.z - z) > 1,
    voorStijgen,
  );
  await tik('touchCancel', []);
  await p.waitForTimeout(100);
  const los = await nu();
  await p.waitForTimeout(100);
  assert.deepEqual(await nu(), los, 'Na het loslaten blijft de vrije camera stil');
  await p.locator('#lager').focus();
  await p.keyboard.down('Space');
  await p.waitForFunction((y) => window.werkplaatsPlek.y < y - 1, los.y);
  await p.keyboard.up('Space');
  await p.waitForTimeout(100);
  const stil = await nu();
  await p.waitForTimeout(100);
  assert.deepEqual(await nu(), stil, 'Na het loslaten van de toets blijft de hoogte gelijk');
  await p.getByRole('button', { name: 'Helikopter', exact: true }).click();
  await p.waitForFunction(() => document.querySelector('output').textContent.startsWith('Helikopter'));
  await p.locator('#hoger').focus();
  await p.keyboard.down('Space');
  await p.waitForFunction(() => window.duim.op === 1);
  await p.keyboard.up('Space');
  await p.waitForFunction(() => window.duim.op === 0);
  await p.getByRole('button', { name: 'Lopen', exact: true }).click();
  await p.waitForFunction(() => document.querySelector('output').textContent.startsWith('Lopen'));
  assert.equal(await p.locator('#hoger').isVisible(), false);
  await invoer.detach();
  assert.deepEqual(fouten, []);
  console.log('Bedieningsproef geslaagd');
} finally {
  await b.close();
}
