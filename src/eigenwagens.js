// De wagens met een eigen model uit public/data: ophalen als ze nodig zijn, en het getal waarmee anderen in een kamer weten welke
// uitvoering van de auto je rijdt.
import { EIGEN, LAK, laadBakwagen, OPBOUW } from './bakwagen.js';
import { laadBrandwagen } from './brandwagen.js';
import { laadTaxi } from './taxiwagen.js';
import { AUTOS, laadWegmodel } from './wegmodellen.js';

const LADERS = {
    motorfiets: (M) => laadWegmodel(M, 'motorfiets'),
    vrachtwagen: (M) => laadWegmodel(M, 'vrachtwagen'),
    brandwagen: laadBrandwagen,
    bakwagen: laadBakwagen,
    taxi: laadTaxi,
  },
  KLEUREN = Object.keys(LAK),
  ZWAAI = 50, // de brandweerwagen met zwaailicht
  BAK = 100; // en vanaf hier de bakwagen, met opbouw en kleur

export const laadWagen = (M, soort) => LADERS[soort]?.(M) || Promise.resolve();

export function naarGetal(v) {
  if (v.variant === 'brandwagen' && v.zwaai) return ZWAAI;
  if (v.variant !== 'bakwagen') return AUTOS.indexOf(v.variant || 'auto');
  return BAK + OPBOUW.indexOf(EIGEN.opbouw) + 10 * KLEUREN.indexOf(EIGEN.kleur);
}
/** geeft { soort, zwaai, wens }; met iets onbekends wordt het de gewone auto */
export function uitGetal(n) {
  if (n === ZWAAI) return { soort: 'brandwagen', zwaai: true };
  const opbouw = OPBOUW[(n - BAK) % 10],
    kleur = KLEUREN[Math.floor((n - BAK) / 10)];
  if (n >= BAK && opbouw && kleur) return { soort: 'bakwagen', zwaai: false, wens: { opbouw, kleur } };
  return { soort: AUTOS[n] || 'auto', zwaai: false };
}
