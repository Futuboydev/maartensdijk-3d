// Gebouwd uit bouw/wasm/afstand.cpp met clang++ --target=wasm32 -O3 -nostdlib
// -Wl,--no-entry -Wl,--export=afstand2_batch -Wl,--export=binnen_straal -Wl,--export=__heap_base -Wl,--strip-all
const BIN =
  'AGFzbQEAAAABFAJgBn9/fHx/fwBgBn9/fHx8fwF/AwMCAAEFAwEAAgYPAn8BQYCIBAt/AEGAiAQLBzkEBm1lbW9yeQIADmFmc3RhbmQyX2JhdGNoAAANYmlubmVuX3N0cmFhbAABC19faGVhcF9iYXNlAwEKkwMC2gECBX8BfAJAIAVFDQAgBUEBcSEGQQAhBwJAIAVBAUYNACAFQX5xIQhBACEHIAQhBSABIQkgACEKA0AgBSAKKwMAIAKhIgsgC6IgCSsDACADoSILIAuioDkDACAFQQhqIApBCGorAwAgAqEiCyALoiAJQQhqKwMAIAOhIgsgC6KgOQMAIAVBEGohBSAJQRBqIQkgCkEQaiEKIAggB0ECaiIHRw0ACwsgBkUNACAEIAdBA3QiBWogACAFaisDACACoSICIAKiIAEgBWorAwAgA6EiAyADoqA5AwALC7QBAwF/AnwBf0EAIQYCQCAERAAAAAAAAAAAZEUNACAFRQ0AQQEhBiAAKwMAIAKhIgcgB6IgASsDACADoSIHIAeioCAEIASiIghjDQAgAUEIaiEGIABBCGohAUEBIQACQANAIAUgACIJRg0BIAYrAwAhBCABKwMAIQcgBkEIaiEGIAFBCGohASAJQQFqIQAgByACoSIHIAeiIAQgA6EiBCAEoqAgCGNFDQALCyAJIAVJIQYLIAYL';
let kern;
let laatsteAfstandBackend = 'js';
export const afstandBackend = () => laatsteAfstandBackend;
export const afstandWasmGereed =
  typeof WebAssembly !== 'undefined'
    ? Promise.resolve()
        .then(() => WebAssembly.instantiate(Uint8Array.from(atob(BIN), (c) => c.charCodeAt(0))))
        .then(({ instance }) => {
          kern = instance.exports;
        })
        .then(() => true)
        .catch(() => false)
    : Promise.resolve(false);
export function afstand2Batch(x, z, px, pz) {
  laatsteAfstandBackend = 'js';
  const n = x.length,
    uit = new Float64Array(n);
  if (z.length !== n) throw new RangeError('Ongelijke bufferlengtes');
  if (kern && n >= 128 && n <= 1000000) {
    try {
      const b = Number(kern.__heap_base.value),
        bytes = n * 8,
        nodig = b + 3 * bytes;
      if (nodig > kern.memory.buffer.byteLength)
        kern.memory.grow(Math.ceil((nodig - kern.memory.buffer.byteLength) / 65536));
      const mem = kern.memory.buffer;
      new Float64Array(mem, b, n).set(x);
      new Float64Array(mem, b + bytes, n).set(z);
      kern.afstand2_batch(b, b + bytes, px, pz, b + 2 * bytes, n);
      uit.set(new Float64Array(mem, b + 2 * bytes, n));
      laatsteAfstandBackend = 'wasm';
      return uit;
    } catch {
      /* JS blijft beschikbaar */
    }
  }
  for (let i = 0; i < n; i++) {
    const dx = x[i] - px,
      dz = z[i] - pz;
    uit[i] = dx * dx + dz * dz;
  }
  return uit;
}

export function binnenStraal(x, z, px, pz, r) {
  const n = x.length;
  if (z.length !== n) throw new RangeError('Ongelijke bufferlengtes');
  if (!(r > 0)) return false;
  if (kern && n >= 128 && n <= 1000000) {
    try {
      const b = Number(kern.__heap_base.value),
        bytes = n * 8,
        nodig = b + 2 * bytes;
      if (nodig > kern.memory.buffer.byteLength)
        kern.memory.grow(Math.ceil((nodig - kern.memory.buffer.byteLength) / 65536));
      new Float64Array(kern.memory.buffer, b, n).set(x);
      new Float64Array(kern.memory.buffer, b + bytes, n).set(z);
      return Boolean(kern.binnen_straal(b, b + bytes, px, pz, r, n));
    } catch {
      /* JS blijft beschikbaar */
    }
  }
  for (let i = 0; i < n; i++) if (Math.hypot(x[i] - px, z[i] - pz) < r) return true;
  return false;
}
