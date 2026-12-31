// Houd je na een race, het ringenspel, een rondvlucht of een klus geen gratis voertuig over? Een geleend voertuig verdwijnt en je staat
// weer waar je begon; met je eigen voertuig rijd of vlieg je gewoon door.
//   node test/geenvrij.mjs          MOB=1 node test/geenvrij.mjs
import assert from 'node:assert/strict';
import { browser, luister, server } from './gereedschap.mjs';

const MOB = !!process.env.MOB,
  s = await server(),
  b = await browser(),
  p = await b.newPage(
    MOB
      ? { viewport: { width: 393, height: 851 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 900, height: 560 } },
  );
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
      window.__md?.M.R.getContext().finish();
    }
  };
  window.__toets = true;
  localStorage.setItem('md_kw', JSON.stringify('laag'));
  localStorage.setItem('md_geluid', 'false');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.R?.vloot?.auto && __md.RL && __md.ZK, null, {
  timeout: 90000,
  polling: 200,
});
await p.evaluate(() => document.querySelector('#loop').click());
await p.evaluate(() => document.querySelector('#draai button')?.click());
await p.waitForTimeout(1200);

/** ergens in het dorp te voet, en iets doen; daarna een paar beelden */
const PLEK = [-430, 40];
const doe = (f, arg) =>
  p.evaluate(
    async ([bron, arg]) => {
      await (0, eval)('(' + bron + ')')(arg);
      const { R } = __md;
      for (let i = 0; i < 400 && R.wacht; i++) await new Promise((r) => setTimeout(r, 50));
      __frame(3);
    },
    [f.toString(), arg],
  );
const stand = () =>
  p.evaluate(() => {
    const { R, S, RL, RC, RG } = __md;
    return {
      v: R.v ? R.v.variant || R.v.soort : null,
      x: S.x,
      z: S.z,
      y: S.h ?? 0,
      fiets: !!S.fiets,
      bezig: !!(RL.aan || RC.aan || RG.aan),
      zichtbaar: Object.values(R.vloot)
        .filter((v) => v.g.visible)
        .map((v) => v.soort),
      vast: !!S.raak?.(S.x, S.z),
    };
  });
const teVoet = async (naam, soort) => {
  const w = await stand();
  assert.ok(!w.v && !w.fiets && !w.bezig, `${naam}: je zit nog in iets: ${JSON.stringify(w)}`);
  assert.ok(Math.hypot(w.x - PLEK[0], w.z - PLEK[1]) < 6, `${naam}: je staat niet waar je begon: ${JSON.stringify(w)}`);
  assert.ok(!w.zichtbaar.includes(soort) && !w.vast, `${naam}: ${JSON.stringify(w)}`);
  console.log('  goed:', naam);
};
const naarPlek = () => doe((q) => __md.S.zet(...q, 1), PLEK);
await naarPlek();
const begin = await stand();
PLEK[0] = begin.x;
PLEK[1] = begin.z;

// ---- te leen ----
await p.evaluate(() => {
  window.__uit = {
    ring: () => __md.RG.klaar(),
    race: () => __md.RC.klaar(),
    dicht: () => document.querySelectorAll('dialog[open]').forEach((d) => d.close()),
  };
});
await doe(() => __md.rondleiding('vlucht'));
let w = await stand();
assert.ok(w.v === 'heli' && w.bezig, 'de rondvlucht begint niet ' + JSON.stringify(w));
// zelf sturen gaat niet in een geleende helikopter: anders vlieg je zo vrij rond
w = await p.evaluate(() => {
  const { R } = __md;
  R.v.in.v = 1;
  for (let i = 0; i < 20; i++) R.v.tik(0.05);
  R.v.in.v = 0;
  return { doel: !!R.v.doel };
});
assert.ok(w.doel, 'je kunt de geleende helikopter overnemen');
await doe(() => __md.RL.stop(true));
await teVoet('rondvlucht', 'heli');

await doe(() => __md.ringNaar(0));
assert.equal((await stand()).v, 'f35');
await doe(() => __uit.ring());
assert.ok(
  await p.evaluate(() => !!__md.R.v && !!document.querySelector('dialog[open]')),
  'de uitslag hoort eerst te komen',
);
await doe(() => __uit.dicht());
await teVoet('ringenspel', 'f35');

const RACES = await p.evaluate(() => __md.RACES.map((r) => r.soort || 'auto'));
for (const soort of [...new Set(RACES)]) {
  await doe((n) => __md.raceNaar(n), RACES.indexOf(soort));
  w = await stand();
  assert.ok(
    w.bezig && (soort === 'fiets' ? w.fiets : w.v === soort),
    `race ${soort} begint niet: ${JSON.stringify(w)}`,
  );
  await doe(() => __uit.race());
  await doe(() => __uit.dicht());
  await teVoet('race met ' + soort, soort);
}
// halverwege stoppen met de toets of de knop van je voertuig
await doe((n) => __md.raceNaar(n), RACES.indexOf('auto'));
await doe(() => __md.rijd('auto'));
await teVoet('gestopte race', 'auto');
// en van de ene geleende naar de andere: je komt terug waar het allemaal begon
await doe(() => __md.rondleiding('vlucht'));
await doe(() => __md.ringNaar(0));
await doe(() => __uit.ring());
await doe(() => __uit.dicht());
await teVoet('twee na elkaar', 'f35');

// ---- de werkwagens ----
await doe(() => __md.BL.begin());
w = await stand();
assert.equal(w.v, 'brandwagen');
await p.evaluate(() => __md.BL.weg());
await doe(() => {});
w = await stand();
assert.ok(!w.v && !w.zichtbaar.includes('auto'), 'de brandweerwagen blijft bij je: ' + JSON.stringify(w));
await naarPlek();
console.log('  goed: brandweerwagen');

// de wagen die je zelf bouwde: een proefrit, en dan gaat hij naar de klant
await doe(async () => {
  const { R, S } = __md;
  await R.neem('auto', 'bakwagen');
  R.v.neerzetten(...R.wegplek(S.x, S.z, 0, R.v));
});
w = await stand();
assert.ok(!w.v && !w.zichtbaar.includes('auto'), 'de proefrit houdt niet op: ' + JSON.stringify(w));
console.log('  goed: proefrit');
await naarPlek();

// ---- je eigen auto en helikopter houd je ----
await p.evaluate(() => {
  const { PR } = __md;
  PR.verdien(9000);
  for (const v of ['auto', 'heli']) PR.koop(v);
});
await doe(() => __md.rijd('auto'));
await doe((n) => __md.raceNaar(n), RACES.indexOf('auto'));
await doe(() => __uit.race());
await doe(() => __uit.dicht());
w = await stand();
assert.ok(w.v === 'auto' && !w.bezig, 'je eigen auto is weg: ' + JSON.stringify(w));
await doe(() => __md.rijd('auto'));
await naarPlek();
await doe(() => __md.rijd('heli'));
await doe(() => __md.rondleiding('vlucht'));
await doe(() => __md.RL.stop());
w = await stand();
assert.equal(w.v, 'heli', 'je eigen helikopter is weg');
await doe(() => __md.rijd('heli'));
await doe(() => __md.rijd('heli'));
await naarPlek();
// ook als hij pas voor de rondvlucht komt
await doe(() => __md.rondleiding('vlucht'));
await doe(() => __md.RL.stop());
assert.equal((await stand()).v, 'heli', 'je eigen helikopter is na de rondvlucht weg');
console.log('  goed: eigen auto en helikopter');
await b.close();
s.stop();
console.log('geen gratis voertuigen: goed');
