// De kortste weg vooruit van de ene plek en kijkrichting naar de andere voor iets met een draaicirkel: bocht, recht of bocht,
// bocht (de zes wegen van Dubins). De machines waar een personeelslid op rijdt keren hiermee. Alleen rekenen.
const { sin, cos, sqrt, acos, atan2, PI } = Math,
  rond = (a) => ((a % (2 * PI)) + 2 * PI) % (2 * PI),
  STAP = 0.5;

/** de drie stukken van elke weg: [soort, lengte] met + is linksom, - rechtsom en 0 recht; lengtes in draaicirkels */
function vormen(a, b, d) {
  const L = [],
    zet = (s, t, p, q) => [t, p, q].every(Number.isFinite) && L.push(s.map((k, i) => [k, [t, p, q][i]])),
    sa = sin(a),
    ca = cos(a),
    sb = sin(b),
    cb = cos(b),
    cab = cos(a - b);
  let p = sqrt(2 + d * d - 2 * cab + 2 * d * (sa - sb)),
    h = atan2(cb - ca, d + sa - sb);
  zet([1, 0, 1], rond(h - a), p, rond(b - h));
  p = sqrt(2 + d * d - 2 * cab + 2 * d * (sb - sa));
  h = atan2(ca - cb, d - sa + sb);
  zet([-1, 0, -1], rond(a - h), p, rond(h - b));
  p = sqrt(-2 + d * d + 2 * cab + 2 * d * (sa + sb));
  h = atan2(-ca - cb, d + sa + sb) - atan2(-2, p);
  zet([1, 0, -1], rond(h - a), p, rond(h - b));
  p = sqrt(d * d - 2 + 2 * cab - 2 * d * (sa + sb));
  h = atan2(ca + cb, d - sa - sb) - atan2(2, p);
  zet([-1, 0, 1], rond(a - h), p, rond(b - h));
  p = rond(2 * PI - acos((6 - d * d + 2 * cab + 2 * d * (sa - sb)) / 8));
  let t = rond(a - atan2(ca - cb, d - sa + sb) + p / 2);
  zet([-1, 1, -1], t, p, rond(a - b - t + p));
  p = rond(2 * PI - acos((6 - d * d + 2 * cab + 2 * d * (sb - sa)) / 8));
  t = rond(-a + atan2(-ca + cb, d + sa - sb) + p / 2);
  zet([1, -1, 1], t, p, rond(b - a - t + p));
  return L;
}
/** alle wegen van plek naar plek ({ x, z, kijk }) met draaicirkel r, de kortste eerst: { lang, punten: [{ x, z, kijk }] } */
export function wegen(van, naar, r) {
  // kijkrichting 0 is naar -z en plus is linksom: met u = -z en w = -x is dat een gewone hoek
  const u = van.z - naar.z,
    w = van.x - naar.x,
    lijn = atan2(w, u);
  return vormen(rond(van.kijk - lijn), rond(naar.kijk - lijn), Math.hypot(u, w) / r)
    .map((stukken) => {
      let { x, z, kijk } = van;
      const punten = [{ x, z, kijk }];
      for (const [k, l] of stukken) {
        const n = Math.ceil((l * r) / STAP),
          s = (l * r) / (n || 1);
        for (let i = 0; i < n; i++) {
          const midden = kijk + (k * s) / r / 2;
          x -= sin(midden) * s;
          z -= cos(midden) * s;
          kijk += (k * s) / r;
          punten.push({ x, z, kijk });
        }
      }
      return { lang: stukken.reduce((t, [, l]) => t + l, 0) * r, punten };
    })
    .sort((a, b) => a.lang - b.lang);
}
