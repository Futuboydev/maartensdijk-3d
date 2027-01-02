import assert from 'node:assert/strict';
import { Robotwegen, pad } from '../src/robotweg.js';
const wegen = new Robotwegen(
  [
    {
      s: 0,
      h: 3,
      P: [
        [0, 0],
        [10, 0],
        [20, 0],
      ],
    },
    {
      s: 0,
      h: 3,
      P: [
        [20, 0],
        [20, 10],
        [20, 20],
      ],
    },
  ],
  () => false,
);
const w = wegen.W[0];
assert.deepEqual(wegen.stuk(w, 5, 15), [
  [5, 0, 0, 3],
  [10, 0, 0, 3],
  [15, 0, 0, 3],
]);
assert.deepEqual(wegen.stuk(w, 15, 5), [
  [15, 0, 0, 3],
  [10, 0, 0, 3],
  [5, 0, 0, 3],
]);
assert.deepEqual(wegen.stuk(w, 10, 10), [
  [10, 0, 0, 3],
  [10, 0, 0, 3],
]);
const route = wegen.zoek(wegen.bij(5, 0), wegen.bij(20, 15));
assert.deepEqual(route, [
  [5, 0, 0, 3],
  [10, 0, 0, 3],
  [20, 0, 0, 3],
  [20, 10, 0, 3],
  [20, 15, 0, 3],
]);
const a = { x: 0, z: 0 },
  b = { x: 5, z: 0 };
const vrij = pad(() => false, a, b);
assert.ok(vrij && vrij.length === 2);
assert.equal(
  pad(() => true, a, b),
  null,
);
console.log('Robotweg-regressies geslaagd');
