// Of de randen van de materialen schoon zijn: geen kleur van de tegel ernaast, en geen lichte of donkere streep.
//   node test/tegelrand.mjs
import assert from 'node:assert/strict';
import esbuild from 'esbuild';
import { browser, luister, server } from './gereedschap.mjs';
import { randen, zuiver } from '../src/tegelrand.js';

// een egale tegel met een vreemde rand wordt weer egaal
{
  const S = 64,
    d = new Uint8ClampedArray(S * S * 4);
  for (let i = 0; i < S * S; i++) {
    const x = i % S,
      y = (i / S) | 0,
      rand = Math.min(x, y, S - 1 - x, S - 1 - y);
    d.set(rand < 1 ? [250, 60, 10, 200] : rand < 6 ? [120, 100, 70, 200] : [100, 100, 100, 200], i * 4);
  }
  const eerst = d.slice();
  zuiver(d, S, 0, 0);
  assert.deepEqual(d, eerst, 'Een tegel zonder rand hoort te blijven zoals hij is');
  zuiver(d, S, 8, 2);
  for (let i = 0; i < d.length; i += 4) {
    assert.ok(
      Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) <= 1,
      'Er zit nog kleur in de rand',
    );
    assert.ok(d[i] >= 95 && d[i] <= 105 && d[i + 3] === 200, 'De rand is lichter of donkerder dan de rest');
  }
  assert.deepEqual(randen(8, 512), [8, 2]);
  assert.deepEqual(randen(8, 256), [4, 1]);
}

// de echte materialen, op de maat van een computer en van een telefoon
const s = await server(),
  b = await browser(),
  p = await b.newPage();
luister(p);
await p.goto(s.url + 'data/lagen_k.webp');
const { outputFiles } = await esbuild.build({
  entryPoints: ['src/tegelrand.js'],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'TR',
});
await p.evaluate(outputFiles[0].text + ';window.TR=TR');
for (const S of [512, 256]) {
  const uit = await p.evaluate(async (S) => {
    const b = await createImageBitmap(document.images[0]),
      x = new OffscreenCanvas(S, S).getContext('2d', { willReadFrequently: true }),
      uit = [];
    x.imageSmoothingQuality = 'high';
    /** hoeveel de kleur van de rand hoogstens afwijkt van wat er net naast ligt, per kant gemiddeld */
    const meet = (d) => {
      let ver = 0;
      const rij = (kant, r) => {
        const som = [0, 0, 0];
        for (let i = 0; i < S; i++) {
          const j = 4 * [r * S + i, (S - 1 - r) * S + i, i * S + r, i * S + S - 1 - r][kant];
          for (let k = 0; k < 3; k++) som[k] += d[j + k] / S;
        }
        const l = som[0] * 0.3 + som[1] * 0.59 + som[2] * 0.11;
        return som.map((c) => c / l);
      };
      for (let kant = 0; kant < 4; kant++) {
        const mid = rij(kant, S / 32);
        for (let r = 0; r < S / 64; r++) rij(kant, r).forEach((c, k) => (ver = Math.max(ver, Math.abs(c - mid[k]))));
      }
      return ver;
    };
    // tegel 30 komt uit een ander plaatje en 31 is leeg
    for (let i = 0; i < 30; i++) {
      x.clearRect(0, 0, S, S);
      x.drawImage(b, (i % 8) * 512, (i >> 3) * 512, 512, 512, 0, 0, S, S);
      const d = x.getImageData(0, 0, S, S).data,
        voor = meet(d);
      TR.zuiver(d, S, ...TR.randen(i, S));
      uit.push([i, voor, meet(d)]);
    }
    return uit;
  }, S);
  console.log(S, uit.map(([i, a, c]) => `${i}: ${a.toFixed(2)} ${c.toFixed(2)}`).join('  '));
  for (const [i, voor, na] of uit) {
    assert.ok(na <= voor + 0.005, `Materiaal ${i} is door het schoonmaken erger geworden`);
    if ([5, 8, 9, 10, 12, 14, 16, 17, 19, 27].includes(i))
      assert.ok(na < 0.05, `Materiaal ${i} heeft nog een gekleurde rand van ${na.toFixed(3)}`);
  }
}
await b.close();
s.stop();
console.log('de randen van de materialen zijn schoon');
