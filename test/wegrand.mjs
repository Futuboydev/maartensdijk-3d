// Zijn de wegranden buiten het dorp recht, en zijn de smalle doorsteken er nog? Leest de kaart met randen, zie bouw/wegrand.py.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { browser } from './gereedschap.mjs';

const plaat = process.argv[2] || new URL('../public/data/buiten_vlak.webp', import.meta.url);
const b = await browser();
try {
  const p = await b.newPage();
  const r = await p.evaluate(async (s) => {
    const im = await createImageBitmap(await (await fetch('data:image/webp;base64,' + s)).blob()),
      // een recht stuk fietspad met een weg ernaast; links boven ligt op x -1109, z -740
      [X, Y, B, H] = [1215, 1030, 60, 60],
      c = new OffscreenCanvas(B, H).getContext('2d');
    c.drawImage(im, -X, -Y);
    const d = c.getImageData(0, 0, B, H).data,
      v = (x, y) => d[(y * B + x) * 4] / 255,
      kant = [];
    let door = 0;
    for (let y = 0; y < H; y++) {
      // de buitenste rand van het fietspad, van rechts gezien
      let x = B - 1;
      while (x > 0 && v(x, y) < 0.75) x--;
      kant.push(x + (v(x, y) - 0.75) / (v(x, y) - v(x + 1, y)));
      // ligt er tussen weg en fietspad geen gras, dan is dat een doorsteek
      let gras = false;
      for (let q = x; q > x - 9 && q > 0; q--) gras ||= v(q, y) < 0.74;
      if (!gras) door++;
    }
    // hoeveel de rand afwijkt van een rechte lijn over twee meter
    let som = 0;
    for (let i = 1; i < H - 1; i++) som += (kant[i] - (kant[i - 1] + kant[i + 1]) / 2) ** 2;
    return { maat: [im.width, im.height], golf: Math.sqrt(som / (H - 2)), door };
  }, readFileSync(plaat).toString('base64'));
  console.log(r);
  assert.deepEqual(r.maat, [4096, 4096]);
  assert.ok(r.golf < 0.06, 'de rand van het fietspad golft ' + (r.golf * 100).toFixed(0) + ' cm');
  assert.ok(r.door > 1, 'de doorsteken tussen het fietspad en de weg zijn weg');
} finally {
  await b.close();
}
