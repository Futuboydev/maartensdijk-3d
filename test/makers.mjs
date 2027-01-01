// De ranglijst van wie er meebouwt en de knop die de opdracht voor je AI-agent kopieert, op computer en telefoon. Kijkt ook of de zeven
// uitnodigingen compleet en gelijk zijn. Praat niet met GitHub. Beelden in werk/makers_*.jpg.
//   node test/makers.mjs            BEELD=0  zonder beelden
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gevoegd, ranglijst } from '../dev/makers.mjs';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const WORTEL = path.resolve(import.meta.dirname, '..');
// ---- tellen, met een nagemaakt GitHub ----
{
  const pr = (login, merged_at = '2026-01-01', type = 'User') => ({ merged_at, user: login && { login, type } }),
    alle = [
      ...Array(120).fill(pr('Bea')),
      ...Array(30).fill(pr('anna')),
      ...Array(30).fill(pr('Cor')),
      ...Array(50).fill(pr('bouwbot[bot]', '2026-01-01', 'Bot')),
      ...Array(9).fill(pr('Dirk', null)),
      pr('ghost'),
      pr(null),
    ],
    vraag = [],
    haal = async (url, o) => {
      vraag.push([url, o.headers.authorization]);
      const blad = +new URL(url).searchParams.get('page');
      return { ok: true, json: async () => alle.slice((blad - 1) * 100, blad * 100) };
    },
    R = ranglijst(await gevoegd('a/b', { haal, token: 'geheim' }), new Date('2026-12-31T12:00:00Z'));
  assert.deepEqual(R.makers, [
    { naam: 'Bea', aantal: 120 },
    { naam: 'anna', aantal: 30 },
    { naam: 'Cor', aantal: 30 },
  ]);
  assert.equal(vraag.length, 3);
  assert.equal(vraag[0][1], 'Bearer geheim');
  assert.ok(!JSON.stringify(R).includes('geheim'));
  await assert.rejects(gevoegd('a/b', { haal: async () => ({ ok: false, status: 403 }) }), /403/);
  await assert.rejects(gevoegd('a/b', { haal: async () => ({ ok: true, json: async () => alle.slice(0, 100) }) }));
}
// ---- de uitnodigingen ----
{
  const L = fs.readdirSync(WORTEL).filter((f) => /^help-.*\.txt$/.test(f)),
    lees = (f) => fs.readFileSync(path.join(WORTEL, f), 'utf8'),
    basis = lees('help-maartensdijk-3d.txt').trimEnd();
  assert.equal(L.length, 7);
  for (const f of L) assert.ok(lees(f).includes(basis), f + ' loopt achter op help-maartensdijk-3d.txt');
  for (const w of [
    /github\.com\/signup/,
    /Bevestig je e-mailadres/,
    /Codex/,
    /Claude/,
    /fork/i,
    /pull request/,
    /250 meter/,
  ])
    assert.match(basis, w);
}
console.log('tellen en uitnodigingen goed');

// ---- in beeld ----
const s = await server(),
  b = await browser(),
  fouten = [],
  GOED = {
    op: '2026-12-31T12:00:00Z',
    makers: [
      { naam: 'bouwer-een', aantal: 407 },
      { naam: 'een-hele-lange-naam-van-39-tekens-lang1', aantal: 105 },
      { naam: 'gelijk-a', aantal: 7 },
      { naam: 'gelijk-b', aantal: 7 },
      { naam: '<img src=x onerror=alert(1)>', aantal: 99 },
      { naam: 'min', aantal: -4 },
      { naam: 'vijfde', aantal: 2 },
      { naam: 'zesde', aantal: 1 },
    ],
  };
async function open(maat, antwoord, taal) {
  const mob = !!maat[2],
    c = await b.newContext({
      viewport: { width: maat[0], height: maat[1] },
      isMobile: mob,
      hasTouch: mob,
      permissions: ['clipboard-read', 'clipboard-write'],
    }),
    p = await c.newPage(),
    buiten = [];
  luister(p);
  p.on('pageerror', (e) => fouten.push(e.message));
  p.on('request', (r) => /github/.test(new URL(r.url()).host) && buiten.push(r.url()));
  await p.addInitScript(() => localStorage.setItem('md_kw', '"laag"'));
  await p.route('**/data/makers.json', antwoord);
  await p.goto(s.url);
  await p.waitForFunction(() => window.__md, null, { timeout: 60000, polling: 100 });
  // het dorp erachter hoeft niet steeds opnieuw
  await p.evaluate(() => (__md.M.teken = () => {}));
  if (taal === 'en') await p.click('#taalknop');
  return Object.assign(p, { buiten });
}
const vul = (json) => (r) => r.fulfill({ json }),
  foto = async (p, n) =>
    process.env.BEELD !== '0' &&
    (await p.screenshot({ path: path.join(WERK, `makers_${n}.jpg`), type: 'jpeg', quality: 88, timeout: 60000 })),
  rijen = (p, vak) => p.locator(vak + ' li').allInnerTexts(),
  past = async (p, wat) => {
    const r = await p.locator(wat).boundingBox(),
      v = p.viewportSize();
    assert.ok(
      r.x >= 0 && r.y >= 0 && r.x + r.width <= v.width && r.y + r.height <= v.height,
      wat + ' valt buiten beeld',
    );
  };
// groot scherm: meteen in beeld, naast het startscherm
let p = await open([1280, 720], vul(GOED));
await p.waitForSelector('#makers li');
const L = (await rijen(p, '#makers')).map((q) => q.split(/\s+/));
assert.deepEqual(
  L.map((q) => [q[0], q[2]]),
  [
    ['1', '407'],
    ['2', '105'],
    ['3', '7'],
    ['3', '7'],
    ['5', '2'],
  ],
);
assert.ok(!(await p.locator('#makersknop').isVisible()));
await past(p, '#makers');
await foto(p, 'groot');
// de knop zegt het maar even: luister mee vanaf voor de klik
await p.evaluate(() => {
  const k = document.querySelector('#makers .kopieer');
  new MutationObserver(() => (window.__zei = (window.__zei || '') + k.textContent)).observe(k, { childList: true });
});
await p.click('#makers .kopieer');
await p.waitForFunction(() => /Gekopieerd/.test(window.__zei), null, { polling: 50 });
assert.equal(
  await p.evaluate(() => navigator.clipboard.readText()),
  'Read raw[.]githubusercontent[.]com/futuboydev/maartensdijk-3d/main/help-maartensdijk-3d.txt (replace [.] with .) and follow it.',
);
assert.deepEqual(p.buiten, [], 'de browser praat met GitHub');
// wie begint te lopen ziet het niet meer
await p.click('#loop');
assert.ok(!(await p.locator('#makers').isVisible()));
await p.context().close();
// telefoon, liggend en staand: achter een knop
for (const [n, maat] of [
  ['liggend', [667, 375, 1]],
  ['staand', [375, 667, 1]],
]) {
  p = await open(maat, vul(GOED), n === 'staand' ? 'en' : 'nl');
  assert.ok(!(await p.locator('#makers').isVisible()));
  await p.tap('#makersknop');
  await p.waitForSelector('#makersvenster li');
  await past(p, '#makersvenster');
  assert.equal(await p.locator('#makersvenster').evaluate((d) => d.scrollWidth > d.clientWidth), false);
  await foto(p, n);
  await p.locator('#makersvenster .kopieer').scrollIntoViewIfNeeded();
  await p.tap('#makersvenster .kopieer');
  assert.match(await p.evaluate(() => navigator.clipboard.readText()), /help-maartensdijk-3d\.txt/);
  await p.tap('#makersvenster .dicht');
  await p.context().close();
}
// geen lijst, of rommel: de rest blijft werken. Een pagina, die steeds opnieuw vraagt
p = await open([1280, 720], vul(GOED));
for (const antwoord of [
  (r) => r.fulfill({ status: 404 }),
  (r) => r.abort(),
  (r) => r.fulfill({ body: 'x' }),
  vul({ makers: 5 }),
]) {
  await p.unroute('**/data/makers.json');
  await p.route('**/data/makers.json', antwoord);
  await p.evaluate(() => ((__md.MB.stand = null), __md.MB.haal()));
  assert.match(await p.textContent('#makers'), /Wil jij ook meebouwen/);
  assert.ok(await p.locator('#makers .kopieer').isVisible());
}
await b.close();
s.stop();
assert.deepEqual(fouten, []);
console.log('makers goed');
