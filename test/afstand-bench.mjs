// node test/afstand-bench.mjs
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
const wasm = await import('../src/afstandwasm.js?wasm');
// Meet de fallback apart door een lokale referentie te gebruiken.
function referentie(x, z, px, pz) {
  const uit = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const dx = x[i] - px,
      dz = z[i] - pz;
    uit[i] = dx * dx + dz * dz;
  }
  return uit;
}
// Wacht op bevestigde WASM-initialisatie (vereist #793).
assert.ok(await wasm.afstandWasmGereed, 'WASM-initialisatie mislukt of status ontbreekt; merge eerst #793');
for (const n of [32, 128, 512, 2048, 8192, 32768]) {
  const x = Float64Array.from({ length: n }, (_, i) => Math.sin(i) * 1000);
  const z = Float64Array.from({ length: n }, (_, i) => Math.cos(i) * 1000);
  assert.deepEqual(wasm.afstand2Batch(x, z, 12, 34), referentie(x, z, 12, 34));
  const herhaal = Math.max(100, Math.ceil(1000000 / n));
  function meet(fn) {
    for (let i = 0; i < 100; i++) fn(x, z, i, 34);
    const tijden = [];
    let controle = 0;
    for (let ronde = 0; ronde < 7; ronde++) {
      const start = performance.now();
      for (let i = 0; i < herhaal; i++) controle += fn(x, z, i, 34)[0];
      tijden.push((performance.now() - start) / herhaal);
    }
    assert.ok(Number.isFinite(controle));
    return tijden.sort((a, b) => a - b)[3];
  }
  const jsMs = meet(referentie);
  const hybrideMs = meet((...args) => {
    const uit = wasm.afstand2Batch(...args);
    assert.equal(wasm.afstandBackend(), n >= 128 ? 'wasm' : 'js');
    return uit;
  });
  console.log(JSON.stringify({ n, herhaal, jsMs, hybrideMs, backend: wasm.afstandBackend() }));
}
