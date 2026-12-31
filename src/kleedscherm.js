// Het vak Jezelf in het menu: kies je kleren, haar en huid. Weet niets van de wereld; meldt alleen wat je kiest.
import { KEUS } from './jezelf.js';
import { bijTaal, t } from './taal.js';

const RIJEN = [
  ['model', 'Kleding'],
  ['jas', 'Kleur'],
  ['broek', 'Broek'],
  ['kapsel', 'Kapsel'],
  ['haar', 'Haarkleur'],
  ['huid', 'Huid'],
];
/** lineaire kleur naar wat een scherm toont, iets lichter zodat donkere tinten te onderscheiden zijn */
const css = (k) => `rgb(${k.map((v) => Math.round(255 * Math.min(1, v * 1.5) ** (1 / 2.2))).join()})`;

/** vak = het fieldset; keuze = het uiterlijk nu; op(uiterlijk) na elke keuze */
export function kleedscherm(vak, keuze, op) {
  const teksten = [];
  for (const [soort, naam] of RIJEN) {
    const rij = document.createElement('div'),
      kop = document.createElement('b'),
      keuzes = document.createElement('div');
    rij.setAttribute('role', 'radiogroup');
    teksten.push(() => {
      kop.textContent = t(naam);
      rij.setAttribute('aria-label', t(naam));
    });
    rij.append(kop, keuzes);
    KEUS[soort].forEach((wat, i) => {
      const label = document.createElement('label'),
        knop = document.createElement('input'),
        beeld = document.createElement('span');
      Object.assign(knop, { type: 'radio', name: 'ik_' + soort, value: i, checked: keuze[soort] === i });
      knop.onchange = () => op((keuze = { ...keuze, [soort]: i }));
      if (typeof wat === 'string') teksten.push(() => (beeld.textContent = t(wat)));
      else {
        beeld.className = 'staal';
        beeld.style.background = css(wat);
        teksten.push(() => knop.setAttribute('aria-label', `${t(naam)} ${i + 1}`));
      }
      label.append(knop, beeld);
      keuzes.append(label);
    });
    vak.append(rij);
  }
  const schrijf = () => teksten.forEach((f) => f());
  bijTaal(schrijf);
}
