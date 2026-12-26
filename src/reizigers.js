// De andere reizigers in het rijtuig waar je zelf in zit. Kent geen beeld: wandelbeeld.js tekent ze, coupe.js de banken.
const RAAM = 1.9; // elke zoveel meter een raam met banken, zie coupe.js

/** wie waar zit: het raam, vooruit (-1) of achteruit (1), de kant van de trein, en bij het raam (1) of het gangpad (-1) */
const PLEKKEN = [
  [0, 1, -1, -1],
  [1, 1, 1, -1],
  [1, -1, -1, 1],
  [2, 1, -1, 1],
  [2, -1, 1, 1],
  [4, 1, 1, 1],
  [5, 1, -1, -1],
  [-1, -1, -1, 1],
  [-1, 1, 1, 1],
  [-2, -1, 1, -1],
  [-2, -1, -1, 1],
  [-4, -1, 1, 1],
];
/** een groepje zoals in wandelaars.js; weg zolang je niet in de trein zit */
export const reizigers = () => ({
  vast: true,
  hond: null,
  weg: true,
  L: PLEKKEN.map((plek, i) => ({ plek, nr: 80 + i, zit: 0, x: 0, z: 0, y: 0, kijk: 0, v: 0, loop: 0, om: 0 })),
});
/** ze schuiven mee met de bak k uit trein.js; nr = nummer van de trein, zit = hoogte van de bank, t = seconden */
export function schuif(groep, k, nr, zit, t) {
  const vx = -Math.sin(k.kijk),
    vz = -Math.cos(k.kijk);
  for (const p of groep.L) {
    const [raam, r, kant, bij] = p.plek,
      a = raam * RAAM + r * 0.68,
      o = kant * (0.86 + bij * 0.23),
      // meestal naar buiten, soms voor zich uit
      w = Math.sin(t * 0.21 + p.nr * 1.9) + 0.6 * Math.sin(t * 0.083 + p.nr);
    p.x = k.x + vx * a - vz * o;
    p.z = k.z + vz * a + vx * o;
    p.kijk = k.kijk + (r > 0 ? Math.PI : 0);
    p.om = kant * r * 0.75 * Math.max(0, Math.min(1, w * 1.6 + 0.5));
    p.zit = zit;
    p.trein = nr;
  }
}
