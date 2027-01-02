// Zeggen de boerderijopdrachten wat je moet doen, ook als er niets te doen valt? Alles gemaaid, geen los gras, geen rijen, geen balen of
// winter: het kaartje stuurt je dan naar de stap ervoor in plaats van "Druk op E".
//   node test/boerhulp.mjs
import assert from 'node:assert/strict';
import { browser, luister, server } from './gereedschap.mjs';

const s = await server(),
  b = await browser({ leeg: true }),
  p = await b.newPage({ viewport: { width: 420, height: 260 } });
luister(p);
await p.addInitScript(() => {
  let rij = [],
    tijd = 0;
  window.requestAnimationFrame = (f) => rij.push(f);
  window.__frame = (n = 1) => {
    for (let i = 0; i < n; i++) {
      tijd += 33;
      const nu = rij;
      rij = [];
      for (const f of nu) f(performance.now() + tijd);
    }
  };
  window.__toets = true;
  localStorage.setItem('md_kw', JSON.stringify('laag'));
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.ZK, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => {
  document.querySelector('#loop').click();
  document.querySelector('#draai button')?.click();
  __md.PR.verdien(30000);
  __md.PR.koop('trekker');
});

/** begin de opdracht vanuit het venster, zoals een speler, en lees het kaartje. gras = [hoog, los] over het hele weiland */
const kaartje = (id, gras) =>
  p.evaluate(
    async ([id, gras]) => {
      const { MI, M, BK, R } = __md,
        { vak } = M.weiland,
        hangt = () => R.v && BK.EK.machine(id)?.trekker === R.v;
      for (let n = 0; n < 12 && !hangt(); n++) {
        MI.menu();
        document.querySelector(`[data-missie=${id}] button`).click();
        for (let i = 0; i < 20 && !hangt(); i++) await new Promise((klaar) => setTimeout(klaar, 50));
        __frame(1);
      }
      document.querySelectorAll('dialog[open]').forEach((d) => d.close());
      if (gras) for (let k = 0; k < vak.length; k++) vak[k] = gras[k % 2];
      // de tellers lopen een paar keer per seconde
      for (let i = 0; i < 3; i++) {
        await new Promise((klaar) => setTimeout(klaar, 250));
        __frame(2);
      }
      return hangt() ? document.querySelector('#missie').innerText : 'de machine hangt er niet achter';
    },
    [id, gras],
  );
const HOOG = [255, 0],
  KAAL = [34, 0],
  LOS = [34, 50],
  RIJEN = [34, 120];
for (const [id, gras, tekst] of [
  ['maaier', HOOG, /Rijd naar het groene weiland/],
  ['maaier', KAAL, /Alles is gemaaid\. Het gras is over tien minuten/],
  ['hark', LOS, /Rijd naar het groene weiland/],
  ['hark', HOOG, /Er ligt geen gemaaid gras\. Maai eerst/],
  ['hark', RIJEN, /Alles ligt op rijen\. Haal nu de pers/],
  ['pers', RIJEN, /Rijd naar het groene weiland/],
  ['pers', LOS, /Er liggen geen rijen\. Maai en hark eerst/],
])
  assert.match(await kaartje(id, gras), tekst, id);
console.log('gras goed');
assert.match(await kaartje('balen'), /Rijd naast een baal/);
await p.evaluate(() => __md.BK.B.L.forEach((b) => (b.waar = 'weg')));
assert.match(await kaartje('balen'), /Er liggen geen balen meer/);
await p.evaluate(() => __md.M.seizoen('lente'));
assert.match(await kaartje('giertank'), /mestsilo|Vullen: druk/);
await p.evaluate(() => __md.M.seizoen('winter'));
assert.match(await kaartje('giertank'), /Wacht op de lente of de zomer|Vullen: druk/);
console.log('balen en mest goed');
await b.close();
s.close?.();
console.log('goed');
process.exit(0);
