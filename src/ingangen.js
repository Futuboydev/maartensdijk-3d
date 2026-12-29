// Eén lijst voor de kaart, het overzicht en de wegwijzers voor de deuren.
import { DEUR as koffie } from './koffieplek.js';
import { DEUR as stal } from './stal.js';
import { DEUR as school } from './klas.js';
import { DEUR as sport } from './sporthal.js';
import { DEUR as brandweer } from './brandweer.js';
import { DEUR as kantine } from './kantine.js';
import { DEUR as maarten } from './maartenskerk.js';
import { DEUR as kerk } from './kerk.js';
import { DEUR as schuur } from './schuur.js';
import { DEUR as grotestal } from './grotestal.js';
import { t } from './taal.js';

export const FABRIEK = { x: -1282, y: 156.3, k: 112, naam: '1906 Makers van charcuterie' };
export function ingangen() {
  return [
    [koffie, t('Koffie aan de Tolakkerweg')],
    [stal, t('Melkstal')],
    [school, t('Kingschool')],
    [sport, t('Sporthal De Vierstee')],
    [brandweer, t('Brandweerkazerne')],
    [kantine, t('Voetbalkantine')],
    [maarten, t('Sint-Maartenskerk')],
    [kerk, t('Dorpskerk')],
    [schuur, t('Groene schuur – balen lossen')],
    [grotestal, t('Grote stal')],
  ].map(([plek, naam]) => {
    const [a, b] = plek.u,
      d = plek === grotestal ? 7 : plek === schuur ? 4 : 1.6;
    return {
      naam,
      ingang: true,
      plek,
      x: plek.x - d * a,
      y: -plek.z + d * b,
      k: (-Math.atan2(-a, -b) * 180) / Math.PI,
    };
  });
}
