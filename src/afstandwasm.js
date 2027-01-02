// Gebouwd uit bouw/wasm/afstand.cpp met clang++ --target=wasm32 -O3 -nostdlib
// -Wl,--no-entry -Wl,--export=afstand2_batch -Wl,--export=__heap_base -Wl,--strip-all
const BIN = 'AGFzbQEAAAABCgFgBn9/fHx/fwADAgEABQMBAAIGDwJ/AUGAiAQLfwBBgIgECwcpAwZtZW1vcnkCAA5hZnN0YW5kMl9iYXRjaAAAC19faGVhcF9iYXNlAwEK3QEB2gECBX8BfAJAIAVFDQAgBUEBcSEGQQAhBwJAIAVBAUYNACAFQX5xIQhBACEHIAQhBSABIQkgACEKA0AgBSAKKwMAIAKhIgsgC6IgCSsDACADoSILIAuioDkDACAFQQhqIApBCGorAwAgAqEiCyALoiAJQQhqKwMAIAOhIgsgC6KgOQMAIAVBEGohBSAJQRBqIQkgCkEQaiEKIAggB0ECaiIHRw0ACwsgBkUNACAEIAdBA3QiBWogACAFaisDACACoSICIAKiIAEgBWorAwAgA6EiAyADoqA5AwALCw==';
let kern;
if (typeof WebAssembly !== 'undefined') {
  Promise.resolve().then(() => WebAssembly.instantiate(Uint8Array.from(atob(BIN), c => c.charCodeAt(0))))
    .then(({ instance }) => { kern = instance.exports; }).catch(() => {});
}
export function afstand2Batch(x, z, px, pz) {
  const n = x.length, uit = new Float64Array(n);
  if (z.length !== n) throw new RangeError('Ongelijke bufferlengtes');
  if (kern && n >= 128 && n <= 1000000) {
    try {
      const b = Number(kern.__heap_base.value), bytes = n * 8, nodig = b + 3 * bytes;
      if (nodig > kern.memory.buffer.byteLength) kern.memory.grow(Math.ceil((nodig - kern.memory.buffer.byteLength) / 65536));
      const mem = kern.memory.buffer;
      new Float64Array(mem, b, n).set(x);
      new Float64Array(mem, b + bytes, n).set(z);
      kern.afstand2_batch(b, b + bytes, px, pz, b + 2 * bytes, n);
      uit.set(new Float64Array(mem, b + 2 * bytes, n));
      return uit;
    } catch { /* JS blijft beschikbaar */ }
  }
  for (let i = 0; i < n; i++) {
    const dx = x[i] - px, dz = z[i] - pz;
    uit[i] = dx * dx + dz * dz;
  }
  return uit;
}
