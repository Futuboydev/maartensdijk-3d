// Zelf de trein rijden: is elke rit te halen, stop je echt bij het perron, en werken de cabine, de knoppen en het uitstappen?
//   node test/machinist.mjs          alles, zonder plaatjes
//   LIJN=1 node test/machinist.mjs   de twee ritten naar Bilthoven
//   node test/machinist.mjs beeld    ook plaatjes in werk/machinist_*.jpg;  MOB=1 als telefoon
import assert from 'node:assert/strict';
import path from 'path';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const beeld = process.argv.includes('beeld'),
  mob = !!process.env.MOB,
  bilthoven = !!process.env.LIJN,
  s = await server(),
  b = await browser(),
  c = await b.newContext(
    mob
      ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 960, height: 540 } },
  ),
  p = await c.newPage(),
  fouten = [];
c.setDefaultTimeout(120000);
p.on('pageerror', (e) => fouten.push(e.message));
luister(p);
p.on('console', (m) => /THREE.*(Shader|Program)|ERROR:/.test(m.text()) && fouten.push(m.text().slice(0, 900)));
// de test zet zelf de beelden, en tekent alleen als dat nodig is
await p.addInitScript(() => {
  window.requestAnimationFrame = (f) => {
    window.__f = f;
    return 1;
  };
  window.__stap = (n, blind) => {
    const { M } = window.__md,
      teken = M.teken;
    if (blind) M.teken = () => {};
    window.__t ??= performance.now() + 1e4;
    for (let i = 0; i < n; i++) window.__f?.((window.__t += 1000 / 60));
    M.teken = teken;
  };
  try {
    localStorage.setItem('md_kw', '"laag"');
  } catch {}
});
const stap = (n, blind = true) => p.evaluate(([n, b]) => __stap(n, b), [n, blind]),
  foto = async (naam) => {
    // ook zonder foto's een keer tekenen: zo valt een kapotte shader op
    await stap(beeld ? 10 : 1, false);
    if (!beeld) return;
    // de waas na een sprong trekt op in gewone tijd
    await p.waitForTimeout(1500);
    await stap(2, false);
    await p.evaluate(() => __md.M.R.getContext().finish());
    await p.screenshot({
      path: path.join(WERK, `machinist_${bilthoven ? 'b_' : ''}${naam}${mob ? '_mob' : ''}.jpg`),
      type: 'jpeg',
    });
  };
/** rijdt snel vooruit, met een nette machinist; geeft wat er onderweg gebeurde */
const rijd = (tot, rem = 0.75) =>
  p.evaluate(
    ([tot, rem]) => {
      const { TM, V, S } = __md,
        r = TM.rit,
        uit = { dicht: 0, open: 0, vol: 0, max: 0 };
      for (let i = 0; i < 30 * 400; i++) {
        if (r.fase !== 'rijdt' || (tot !== null && r.over < tot)) break;
        const h = r.nodig;
        S.t.v = h < rem * 0.93 ? 1 : 0;
        S.t.a = h > rem ? 1 : 0;
        // de laatste meters rustig aan
        if (r.over < 6 && r.t.v < 1.4 && r.over > 0.6) Object.assign(S.t, { v: 0, a: 0 });
        V.tik(1 / 30, null, []);
        TM.tik(1 / 30);
        // onderweg schuift de camera mee, anders denkt het spel dat je nog bij het begin bent
        if (i % 30 === 0) __md.M.cam.position.set(S.x, 3, S.z);
        uit.max = Math.max(uit.max, r.t.v);
        // op de lijn over Bilthoven komt de overweg pas als de weg geladen is
        const W = r.trein.overwegen[0],
          q = W ? r.t.s - W.kruis[r.t.b] : 1e9;
        if (q > -5 && q < 100) W.stand > 0 ? uit.open++ : uit.dicht++;
      }
      S.t.v = S.t.a = 0;
      return { ...uit, over: r.over, v: r.t.v, fase: r.fase, tijd: r.tijd, mag: r.rijtijd };
    },
    [tot, rem],
  );
await p.goto(s.url);
await p.click('#loop');
await p.waitForFunction(() => window.__md?.V?.klaar && __md.TM, null, { polling: 200 });
await stap(1, false);
if (bilthoven) {
  await p.waitForFunction(() => __md.M.buitenKlaar, null, { polling: 200 });
  for (const [i, waar] of ['utrecht', 'dolder'].entries()) {
    await p.evaluate(() => document.querySelector('#k_spoor').click());
    await p.waitForSelector('#treinkies[open]');
    assert.equal(await p.locator('#tk_lijst li').count(), 4);
    await p.click(`#tk_lijst li:nth-child(${3 + i}) button`);
    await p.waitForFunction(() => __md.TM.binnen, null, { polling: 200 });
    await stap(90);
    const q = await p.evaluate(() => {
      const { TM, V } = __md;
      return { lijn: V.hier === V.spoorlijn && TM.rit.trein === V.spoorlijn, aan: V.spoorlijn.aan, over: TM.rit.over };
    });
    assert.ok(q.lijn && q.aan && q.over > 1200, JSON.stringify(q));
    await stap(1, false);
    await foto(waar);
    if (beeld) {
      await rijd(300);
      await p.evaluate(() => __md.M.rondom(1340, 3130));
      await foto(waar + '_station');
      await rijd(25);
      await foto(waar + '_bord');
    }
    const u = await rijd(null);
    console.log(waar, u);
    assert.equal(u.fase, 'perron');
    assert.ok(Math.abs(u.over) < 4 && u.tijd < u.mag && (beeld || u.max > 30));
    if (!i) assert.equal(u.open, 0, 'de overweg is nog open als de trein er is');
    await p.waitForSelector('#treinuit[open]');
    assert.equal(
      await p.textContent('#tn_ander'),
      await p.evaluate((i) => document.querySelectorAll('#tk_lijst .naam')[(3 + i) % 4].textContent, i),
    );
    await p.click('#tn_uit');
    await stap(1, false);
    await stap(3);
    const op = await p.evaluate(() => {
      const { S, V, M } = __md,
        q = V.spoorlijn.perron.op(S.x, S.z);
      return [q?.[0].b, M.ophoging(S.x, S.z) > 0.9, !!M.hinder(S.x, S.z, S), V.hier === V.spoorlijn];
    });
    assert.deepEqual(op, [1 - i, true, false, true], 'je staat niet goed op het perron');
    await foto(waar + '_uit');
    // is die trein weg, dan kun je hier weer zelf gaan rijden
    await p.evaluate(() => {
      const { V } = __md;
      for (let i = 0; i < 30 * 90 && V.spoorlijn.stellen.some((t) => t.deur > 0 || t.open); i++)
        V.tik(1 / 30, null, []);
    });
    await stap(2);
    await p.waitForSelector('#k_trein:not([hidden])');
  }
  // geen koeien op de rails of op het gras tussen de huizen bij het station
  const vee = await p.evaluate(async () => {
    const { M } = __md,
      V = M.leven.find((q) => q.koeien && q.tussenHuizen);
    await M.rondom(1976, 2805);
    return [
      [11, 16],
      [12, 16],
    ].map(([i, j]) => {
      V.vakken.delete(i + ',' + j);
      return V.vak(i, j)?.length;
    });
  });
  assert.deepEqual(vee, [0, 0], 'er lopen koeien bij het station');
  // en de eerste rit gaat gewoon weer over het oude spoor
  await p.evaluate(() => __md.TM.begin(0));
  await stap(5);
  assert.ok(await p.evaluate(() => __md.TM.rit.trein === __md.V.trein && __md.V.hier === __md.V.trein));
  assert.deepEqual(fouten, []);
  console.log('goed');
  await b.close();
  s.stop();
  process.exit();
}
const van = await p.evaluate(() => [__md.S.x, __md.S.z]);
await p.evaluate(() => document.querySelector('#k_spoor').click());
await p.waitForSelector('#treinkies[open]');
await p.click('#tk_lijst button');
await stap(2);
await p.waitForSelector('#treinstand:not([hidden])');
assert.ok(await p.evaluate(() => __md.TM.binnen && __md.TM.rit.t.v > 15 && __md.TM.cabine.g.visible));
await stap(90);
await foto('cabine');
if (process.argv.includes('kort')) process.exit(console.log('cabine getekend'));
if (beeld) {
  await rijd(2360);
  await foto('dorp');
  await rijd(330);
  await foto('station');
}
let u = await rijd(null);
console.log('langs het dorp', u);
assert.equal(u.fase, 'perron');
assert.equal(u.open, 0, 'de overweg is nog open als de trein er is');
assert.ok(beeld || u.dicht > 20);
assert.ok((beeld || u.max > 30) && Math.abs(u.over) < 4 && u.tijd < u.mag);
await p.waitForSelector('#treinuit[open]');
assert.equal(await p.textContent('#tn_kop'), 'Perfect gestopt!');
await foto('uitslag');
// de deuren gaan open, en met gas erop rijdt hij pas weg als ze weer dicht zijn
const deur = await p.evaluate(() => {
  const { TM, V, S } = __md,
    t = TM.rit.t,
    tik = (n) => {
      for (let i = 0; i < n * 30; i++) V.tik(1 / 30, null, []);
    };
  tik(3);
  const uit = { open: t.deur, los: 0, in: V.trein.halte.mensen[t.b].filter((m) => m.fase === 'in').length };
  const fase = TM.rit.fase;
  TM.rit.verder();
  TM.rit.in.gas = 1;
  for (let i = 0; i < 90; i++) {
    V.tik(1 / 30, null, []);
    if (t.deur > 0 && t.v > 0) uit.los++;
  }
  uit.weg = t.v > 0 && t.deur === 0;
  // terug naar hoe het was
  TM.rit.in.gas = 0;
  Object.assign(t, { v: 0, geweest: false });
  TM.rit.fase = fase;
  S.t.v = 0;
  return uit;
});
assert.deepEqual(deur, { open: 1, los: 0, in: 5, weg: true });
// verder rijden mag, maar eerst uitstappen op het perron
await p.click('#tn_uit');
await stap(3);
await p.waitForSelector('#treinstand', { state: 'hidden' });
let op = await p.evaluate(() => {
  const { S, M, V } = __md;
  return { hoog: M.ophoging(S.x, S.z), z: S.z, op: !!V.trein.perron.op(S.x, S.z), rijdt: !!V.trein.stellen[1].rijd };
});
assert.ok(op.op && op.hoog > 1 && !op.rijdt, JSON.stringify(op));
// de trein staat er nog met open deuren: dan kun je als reiziger mee, en daarna weer zelf rijden
await p.evaluate(() => {
  const { V } = __md;
  for (let i = 0; i < 30 * 20 && !(V.trein.stellen[1].deur === 1); i++) V.tik(1 / 30, null, []);
});
await stap(2);
await p.waitForSelector('#k_reis:not([hidden])');
assert.equal(await p.locator('#k_trein:not([hidden])').count(), 0, 'twee knoppen over elkaar');
await p.evaluate(() => {
  const { V } = __md;
  for (let i = 0; i < 30 * 60 && !(V.trein.stellen[1].v > 5); i++) V.tik(1 / 30, null, []);
});
await stap(2);
await p.waitForSelector('#k_trein:not([hidden])');
await stap(60);
await foto('perron');
// van het perron af kom je alleen via de helling
const loop = await p.evaluate(() => {
  const { S, M, V } = __md,
    P = V.trein.perron,
    uit = [];
  for (const q of P.L) {
    // het hele perron en de helling zijn vrij, van de weg af
    let vrij = 0,
      vast = 0;
    for (let s = q.s0 - 15; s < q.s1 - 2; s += 1) {
      // de voet van een portaal mag in de weg staan, zolang je er langs kunt
      [2.2, 2.6, 3.4, 4].some((o) => {
        const a = q.l.op(s, o, {});
        return !M.vast(a.x, a.z, 0) && !M.hinder(a.x, a.z, S);
      })
        ? vrij++
        : vast++;
    }
    const m = q.l.op(q.s0 + 80, 1.75, {});
    uit.push([vrij, vast, !!M.hinder(m.x, m.z, S)]);
  }
  return uit;
});
console.log('lopen op het perron', JSON.stringify(loop));
for (const [vrij, vast, rand] of loop) assert.ok(rand && vast === 0 && vrij > 200);
// de andere kant op, vanaf het perron, en nu te laat remmen
await p.evaluate(() => document.querySelector('#k_trein').click());
await p.waitForSelector('#treinkies[open]');
await p.click('#tk_lijst li:nth-child(2) button');
await stap(2);
await p.waitForSelector('#treinstand:not([hidden])');
u = await rijd(null);
console.log('vanuit Hilversum', u);
assert.ok(u.fase === 'perron' && Math.abs(u.over) < 4 && u.tijd < u.mag);
await p.waitForSelector('#treinuit[open]');
await p.click('#tn_weer');
await p.waitForFunction(() => __md.TM.rit.fase === 'rijdt');
assert.ok(await p.evaluate(() => __md.TM.rit.over > 1000));
u = await rijd(null, 5);
assert.equal(u.fase, 'vrij', 'te laat remmen hoort het perron voorbij te schieten');
// van buiten kijken, en ergens langs het spoor uitstappen: dan sta je weer waar je instapte
await p.keyboard.press('c');
assert.ok(await p.evaluate(() => __md.TM.buiten && !__md.TM.cabine.g.visible));
await foto('buiten');
await p.keyboard.press('q');
await stap(3);
await p.waitForFunction(() => !__md.TM.binnen);
op = await p.evaluate(() => !!__md.V.trein.perron.op(__md.S.x, __md.S.z));
assert.ok(op, 'je staat niet meer op het perron waar je instapte');
assert.ok(van.length);
assert.deepEqual(fouten, []);
console.log('goed');
await b.close();
s.stop();
