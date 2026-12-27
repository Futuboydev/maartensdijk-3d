// De erven aan de zuidrand van het dorp: een vijver waar je omheen loopt, zand waar niets groeit, en gras in plaats van tegels.
//   node test/zuidrand.mjs
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { Vlakte } from '../src/buiten.js';

const DATA = path.resolve(import.meta.dirname, '../public/data'),
  bin = (n) => {
    const b = zlib.gunzipSync(fs.readFileSync(path.join(DATA, n)));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  },
  [GRAS, , WATER] = [0, 1, 2],
  [WEIDE, TEGELS, GRIND] = [1, 4, 7], // zie TERREIN in bouw/wegsoort.py
  land = new Vlakte(
    -2324,
    1770,
    [-2324, -2326, 1772, 1770],
    bin('buiten_grond.bin'),
    null,
    new Uint8Array(bin('buiten_soort.bin')),
  ),
  // x en noord in meters
  soort = (x, y) => land.soort(x, -y),
  tuin = (x, y) => land.stof(x, -y) >> 4;

for (const [x, y] of [
  [-766, -953],
  [-768, -961],
  [-771, -970],
]) {
  assert.equal(soort(x, y), WATER, `geen water in de vijver bij ${x}, ${y}`);
  assert.ok(land.vast(x, -y), 'je loopt over het water');
}
// de oever, de paardenbak en de longeerbak
for (const [x, y] of [
  [-760, -960],
  [-775, -962],
  [-728, -968],
  [-738, -995],
  [-718, -945],
]) {
  assert.equal(tuin(x, y), GRIND, `hier hoort zand te liggen: ${x}, ${y}`);
  assert.equal(soort(x, y), GRAS);
  assert.ok(!land.vast(x, -y), `je loopt vast op het zand bij ${x}, ${y}`);
}
// het grasland eromheen was een veld van zestig meter stoeptegels
let gras = 0,
  steen = 0;
for (let y = -1000; y < -930; y += 2)
  for (let x = -790; x < -778; x += 2) {
    gras += tuin(x, y) === WEIDE;
    steen += tuin(x, y) === TEGELS;
  }
console.log({ gras, steen });
assert.ok(gras > 100 && !steen, 'er liggen weer tegels in het gras');
console.log('goed');
