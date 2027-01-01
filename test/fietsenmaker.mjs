// De fietsenmaker aan het Maertensplein: klopt het werk (het lek zoeken, het goede onderdeel, oppompen), en kun je in het spel naar
// binnen en zelf een fiets maken? Met beeld erachter komen er plaatjes in werk/maak_*.jpg.
//   node test/fietsenmaker.mjs        MOB=1 node test/fietsenmaker.mjs        node test/fietsenmaker.mjs beeld
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  bubbelt,
  DEUR,
  Fietsenmaker,
  fietsvan,
  GOED,
  KIJK,
  KWALEN,
  MEUBELS,
  MIDDEL,
  naarDorp,
  naarZaal,
  PLEK,
  RONDE,
  vastIn,
} from '../src/fietsenmaker.js';
import { browser, luister, server, WERK } from './gereedschap.mjs';

const MOB = !!process.env.MOB,
  BEELD = process.argv.includes('beeld'),
  stil = (l, r) => ({ x: naarDorp(l, r)[0], z: naarDorp(l, r)[1], vx: 0, vz: 0 });
{
  // ---- rekenen ----
  const [l, r] = naarZaal(...naarDorp(6, -1.0));
  assert.ok(Math.hypot(l - 6, r + 1) < 1e-3);
  assert.ok(Math.abs(-Math.sin(KIJK) - DEUR.u[0]) < 1e-4 && Math.abs(-Math.cos(KIJK) - DEUR.u[1]) < 1e-4);
  for (const [naam, [a, b, c, d]] of Object.entries(MEUBELS)) assert.ok(vastIn((a + b) / 2, (c + d) / 2), naam);
  // je bent 27 centimeter breed naar elke kant: loop vanaf de deur overal heen waar je past
  const past = (l, r) =>
      Array.from({ length: 8 }, (_, k) => k * 0.7854).every(
        (h) => !vastIn(l + 0.27 * Math.cos(h), r + 0.27 * Math.sin(h)),
      ),
    gezien = new Set(),
    hier = [],
    rij = [[1, 0]];
  while (rij.length) {
    const [a, b] = rij.pop(),
      s = Math.round(a * 20) + ',' + Math.round(b * 20);
    if (gezien.has(s) || a < 0.4 || !past(a, b)) continue;
    gezien.add(s);
    hier.push([a, b]);
    rij.push([a + 0.05, b], [a - 0.05, b], [a, b + 0.05], [a, b - 0.05]);
  }
  for (const [naam, [a, b]] of Object.entries(PLEK))
    assert.ok(
      hier.some(([l, r]) => Math.hypot(l - a, r - b) < 0.08),
      `je komt niet bij ${naam}`,
    );
  // in twintig keer zie je elke kwaal met elke kleur
  assert.equal(new Set(Array.from({ length: 20 }, (_, i) => fietsvan(i).kwaal + fietsvan(i).kleur)).size, 20);

  const daar = (p) => stil(p[0], p[1]),
    K = new Fietsenmaker(),
    doe = (p) => K.doe(...naarDorp(p[0], p[1])),
    tot = (klaar) => {
      const uit = [];
      for (let i = 0; !klaar(); i++) {
        assert.ok(i < 3000, 'het loopt vast: ' + JSON.stringify(K.klant));
        uit.push(...K.tik(0.05, stil(6.25, 2)));
      }
      return uit;
    };
  assert.deepEqual(K.tik(0.05, stil(-0.4, 0)), []);
  assert.deepEqual(K.tik(0.05, { ...stil(-0.4, 0), vx: DEUR.u[0], vz: DEUR.u[1] }), ['in']);
  K.binnen = true;
  assert.equal(doe(PLEK.fiets), null, 'er is nog niemand');
  assert.deepEqual(
    tot(() => K.klant?.fase === 'wacht'),
    ['bel', 'vraag'],
  );
  // een lekke band: te vroeg drukken kost een ster, en wie niets doet ziet het lek na drie rondjes
  assert.equal(K.klant.kwaal, 'lek');
  assert.equal(doe(PLEK.pomp), null, 'eerst plakken');
  assert.deepEqual(doe(PLEK.fiets), ['haal', undefined]);
  assert.equal(doe(PLEK.bak)[0], 'zoek');
  assert.deepEqual(doe(PLEK.bak), ['hier', false]);
  assert.equal(K.klant.ster, 2);
  assert.deepEqual(
    tot(() => K.zoekt == null),
    ['bubbel', 'bubbel', 'bubbel', 'gevonden'],
  );
  assert.equal(doe(PLEK.plak)[0], 'plak');
  assert.equal(doe(PLEK.fiets)[0], 'leg');
  // te lang pompen houdt vanzelf op
  doe(PLEK.pomp);
  assert.equal(doe(PLEK.fiets)[0], 'pomp');
  const slagen = tot(() => K.pompt == null);
  assert.deepEqual(slagen, [...Array(11).fill('slag'), 'tehard']);
  const af = doe(PLEK.kassa);
  assert.deepEqual([af[0], af[1], af[3]], ['reken', false, 1]);
  assert.equal(K.keer, 1);
  assert.deepEqual(
    tot(() => K.klant?.nr === 1 && K.klant.fase === 'wacht'),
    ['bel', 'vraag'],
  );
  // het verkeerde onderdeel helpt niet
  doe(PLEK.lamp);
  assert.deepEqual(doe(PLEK.fiets), ['zet', false, 'lamp']);
  doe(PLEK.olie);
  assert.deepEqual(doe(PLEK.fiets), ['zet', true, 'olie']);
  // te vroeg stoppen is te zacht
  doe(PLEK.pomp);
  doe(PLEK.fiets);
  assert.deepEqual(doe(PLEK.fiets), ['klaar', false, 0]);
  assert.equal(K.klant.ster, 1);

  // doe steeds wat het kaartje zegt
  const G = new Fietsenmaker(),
    gedaan = {};
  G.binnen = true;
  for (let i = 0; G.keer < 20; i++) {
    assert.ok(i < 90000, 'het werk loopt vast: ' + JSON.stringify(G.taak));
    const [wat, plek] = G.taak;
    G.tik(0.05, plek ? daar(plek) : stil(6.25, 2));
    if (!plek || G.taak[0] !== wat) continue;
    if ((wat === 'hier' && !bubbelt(G.zoekt)) || (wat === 'klaar' && G.druk < 4)) continue;
    const { klant: k } = G,
      w = G.doe(...naarDorp(plek[0], plek[1]));
    assert.equal(w?.[0], wat, `${wat} kan niet`);
    if (wat === 'hier') assert.ok(w[1]);
    if (wat === 'zet') assert.deepEqual(w, ['zet', true, MIDDEL[k.kwaal]]);
    if (wat === 'klaar') assert.deepEqual(w, ['klaar', true, 4]);
    if (wat === 'reken') assert.deepEqual(w, ['reken', true, true, 3]);
    gedaan[wat] = (gedaan[wat] || 0) + 1;
  }
  assert.deepEqual(gedaan, {
    haal: 4,
    zoek: 4,
    hier: 4,
    plak: 4,
    leg: 4,
    pak: 36,
    pomp: 20,
    klaar: 20,
    reken: 20,
    zet: 16,
  });
  assert.ok(GOED[0] < 4 && GOED[1] > 4 && RONDE > 2 && KWALEN.length === 5);
  G.stop();
  assert.ok(!G.klant && !G.hand && G.zoekt == null && G.pompt == null);
  console.log('rekenen goed');
}

// ---- in het spel ----
const s = await server(),
  b = await browser(),
  p = await b.newPage(
    MOB
      ? { viewport: { width: 393, height: 851 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1280, height: 720 } },
  ),
  foto = async (naam) =>
    BEELD && (await p.screenshot({ path: path.join(WERK, `maak_${MOB ? 'mob_' : ''}${naam}.jpg`), type: 'jpeg' }));
luister(p);
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
p.on('console', (m) => m.type() === 'error' && fouten.push(m.text()));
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
      window.__md?.M.R.getContext().finish();
    }
  };
  localStorage.setItem('md_kw', '"laag"');
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.FM, null, { timeout: 90000, polling: 200 });
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);
await p.evaluate(() => __frame(4));

// de missie brengt je naar de deur, en lopend kom je binnen
await p.evaluate(() => (__md.MI.volg('fietsenmaker'), __md.MI.begin('fietsenmaker')));
await p.waitForTimeout(900);
let w = await p.evaluate(
  async ([[x, z], buiten]) => {
    const { S, FM, M } = __md,
      afstand = Math.hypot(S.x - x, S.z - z);
    __frame(2);
    await FM.haal();
    __frame(2);
    return {
      afstand,
      kapot: !!FM.kapot,
      zin: FM.stap().zin,
      dicht: buiten.filter(([a, b]) => M.hinder(a, b) || M.terrein.vast(a, b)),
    };
  },
  [[DEUR.x, DEUR.z], [0.8, 1.2, 1.6, 2, 2.4, 3].map((d) => naarDorp(-d, d < 1.5 ? 0 : 0.6))],
);
assert.ok(w.afstand < 5, `de missie brengt je ${w.afstand.toFixed(0)} meter van de deur`);
assert.ok(!w.kapot);
assert.deepEqual(w.dicht, [], 'voor de deur staat iets in de weg');
assert.equal(w.zin, 'Ga naar de fietsenmaker aan het Maertensplein.');
await foto('buiten');
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, FM } = __md;
    S.zet(x, z, 0);
    S.kijk = kijk;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (!FM.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return { binnen: FM.binnen, x: S.x, z: S.z };
  },
  [naarDorp(-1.4, 0), KIJK],
);
assert.ok(w.binnen, 'je komt er lopend niet in: ' + JSON.stringify(naarZaal(w.x, w.z)));
await foto('binnen');

/** ga staan, kijk ergens naar, en druk op de knop als die dit zegt */
const doe = async (plek, naar, tekst, naam, hoogte = -0.25) => {
  const [x, z] = naarDorp(plek[0], plek[1]),
    [a, c] = naarDorp(...naar),
    knop = await p.evaluate(
      ([x, z, kijk, hoogte]) => {
        const { S } = __md;
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte });
        __frame(3);
        const q = document.querySelector('#k_maak');
        return q.hidden ? null : q.firstElementChild.textContent;
      },
      [x, z, Math.atan2(x - a, z - c), hoogte],
    );
  assert.match(knop ?? 'geen knop', tekst);
  if (naam) await foto(naam);
  await p.click('#k_maak');
};
/** alleen de klok vooruit: het tekenen staat in de beelden ervoor en erna */
const vooruit = (tel) =>
  p.evaluate((tel) => {
    const { FM } = __md;
    for (let i = 0; i < tel * 20; i++) FM.tik(0.05);
    __frame(2);
  }, tel);
/** de volgende klant is nummer nr */
const klant = async (nr) => {
  await p.evaluate((nr) => {
    const { K } = __md.FM;
    K.geenKlant(0);
    K.leeg();
    K.keer = nr;
  }, nr);
  await vooruit(16);
  assert.equal(await p.evaluate(() => __md.FM.K.klant?.fase), 'wacht');
};
const geld = await p.evaluate(() => __md.PR.geld);
// een lekke band
const FIETS = [5.4, 1.9],
  WIEL = [5.4, 1.45],
  BAK = [7.7, -0.55];
await klant(0);
await foto('vraagt');
assert.equal(await p.evaluate(() => __md.FM.stap().zin), 'Haal de binnenband eruit.');
await doe(PLEK.fiets, FIETS, /^Haal de binnenband eruit$/, 'fiets', -0.25);
await p.evaluate(() => __frame(2));
await foto('band');
await doe(PLEK.bak, BAK, /^Houd de band in het water$/, 'bak', -0.5);
await vooruit(2);
await foto('bubbels');
await doe(PLEK.bak, BAK, /^Hier zit het lek!$/, null, -0.5);
await doe(PLEK.plak, [7.7, 0.5], /^Schuur, lijm en plak het lek$/, null, -0.6);
await vooruit(1);
await p.evaluate(() => __frame(9));
await foto('plak');
await vooruit(1);
await doe(PLEK.fiets, WIEL, /^Leg de band weer om het wiel$/, 'terugband', -0.35);
await doe(PLEK.pomp, [7.7, 4.3], /^Pak de fietspomp$/, 'pomp', -0.5);
await doe(PLEK.fiets, WIEL, /^Pomp de band op$/, 'metpomp', -0.35);
if (MOB) {
  const over = await p.evaluate(() => {
    __frame(2);
    const q = document.querySelector('#k_maak'),
      r = q.getBoundingClientRect(),
      e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { raak: !!e?.closest('#k_maak'), breed: r.right <= innerWidth && r.x >= 0 };
  });
  assert.ok(over.raak && over.breed, JSON.stringify(over));
}
await p.evaluate(() => {
  const { FM } = __md;
  for (let i = 0; i < 400 && FM.K.slagen < 8; i++) FM.tik(0.02);
});
await doe(PLEK.fiets, WIEL, /^Stop met pompen: 4,[05] bar$/, 'pompt', -0.5);
await doe(PLEK.kassa, [4.0, -1.1], /^Reken af$/, 'kassa', -0.25);
w = await p.evaluate(
  (geld) => ({
    keer: __md.FM.K.keer,
    erbij: __md.PR.geld - geld,
    ster: __md.FM.K.klant.ster,
    driehoeken: __md.FM.beeld.driehoeken,
  }),
  geld,
);
assert.equal(w.keer, 1);
assert.equal(w.ster, 3);
assert.ok(w.erbij >= 44, `je krijgt €${w.erbij}`);
assert.ok(w.driehoeken < 400000, `te veel driehoeken binnen: ${w.driehoeken}`);
await vooruit(2.6);
await foto('weg');
if (BEELD) {
  // de andere kwalen, voor en na
  for (const [nr, plek, naar, neer = -0.25] of [
    [1, 'olie', [5.4, 2.0], -0.95],
    [2, 'lamp', [5.4, 1.5]],
    [3, 'blokjes', [5.4, 1.4]],
    [4, 'belletje', [5.4, 1.7]],
  ]) {
    await klant(nr);
    await vooruit(1);
    await doe(PLEK[plek], [7.65, PLEK[plek][1]], /^Pak /, 'pak_' + plek, -0.55);
    await doe(PLEK.fiets, naar, /./, 'voor_' + plek, neer);
    await vooruit(0.5);
    await foto('zet_' + plek);
    await vooruit(1);
    await foto('na_' + plek);
  }
  await p.evaluate(() => (__md.FM.K.geenKlant(99), __md.FM.K.leeg()));
  for (const [naam, plek, kijk, nacht] of [
    ['zaal', [0.9, 0.1], [5, 1.8]],
    ['rek', [1.6, 3.2], [3.6, 5.4]],
    ['etalage', [2.6, 3.2], [0.6, 3.2]],
    ['schap', [2.2, 0.4], [1.8, -1.3]],
    ['toonbank', [4.2, 0.6], [4.0, -1.3]],
    ['werkbank', [5.3, 3.6], [7.9, 1.2]],
    ['banden', [5.6, 4.2], [7.9, 5.4]],
    ['terug', [6.7, 0.2], [0, 2.4]],
    ['nacht', [0.9, 0.1], [5, 1.8], true],
  ]) {
    const [x, z] = naarDorp(...plek),
      [a, c] = naarDorp(...kijk);
    await p.evaluate(
      ([x, z, kijk, nacht]) => {
        const { S } = __md;
        if (nacht) document.querySelector('#tijdstip input[value="nacht"]').click();
        S.zet(x, z, 0);
        Object.assign(S, { kijk, hoogte: -0.15 });
        __frame(6);
      },
      [x, z, Math.atan2(x - a, z - c), nacht],
    );
    await foto(naam);
  }
}

// en weer naar buiten
w = await p.evaluate(
  ([[x, z], kijk]) => {
    const { S, FM } = __md;
    S.zet(x, z, 0);
    Object.assign(S, { kijk, hoogte: 0 });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
    let n = 0;
    while (FM.binnen && ++n < 150) __frame(1);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }));
    __frame(3);
    return {
      binnen: FM.binnen,
      x: S.x,
      z: S.z,
      zaal: !!__md.M.zaal,
      knop: !document.querySelector('#k_maak').hidden,
    };
  },
  [naarDorp(1.6, 0), KIJK + Math.PI],
);
assert.ok(!w.binnen && !w.zaal && !w.knop, 'je komt er niet uit');
assert.ok(naarZaal(w.x, w.z)[0] < -0.5);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log('goed');
