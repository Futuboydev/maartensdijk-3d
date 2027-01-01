// Waar je koeien voert: twee sleufsilo's met kuil en een open koeienschuur met een voerhek, achter de nieuwe stal.
// Maten in a en b: a = naar het oosten, b = naar het zuiden. Wat hier staat is verzonnen.
const HOEK = [77.5, 199.6], // x en z van a = 0, b = 0
  SCHUIN = (17.5 * Math.PI) / 180,
  c = Math.cos(SCHUIN),
  s = Math.sin(SCHUIN);

/** van de maten van de voerplek naar het dorp */
export const uit = (a, b) => [HOEK[0] + c * a - s * b, HOEK[1] + s * a + c * b];
/** en terug */
export const naar = (x, z) => [c * (x - HOEK[0]) + s * (z - HOEK[1]), c * (z - HOEK[1]) - s * (x - HOEK[0])];

/** twee kuilen naast elkaar, open naar het westen. a0 = daar begint het voer, a1 = achterwand */
export const SILO = { a0: 52, a1: 62, hoog: 1.9, muur: 2.1, dik: 0.3 };
export const KUILEN = [
  { wat: 'mais', b0: 4, b1: 10 },
  { wat: 'gras', b0: 10.3, b1: 16.3 },
];
/** het voerhek loopt langs b, de koeien staan er zuidelijk van; het voer ligt op de strook ervoor */
export const HEK = { a0: 36, a1: 56, b: 24, diep: 7, strook: 1.05 };
export const KOEIEN = 18;
/** hier staat de mengwagen als niemand hem gebruikt, met de dissel het erf op */
const [sx, sz] = uit(47, 1.5);
export const STAL = { x: sx, z: sz, kijk: Math.atan2(-(uit(0, 1)[0] - uit(0, 0)[0]), -(uit(0, 1)[1] - uit(0, 0)[1])) };
/** waar je op de kaart heen springt: met de trekker klaar om hem aan te hangen */
const [mx, mz] = uit(44, 12),
  [ex, ez] = uit(45, 12);
export const VOERPLEK = { x: mx, z: mz, kijk: Math.atan2(-(ex - mx), -(ez - mz)) };

/** plek van koe i langs het hek */
export const koeplek = (i) => HEK.a0 + 0.75 + (i * (HEK.a1 - HEK.a0 - 1.5)) / (KOEIEN - 1);

/** staat hier een muur, een hek of een berg kuil? voor = tot hoever elke kuil al weg is, in meters */
export function muur(x, z, h = 0, voor = [0, 0]) {
  if (h > 2.2) return false;
  const [a, b] = naar(x, z);
  if (a < 35 || a > 63 || b < 3 || b > 32) return false;
  if (b > HEK.b - 0.08 && b < HEK.b + HEK.diep && a > HEK.a0 - 0.15 && a < HEK.a1 + 0.15) return true;
  const { a0, a1, dik } = SILO;
  if (a < a0 || a > a1 + dik || b < KUILEN[0].b0 - dik || b > KUILEN[1].b1 + dik) return false;
  if (a > a1) return true;
  const k = KUILEN.findIndex((q) => b > q.b0 && b < q.b1);
  return k < 0 || a > a0 + 0.5 + voor[k];
}
