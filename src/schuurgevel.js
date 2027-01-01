// De voorgevel van de groene schuur openmaken: haalt in het blok van de wereld de dichte deur weg en knipt de wand eromheen op maat.
// De wereld hoeft er niet opnieuw voor gebouwd te worden. Rekent alleen, zonder beeld.
import { MAAT, naarSchuur } from './schuur.js';

const RUIM = 0.02, // de sponning zit hiertegenaan
  VOOR = (l) => l > -0.4 && l < 0.1;

/** b = blok uit laad.js { cx, cy, nv, p, n, u, k, i, breed }, lagen = I.lagen. Geeft hoeveel vlakken er nieuw zijn */
export function knipGevel(b, lagen) {
  const P = new Int16Array(b.p),
    N = new Int8Array(b.n),
    U = new Int16Array(b.u),
    K = new Uint8Array(b.k),
    I = b.breed ? new Uint32Array(b.i) : new Uint16Array(b.i),
    wand = ['damwand', 'beton'].map((n) => lagen.indexOf(n)),
    { deur: B, deurhoog: DH } = MAAT,
    plek = (v) => [...naarSchuur(b.cx + P[v * 4] * 0.01, -b.cy + P[v * 4 + 2] * 0.01), P[v * 4 + 1] * 0.01],
    punt = (v) => {
      const [, r, y] = plek(v);
      return {
        r,
        y,
        a: [0, 1, 2, 3].flatMap((j) => [P[v * 4 + j], N[v * 4 + j], K[v * 4 + j], j < 2 ? U[v * 2 + j] : 0]),
      };
    },
    vrij = [],
    nieuw = [];
  for (let t = 0; t < I.length; t += 3) {
    const Q = [I[t], I[t + 1], I[t + 2]],
      W = Q.map(plek);
    if (!W.every((q) => VOOR(q[0]) && Math.abs(q[1]) < 8.3)) continue;
    const laag = K[Q[0] * 4 + 3],
      muur = wand.includes(laag) && W.every((q) => q[1] > -7.6);
    if (muur) {
      const A = Q.map(punt);
      for (const stuk of [
        knip(A, 'r', -B - RUIM, -1),
        knip(A, 'r', B + RUIM, 1),
        knip(knip(knip(A, 'r', -B - RUIM, 1), 'r', B + RUIM, -1), 'y', DH + RUIM, 1),
      ])
        for (let j = 2; j < stuk.length; j++) nieuw.push([stuk[0], stuk[j - 1], stuk[j]]);
    } else if (!W.every((q) => q[1] > -2.4 && q[1] < 2.9 && q[2] < 4)) continue; // de dichte deur met zijn kozijn
    I[t + 1] = I[t + 2] = I[t];
    vrij.push(t);
  }
  if (vrij.length < nieuw.length) throw new Error('de gevel van de groene schuur is anders dan verwacht');
  // de nieuwe vlakken komen op de plek van de oude, zodat ze net zo ver weg te zien zijn
  const nv = P.length / 4,
    groei = (A, m, doe) => {
      const uit = new A.constructor(A.length + nieuw.length * 3 * m);
      uit.set(A);
      nieuw.flat().forEach((q, i) => {
        for (let j = 0; j < m; j++) uit[A.length + i * m + j] = Math.round(q.a[j * 4 + doe]);
      });
      return uit.buffer;
    };
  nieuw.forEach((_, i) => {
    for (let j = 0; j < 3; j++) I[vrij[i] + j] = nv + i * 3 + j;
  });
  Object.assign(b, { p: groei(P, 4, 0), n: groei(N, 4, 1), k: groei(K, 4, 2), u: groei(U, 2, 3), i: I.buffer });
  b.nv = nv + nieuw.length * 3;
  if (!b.breed && b.nv > 65535) throw new Error('te veel punten in dit blok');
  return nieuw.length;
}
/** houdt van een bol vlak wat aan een kant van een lijn ligt: kant 1 = erboven, -1 = eronder */
function knip(A, as, waar, kant) {
  const uit = [];
  A.forEach((p, i) => {
    const q = A[(i + 1) % A.length],
      dp = (p[as] - waar) * kant,
      dq = (q[as] - waar) * kant;
    if (dp >= 0) uit.push(p);
    if (dp > 0 !== dq > 0 && dp !== dq && dp !== 0 && dq !== 0) {
      const f = dp / (dp - dq),
        m = (a, c) => a + (c - a) * f;
      uit.push({ r: m(p.r, q.r), y: m(p.y, q.y), a: p.a.map((v, j) => m(v, q.a[j])) });
    }
  });
  return uit;
}
