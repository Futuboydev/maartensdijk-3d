// De Kerkdijk in Westbroek: ligt de lijn in kerkdijk.js op de echte weg, en staan de strepen aan beide kanten op het asfalt?
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BREED, KERKDIJK, KLINKERS, STREEP, vanaf, WEG } from '../src/kerkdijk.js';
import { strepen } from '../src/strepen.js';
import { Wegennet } from '../src/wegennet.js';

const lees = (n) => JSON.parse(readFileSync(new URL('../public/data/' + n, import.meta.url)));
const net = new Wegennet(lees('buiten_wegen.json'), lees('dorp.json').rand);
net.erbij({ ...lees('kern/land.json'), los: true });
const heet = (naam) => net.wegen.filter((q) => net.namen[q.naam - 1] === naam),
  dijk = heet('Kerkdijk'),
  dr = heet('Dr. Welfferweg');
assert.ok(dijk.length && dr.length);
// de hoofdweg ligt overal binnen een paar meter van de lijn; zijtakken van de Dr. Welfferweg liggen verder weg
for (const q of dijk)
  for (const [x, z] of q.P) assert.ok(vanaf(x, z) < 8, `${x},${z} ligt ${vanaf(x, z)} meter van de lijn`);
const ver = dr.flatMap((q) => q.P).filter(([x, z]) => vanaf(x, z) > BREED - 2);
assert.ok(ver.length < 12, ver.length + ' punten van de Dr. Welfferweg vallen erbuiten');
assert.ok(vanaf(-4222, 760) > 30 && vanaf(-3000, 2100) > 500);
console.log('de lijn ligt op de weg');

const lang = dijk.reduce((a, q) => (q.lang > a.lang ? q : a)),
  l = strepen(net, lang),
  [streep, gat, half, uit] = STREEP;
assert.ok(l.length > 1200, 'te weinig strepen: ' + l.length);
for (const [x, z, , , a, b] of l) {
  assert.ok(x < KLINKERS, 'op de klinkers horen geen strepen');
  assert.ok(a === streep / 2 && b === half);
  assert.ok(vanaf(x, z) < 9);
}
// links en rechts tegenover elkaar, en allebei ruim op het asfalt
const [p, q] = l;
assert.ok(Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - 2 * uit) < 0.05);
assert.ok(uit + half < lang.h);
const na = l[2];
assert.ok(Math.abs(Math.hypot(p[0] - na[0], p[1] - na[1]) - streep - gat) < 0.1);
// andere wegen houden hun eigen strepen
assert.ok(!dr.some((w) => strepen(net, w).some((s) => s[4] === streep / 2 && s[5] === half && w.h > 2.7)));
assert.equal((KERKDIJK.match(/vec2\(-/g) || []).length, WEG.length, 'de videokaart krijgt dezelfde lijn');
console.log('goed');
