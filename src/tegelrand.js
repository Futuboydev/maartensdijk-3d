// De materialen van straten en muren staan als tegels tegen elkaar aan in een plaatje. Door het inpakken loopt de kleur van de tegel
// ernaast een paar beeldpunten over de rand. Op het asfalt zag je daardoor om de paar meter een dun groen of oranje lijntje.

/**
 * geeft de rand van een tegel de kleur van wat er net naast ligt; hoe licht elk punt is blijft gelijk
 * d = de beeldpunten (rood, groen, blauw, dekking), S = hoe breed de tegel is, n = hoe breed de rand
 */
export function zuiver(d, S, n) {
  const licht = (i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 + 1,
    midden = (v) => Math.max(n, Math.min(S - 1 - n, v));
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      // in het midden van een rij is er niets te doen
      if (y >= n && y < S - n && x === n) x = S - n;
      const i = (y * S + x) * 4,
        j = (midden(y) * S + midden(x)) * 4,
        f = licht(i) / licht(j);
      for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, Math.round(d[j + k] * f));
    }
}
