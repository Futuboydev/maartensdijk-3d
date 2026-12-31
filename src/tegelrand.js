// De materialen van straten en muren staan als tegels tegen elkaar aan in een plaatje. Door het inpakken loopt de kleur van de tegel
// ernaast zes tot acht beeldpunten over de rand, en de helderheid een of twee. Op het asfalt, op damwand en op dakpannen zag je
// daardoor om de paar meter een dun groen of oranje lijntje.

// per materiaal: over hoeveel beeldpunten de kleur schoon moet, en over hoeveel de helderheid (bij tegels van 512 breed).
// Baksteen en hout grenzen aan hun eigen soort en blijven zoals ze zijn. Waar een voeg op de rand ligt, blijft de helderheid staan.
const STEEN = [0, 0],
  VOEG = [8, 0],
  GLAD = [8, 2],
  FIJN = [3, 0],
  PER = { 0: STEEN, 1: STEEN, 2: FIJN, 3: STEEN, 4: FIJN, 5: GLAD, 7: STEEN, 25: FIJN, 26: FIJN };
for (const i of [6, 11, 12, 13, 18, 19, 20, 28, 30, 31]) PER[i] = VOEG;
export const randen = (i, S) => (PER[i] || GLAD).map((n) => Math.round((n * S) / 512));

/** wat er even ver aan de andere kant van de schone rand ligt, voor elke plek op de tegel */
const spiegel = (S, n) =>
  Array.from({ length: S }, (_, v) => (v < n ? 2 * n - 1 - v : v >= S - n ? 2 * (S - n) - 1 - v : v));

/**
 * geeft de rand van een tegel de kleur van wat er net naast ligt; hoe licht elk punt is blijft gelijk, behalve op de buitenste g
 * d = de beeldpunten (rood, groen, blauw, dekking), S = hoe breed de tegel is, n = hoe breed de rand
 */
export function zuiver(d, S, n, g = 0) {
  if (!n) return;
  const b = d.slice(),
    licht = (i) => b[i] * 0.3 + b[i + 1] * 0.59 + b[i + 2] * 0.11 + 1,
    K = spiegel(S, n),
    H = spiegel(S, g);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      // in het midden van een rij is er niets te doen
      if (y >= n && y < S - n && x === n) x = S - n;
      const i = (y * S + x) * 4,
        j = (K[y] * S + K[x]) * 4,
        f = licht((H[y] * S + H[x]) * 4) / licht(j);
      for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, Math.round(b[j + k] * f));
    }
}
