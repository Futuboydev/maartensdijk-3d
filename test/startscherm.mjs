import assert from 'node:assert/strict';

// Controleer vóór de eerste klik. Playwright schuift een knop anders zelf in beeld.
export async function startscherm(p, mobiel, plek) {
  const maten = mobiel
    ? [
        [375, 667],
        [667, 375],
      ]
    : [[720, 405]];
  const teksten = plek
    ? { nl: 'Ga naar deze plek', en: 'Go to this spot' }
    : { nl: 'Begin met lopen', en: 'Start walking' };
  await p.evaluate(() => document.fonts.ready);
  // met alles open moet het ook passen
  await p.evaluate(() => document.querySelector('#b_meer')?.click());
  for (const [width, height] of maten) {
    await p.setViewportSize({ width, height });
    for (const taal of mobiel ? ['en', 'nl'] : ['nl', 'en']) {
      assert.equal(await p.textContent('#looptekst'), teksten[taal]);
      const onbereikbaar = await p.evaluate(() => {
        const mis = [];
        for (const knop of document.querySelectorAll('#begin button:not(.tekoop, [hidden])')) {
          const r = knop.getBoundingClientRect();
          const midden = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (
            knop.disabled ||
            !knop.contains(midden) ||
            r.top < 0 ||
            r.bottom > innerHeight ||
            r.left < 0 ||
            r.right > innerWidth
          )
            mis.push(knop.id);
        }
        return mis;
      });
      assert.deepEqual(onbereikbaar, [], `Knoppen buiten beeld of afgedekt bij ${width} × ${height} (${taal})`);
      if (mobiel) await p.tap('#taalknop');
      else await p.click('#taalknop');
    }
  }
}
