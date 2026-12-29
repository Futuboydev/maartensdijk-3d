// Knoppen en tekst in het dorpsmenu en op het speelbord.
import { t } from './taal.js';
export const zoek = (s) => document.querySelector(s);
export function tekst(ouder, soort, naam, stijl) {
  const k = document.createElement(soort);
  if (stijl) k.className = stijl;
  if (naam != null) k.textContent = naam;
  ouder.append(k);
  return k;
}
export function knop(ouder, naam, doe, info) {
  const k = tekst(ouder, 'button', null, 'keus');
  tekst(k, 'b', naam);
  if (info) tekst(k, 'small', info);
  k.onclick = doe;
  return k;
}
export class Dorpsvenster {
  constructor(open) {
    this.open = open;
    const d = (this.d = tekst(document.body, 'dialog', null, 'dorpsvenster')),
      kop = tekst(d, 'header');
    this.titel = tekst(kop, 'h2');
    const dicht = tekst(kop, 'button', '×', 'dicht');
    dicht.onclick = () => d.close();
    this.inhoud = tekst(d, 'div', null, 'inhoud');
  }
  toon(naam) {
    this.titel.textContent = naam;
    this.d.setAttribute('aria-label', naam);
    this.d.querySelector('.dicht').setAttribute('aria-label', t('Sluiten'));
    this.inhoud.replaceChildren();
    if (!this.d.open) {
      this.open(this.d);
      this.d.scrollTop = 0;
    }
    return this.inhoud;
  }
}
