import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import assert from 'node:assert/strict';

// Eén hoekpunt van het voertuigformaat beslaat 20 bytes. Elke index is 16 bits.
export async function leesModel(naam) {
  assert.match(naam, /^[a-z0-9_-]+$/i);
  const basis = new URL('../public/data/' + naam, import.meta.url);
  const model = JSON.parse(await readFile(new URL(basis.href + '.json'), 'utf8'));
  const bron = await readFile(new URL(basis.href + '.bin'));
  const data = bron[0] === 31 && bron[1] === 139 ? gunzipSync(bron) : bron;
  let aantal = 0;
  for (const [deel, velden] of Object.entries(model.delen)) {
    const label = naam + ' / ' + deel;
    const [n, m, o, i] = velden;
    assert.ok(
      [n, m, o, i].every((v) => Number.isSafeInteger(v) && v >= 0),
      label,
    );
    assert.ok(n > 0 && m > 0 && m % 3 === 0 && o % 2 === 0 && i % 2 === 0, label);
    assert.ok(o + n * 20 <= data.length && i + m * 2 <= data.length, label + ' buiten bestand');
    for (let j = 0; j < m; j++) assert.ok(data.readUInt16LE(i + j * 2) < n, label + ' ongeldige index ' + j);
    aantal += m / 3;
  }
  assert.ok(aantal > 0, naam);
  return { model, data, aantal };
}

// Deel de gecontroleerde gegevens tussen de twee aanroepen van laadModel.
export function modelLader() {
  const cache = new Map();
  function haal(pad) {
    const naam = pad.replace(/\.(json|bin)$/, '');
    if (!cache.has(naam)) cache.set(naam, leesModel(naam));
    return cache.get(naam);
  }
  return {
    async json(pad) {
      return (await haal(pad)).model;
    },
    async bin(pad) {
      return Uint8Array.from((await haal(pad)).data).buffer;
    },
  };
}
