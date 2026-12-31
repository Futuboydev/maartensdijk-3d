// Meerijden in de trein: instappen op het perron, aan het andere raam zitten, bij het eindpunt overstappen en weer uitstappen.
//   node test/reiziger.mjs          alles, zonder plaatjes
//   node test/reiziger.mjs beeld    ook plaatjes in werk/reiziger_*.jpg;  MOB=1 als telefoon
//   LIJN=1 node test/reiziger.mjs   op station Bilthoven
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
      path: path.join(WERK, `reiziger_${bilthoven ? 'b_' : ''}${naam}${mob ? '_mob' : ''}.jpg`),
      type: 'jpeg',
    });
  };
await p.goto(s.url);
await p.click('#loop');
await p.waitForFunction(() => window.__md?.V?.klaar && __md.REIS, null, { polling: 200 });
await stap(1, false);
if (bilthoven) {
  await p.waitForFunction(() => __md.M.buitenKlaar, null, { polling: 200 });
  await p.evaluate(async () => {
    const { M, S, V } = __md;
    await M.rondom(1340, 3130);
    await V.laadSpoor();
    S.zet(1340, 3140, 0);
  });
  // de camera gaat pas mee als er getekend wordt
  await stap(1, false);
  await stap(3);
  assert.equal(await p.evaluate(() => __md.V.hier.perron.naam), 'Bilthoven');
}
/** de stoptrein komt eraan, en jij staat op het perron */
await p.evaluate(() => {
  const { V, S } = __md,
    T = V.hier,
    t = T.stellen[0],
    q = T.perron.L[0];
  t.vorige = 0;
  T.begin(t);
  Object.assign(t, { s: T.perron.doel(q, 4) - 160, v: 12 });
  const k = q.kant || 1,
    u = q.l.op(q.s0 + 110, 3.4 * k, {});
  S.zet(u.x, u.z, Math.atan2(k * u.dz, -k * u.dx) + Math.PI);
  __md.M.belVers = true;
});
await stap(2);
assert.equal(await p.locator('#k_reis:not([hidden])').count(), 0, 'je kunt al instappen voor de trein er is');
/** laat het spel een tijd lopen, zonder te tekenen, tot het klaar is */
const wacht = (als, sec = 120) =>
  p.evaluate(
    ([als, sec]) => {
      const f = new Function('RS', 'V', 'return ' + als),
        { REIS: RS, V } = __md;
      let i = 0;
      for (; i < sec * 30 && !f(RS, V); i++) {
        V.tik(1 / 30, null, []);
        RS.tik(1 / 30);
      }
      return i / 30;
    },
    [als, sec],
  );
await wacht('V.hier.stellen[0].deur === 1');
await stap(2);
await p.waitForSelector('#k_reis:not([hidden])');
assert.equal(await p.locator('#k_trein:not([hidden])').count(), 0, 'twee knoppen over elkaar');
await foto('instappen');
await p.evaluate(() => document.querySelector('#k_reis').click());
await stap(2);
await p.waitForSelector('#reisstand:not([hidden])');
const zit = () =>
  p.evaluate(() => {
    const { REIS: RS, S, V } = __md,
      k = RS.t.bak[1],
      dx = S.x - k.x,
      dz = S.z - k.z;
    return {
      b: RS.t.b,
      s: RS.t.s,
      v: RS.t.v,
      voor: -dx * Math.sin(k.kijk) - dz * Math.cos(k.kijk),
      opzij: dx * Math.cos(k.kijk) - dz * Math.sin(k.kijk),
      coupe: RS.coupe.g.visible,
      // de andere reizigers: hoe ver van het midden van het rijtuig, en is jouw plek vrij?
      mensen: V.hier.halte.reizigers.weg ? [] : V.hier.halte.reizigers.L.map((p) => Math.hypot(p.x - k.x, p.z - k.z)),
      vrij: Math.min(...V.hier.halte.reizigers.L.map((p) => Math.hypot(p.x - S.x, p.z - S.z))),
      // is de vorm heel? een getal dat mist geeft geen fout, alleen een rijtuig dat er niet is
      heel: RS.coupe.g.children.every((o) =>
        Object.values(o.geometry.attributes).every((a) => a.array.every(isFinite)),
      ),
      deur: RS.t.deur,
      perron: !!V.hier.perron.op(S.x, S.z),
    };
  });
let z = await zit();
assert.ok(z.heel, 'het rijtuig mist stukken');
assert.ok(z.coupe && Math.abs(z.voor) < 2 && z.opzij > 0.8 && z.opzij < 1.3, JSON.stringify(z));
assert.ok(z.mensen.length > 9 && Math.max(...z.mensen) < 11.7 && z.vrij > 0.5, JSON.stringify(z));
await foto('perron');
// aan het andere raam
if (mob) await p.evaluate(() => document.querySelector('#rs_kant').click());
else await p.keyboard.press('KeyC');
await stap(2);
z = await zit();
assert.ok(z.opzij < -0.8, 'je zit niet aan de andere kant');
assert.ok(z.vrij > 0.5, 'er zit al iemand op jouw plek');
await foto('spoor');
await p.evaluate(() => document.querySelector('#rs_kant').click());
// hij rijdt weg met jou erin, langs het dorp
await wacht(bilthoven ? 'RS.t.s > RS.T.perron.L[0].s1 + 1300' : 'RS.t.s > V.hier.overweg.kruis[0] - 330', 200);
await stap(2);
z = await zit();
assert.ok(z.v > 25 && Math.abs(z.opzij - 0.92) < 0.1 && z.deur === 0, JSON.stringify(z));
assert.match(await p.textContent('#rs_snel'), /1[0-3]\d km/);
await foto('dorp');
await p.evaluate(() => {
  const { S, REIS: RS } = __md;
  S.kijk = RS.kijk - 0.25;
  S.hoogte = -0.12;
});
await foto('coupe');
await p.evaluate(() => (__md.S.kijk = __md.REIS.kijk + 0.75));
await foto('overkant');
await p.evaluate(() => (__md.S.kijk = __md.REIS.kijk + Math.PI + 0.3));
await foto('achterom');
// bij het eindpunt zit je in de trein terug, en die stopt weer bij het station
await wacht('RS.t.b === 1', 300);
z = await zit();
assert.ok(z.b === 1 && z.coupe && Math.abs(z.voor) < 2, JSON.stringify(z));
await wacht('RS.perron', 400);
await stap(3);
z = await zit();
assert.ok(z.b === 1 && z.v === 0 && z.deur > 0.6, JSON.stringify(z));
assert.match(await p.textContent('#melding'), bilthoven ? /Bilthoven/ : /Hollandsche Rading/);
if (mob) await p.evaluate(() => document.querySelector('#rs_stop').click());
else await p.keyboard.press('KeyE');
await stap(3);
await p.waitForSelector('#reisstand', { state: 'hidden' });
const op = await p.evaluate(() => {
  const { S, M, V, REIS: RS } = __md;
  return {
    perron: V.hier.perron.op(S.x, S.z)?.[0].b,
    vast: !!M.vast(S.x, S.z, 0) || !!M.hinder(S.x, S.z, S),
    binnen: RS.binnen,
    trein: V.hier.stellen.some((t) => t.binnen),
    coupe: RS.coupe.g.visible,
    mensen: !V.hier.halte.reizigers.weg,
  };
});
assert.deepEqual(op, { perron: 1, vast: false, binnen: false, trein: false, coupe: false, mensen: false });
await p.waitForTimeout(beeld ? 3000 : 0);
await foto('uitgestapt');
// onderweg uitstappen: dan sta je weer waar je instapte
await stap(2);
await p.waitForSelector('#k_reis:not([hidden])');
const van = await p.evaluate(() => [__md.S.x, __md.S.z]);
await p.evaluate(() => document.querySelector('#k_reis').click());
await wacht('RS.t.v > 15', 90);
await p.evaluate(() => document.querySelector('#rs_stop').click());
await stap(2);
const terug = await p.evaluate(() => [__md.S.x, __md.S.z]);
assert.ok(Math.hypot(van[0] - terug[0], van[1] - terug[1]) < 1, 'je staat niet terug op het perron');
assert.deepEqual(fouten, []);
console.log('goed');
await b.close();
s.stop();
process.exit();
