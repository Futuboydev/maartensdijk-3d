// Achter de ramen buiten het dorp brandt 's avonds hier en daar licht, en diep in de nacht bijna nergens.
import assert from 'node:assert/strict';
import { browser, luister, server } from './gereedschap.mjs';

const s = await server(),
  b = await browser(),
  p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage();
luister(p);
await p.addInitScript(() => {
  window.requestAnimationFrame = () => 0;
  localStorage.setItem('md_kw', '"midden"');
});
await p.goto(s.url);
await p.waitForFunction(() => window.__md?.M.compleet && window.__md.M.buiten, null, { timeout: 60000, polling: 100 });
const warm = await p.evaluate(() => {
  const { M } = window.__md,
    gl = M.R.getContext();
  // drie straten in de omtrek; telt de warme beeldpunten per tijd
  const plek = [
    [1535, 2046, 116],
    [1464, 1498, 119],
    [-871, -1281, 55],
  ];
  return [20, 2].map((uur) => {
    M.dag.zet(uur);
    let n = 0;
    for (const [x, z, g] of plek) {
      M.B.leeg = true;
      for (let i = 0; i < 8; i++) M.teken(x, 1.7, z, (-g * Math.PI) / 180, 0.035, 0, { fov: 65 });
      // alleen vanaf de horizon omhoog: daar staan de huizen
      const h = Math.floor(M.h / 2),
        A = new Uint8Array(M.b * h * 4);
      gl.readPixels(0, Math.floor(M.h * 0.47), M.b, h, gl.RGBA, gl.UNSIGNED_BYTE, A);
      for (let i = 0; i < A.length; i += 4) if (A[i] > 120 && A[i] > A[i + 1] * 1.08 && A[i] > A[i + 2] * 1.35) n++;
    }
    return n;
  });
});
console.log('warme beeldpunten om 20 en 2 uur', warm.join());
assert.ok(warm[0] > 300, "Er brandt 's avonds geen licht in de huizen buiten het dorp: " + warm);
assert.ok(warm[1] < warm[0] / 4, 'Diep in de nacht brandt er nog te veel licht: ' + warm);
await b.close();
process.exit(0);
