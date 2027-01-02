// Weet je tijdens een missie meteen wat je moet doen? Op de telefoon staat op elke knop wat hij doet en noemt het kaartje dezelfde
// naam, bij elke machine hoort de goede uitleg, je hebt een pijl zolang je nog ergens heen moet, en voor een winkeldeur zegt het
// kaartje hoe je binnenkomt. Kies je een missie terwijl er nog geladen wordt, dan begint hij vanzelf.
import assert from 'node:assert/strict';
import { browser, server } from './gereedschap.mjs';

const s = await server(),
  b = await browser();

async function start(mobiel) {
  const c = await b.newContext(
      mobiel
        ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
        : { viewport: { width: 1000, height: 560 } },
    ),
    p = await c.newPage(),
    fouten = [];
  p.on('pageerror', (e) => fouten.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('md_kw', '"laag"');
    localStorage.setItem('md_geluid', 'false');
  });
  await p.goto(s.url + '?modus=sandbox');
  await p.waitForFunction(() => window.__md && !document.querySelector('#loop').disabled, null, { timeout: 90000 });
  await p.evaluate(() => {
    document.querySelector('#loop').click();
    // tekenen kost zonder videokaart de meeste tijd en doet er hier niet toe
    __md.M.teken = () => {};
  });
  const kies = (id) =>
    p.evaluate((id) => {
      for (const d of document.querySelectorAll('dialog[open]')) d.close();
      document.querySelector('#k_missies').click();
      document.querySelector(`#missies li[data-missie="${id}"] .rechts button`).click();
    }, id);
  const kaartje = () =>
    p.evaluate(() => {
      const k = document.querySelector('#missie');
      return { weg: k.hidden, zin: k.querySelector('span').textContent, pijl: !k.querySelector('.pijl').hidden };
    });
  return { c, p, kies, kaartje, fouten };
}

/** wacht tot het kaartje dit zegt */
const zegt = (p, patroon) =>
  p
    .waitForFunction(
      (r) => {
        const k = document.querySelector('#missie');
        return !k.hidden && new RegExp(r).test(k.querySelector('span').textContent);
      },
      patroon,
      { timeout: 60000, polling: 150 },
    )
    .catch(async () => assert.fail(`kaartje zegt niet "${patroon}" maar: ` + (await p.textContent('#missie'))));

async function telefoon() {
  const { c, p, kies, kaartje, fouten } = await start(true);
  // meteen kiezen, voor de machines er zijn: het kaartje zegt dat je even wacht, en dan zit je vanzelf op de trekker
  if (!(await p.evaluate(() => __md.BK.EK.klaar))) {
    await kies('maaier');
    await zegt(p, 'klaargezet|weiland');
  } else await kies('maaier');
  await p.waitForFunction(() => __md.BK.EK.klaar && __md.BK.MK.hangt(__md.R.v), null, { timeout: 90000, polling: 200 });
  await zegt(p, 'groene weiland');

  for (const [id, knop, uitleg, zin, pijl] of [
    ['maaier', 'Maaien', 'maaier afkoppelen', 'weiland', true],
    ['gelekipper', 'Kiepen', 'kipper afkoppelen', 'hakselaar', true],
    ['giertank', 'Bemesten|Vullen', 'giertank afkoppelen', 'mestsilo|Vullen|stil', null],
    ['balen', 'Inladen', 'balenwagen afkoppelen', 'Tik op Inladen', true],
    ['voeren', 'Inladen', 'mengwagen afkoppelen', 'kuil', true],
    ['akker', 'Zakken', 'werktuig afkoppelen', 'akker|Zakken', null],
  ]) {
    await kies(id);
    await zegt(p, zin);
    await p.waitForFunction((r) => new RegExp(r).test(document.querySelector('#d_laad small').textContent), knop, {
      timeout: 15000,
      polling: 100,
    });
    const k = await kaartje(),
      beeld = await p.evaluate(() => ({
        uitleg: document.querySelector('#rijhulp').textContent,
        kar: document.querySelector('#d_kar small').textContent,
        knoppen: [...document.querySelectorAll('#duim button')]
          .filter((e) => e.checkVisibility())
          .map((e) => {
            const s = e.querySelector('small'),
              q = e.getBoundingClientRect(),
              r = document.createRange();
            if (s) r.selectNodeContents(s);
            const w = s ? r.getBoundingClientRect() : { left: 0, right: 0, bottom: 0 };
            return {
              id: e.id,
              naam: s?.textContent,
              past: !!s && w.left >= q.left && w.right <= q.right && w.bottom <= q.bottom,
            };
          }),
      }));
    if (pijl !== null) assert.equal(k.pijl, pijl, `${id}: pijl (${k.zin})`);
    assert.ok(beeld.uitleg.includes(uitleg), `${id}: andere uitleg: ${beeld.uitleg}`);
    assert.equal(beeld.kar, 'Afkoppelen');
    assert.ok(beeld.knoppen.length >= 3, id + ': te weinig knoppen');
    for (const q of beeld.knoppen) {
      assert.ok(q.naam, `${id}: ${q.id} heeft geen naam`);
      assert.ok(q.past, `${id}: "${q.naam}" past niet op de knop`);
    }
  }
  // wat het kaartje noemt, staat ook echt op een knop
  await kies('balen');
  await zegt(p, 'Tik op');
  const [, naam] = (await kaartje()).zin.match(/Tik op (\S+)\./);
  assert.equal(await p.textContent('#d_laad small'), naam);
  assert.deepEqual(fouten, []);
  await c.close();
  console.log('telefoon goed');
}

async function computer() {
  const { c, p, kies, fouten } = await start(false);
  await kies('fietsenmaker');
  // de winkel laadt misschien nog, maar het kaartje is er meteen
  await zegt(p, 'deur');
  for (const [id, zin] of [
    ['fietsenmaker', '^Loop door de deur naar binnen'],
    ['kledingwinkel', '^Loop door de deur naar binnen'],
    ['kapper', '^Loop door de deur naar binnen'],
    ['bibliotheek', '^Loop door de rechter glazen deur'],
    ['melken', '^Loop door de grote groene deuren'],
    ['uitmesten', '^Loop door de grote open deur'],
  ]) {
    await kies(id);
    await zegt(p, zin);
    // een knop van iets anders dan de missie brengt je in de war
    await p
      .waitForFunction(() => document.querySelector('#k_pas').hidden, null, { timeout: 5000, polling: 100 })
      .catch(() => assert.fail(`${id}: de knop om te passen staat er`));
  }
  // het kaartje ligt ook in een laag venster niet onder Home of het menu
  const vak = await Promise.all(['#missie', '#k_home', '#k_alles'].map((k) => p.locator(k).boundingBox()));
  for (const v of vak.slice(1)) assert.ok(vak[0].x + vak[0].width <= v.x, 'het kaartje ligt onder een knop');
  assert.deepEqual(fouten, []);
  await c.close();
  console.log('computer goed');
}

await Promise.all([telefoon(), computer()]);
await b.close();
s.stop();
console.log('duidelijk goed');
process.exit();
