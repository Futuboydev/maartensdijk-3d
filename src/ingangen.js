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
import { DEUR as slagerij, naarDorp as bijSlagerij } from './slagerij.js';
import { DEUR as wagenbouw } from './wagenbouw.js';
import { DEUR as bakker } from './bakker.js';
import { DEUR as bloemist } from './bloemist.js';
import { DEUR as boekwinkel } from './boekwinkel.js';
import { DEUR as kapper } from './kapper.js';
import { DEUR as bibliotheek } from './bibliotheek.js';
import { DEUR as tankstation } from './tankstation.js';
import { DEUR as huisarts } from './huisarts.js';
import { DEUR as fietsenmaker } from './fietsenmaker.js';
import { DEUR as dierenarts } from './dierenarts.js';
import { DEUR as ijssalon } from './ijssalon.js';
import { DEUR as pannenkoek } from './pannenkoek.js';
import { DEUR as drogist } from './drogist.js';
import { DEUR as kledingwinkel } from './kledingwinkel.js';
import { DEUR as eethuis } from './eethuis.js';
import { DEUR as slagerswinkel } from './slagerswinkel.js';
import { DEUR as snackbar } from './snackbar.js';
import { DEUR as supermarkt } from './supermarkt.js';
import { BOER as boerderij } from './dorpswegerf.js';
import { t } from './taal.js';

/** 1906 aan de Industrieweg 40: het laadperron, waar de vrachtwagen laadt en waar je heen springt */
const [px, pz] = bijSlagerij(-3.4, 4.6);
export const FABRIEK = { x: px, y: -pz, k: 350, naam: '1906 Makers van charcuterie' };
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
    [slagerij, FABRIEK.naam],
    [wagenbouw, t('Wagenbouw')],
    [bakker, t('Bakkerij')],
    [bloemist, t('Bloemenwinkel')],
    [boekwinkel, t('Boekwinkel')],
    [kapper, t('Kapper')],
    [bibliotheek, t('Bibliotheek')],
    [tankstation, t('Tankstation')],
    [huisarts, t('Huisarts')],
    [fietsenmaker, t('Fietsenmaker')],
    [dierenarts, t('Dierenarts')],
    [ijssalon, t('IJssalon')],
    [pannenkoek, t('Pannenkoekenhuis')],
    [drogist, t('Drogist')],
    [kledingwinkel, t('Kledingwinkel')],
    [eethuis, t('Eethuis')],
    [slagerswinkel, t('Slagerswinkel')],
    [snackbar, t('Snackbar')],
    [supermarkt, t('Supermarkt')],
    [boerderij, t('Boerderij aan de Dorpsweg')],
  ].map(([plek, naam]) => {
    const [a, b] = plek.u,
      d = plek === grotestal ? 7 : plek === schuur || plek === wagenbouw ? 4 : 1.6;
    return {
      naam,
      ingang: true,
      buiten: plek === boerderij, // geen deur, je blijft op het erf
      plek,
      x: plek.x - d * a,
      y: -plek.z + d * b,
      k: (-Math.atan2(-a, -b) * 180) / Math.PI,
    };
  });
}
