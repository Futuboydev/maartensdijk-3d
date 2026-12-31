// De rijen om je kleren, haar en huid te kiezen: in het menu wat van jou is, en in een winkel wat ze daar verkopen. Weet niets van
// de wereld; meldt alleen wat je kiest.
import { KEUS, prijs, waar } from './garderobe.js';
import { bijTaal, t } from './taal.js';

const RIJEN = [
  ['model', 'Kleding'],
  ['jas', 'Kleur'],
  ['broek', 'Broek'],
  ['kapsel', 'Kapsel'],
  ['haar', 'Haarkleur'],
  ['huid', 'Huid'],
  ['bril', 'Bril'],
  ['rug', 'Tas'],
  ['schoen', 'Schoenen'],
];
/** lineaire kleur naar wat een scherm toont, iets lichter zodat donkere tinten te onderscheiden zijn */
const css = (k) => `rgb(${k.map((v) => Math.round(255 * Math.min(1, v * 1.5) ** (1 / 2.2))).join()})`;

/**
 * vak = waar de rijen in komen, G = de garderobe, nu = wat er gekozen is, op(uiterlijk) na elke keuze. winkel = 'kapper' of
 * 'kleding': dan staat er alles wat ze daar hebben, met de prijs; anders alleen wat je al hebt
 */
export function kleedrijen(vak, G, nu, op, winkel) {
  vak.replaceChildren();
  for (const [soort, naam] of RIJEN) {
    // in de winkel alleen rijen waar iets van te koop is, met erbij wat je daarvan al hebt
    if (winkel && !KEUS[soort].some((_, i) => prijs(soort, i) && waar(soort, i) === winkel)) continue;
    const lijst = KEUS[soort]
      .map((wat, i) => [wat, i])
      .filter(([, i]) => G.heeft(soort, i) || (winkel && waar(soort, i) === winkel));
    if (lijst.length < 2) continue;
    const rij = document.createElement('div'),
      kop = document.createElement('b'),
      keuzes = document.createElement('div');
    rij.setAttribute('role', 'radiogroup');
    rij.setAttribute('aria-label', (kop.textContent = t(naam)));
    rij.append(kop, keuzes);
    for (const [wat, i] of lijst) {
      const label = document.createElement('label'),
        knop = document.createElement('input'),
        beeld = document.createElement('span'),
        kost = winkel && !G.heeft(soort, i) ? prijs(soort, i) : 0;
      Object.assign(knop, {
        type: 'radio',
        name: (winkel ? 'pas_' : 'ik_') + soort,
        value: i,
        checked: nu[soort] === i,
      });
      knop.onchange = () => op((nu = { ...nu, [soort]: i }));
      if (typeof wat === 'string') beeld.textContent = t(wat);
      else {
        beeld.className = 'staal';
        beeld.style.background = css(wat);
        knop.setAttribute('aria-label', `${t(naam)} ${i + 1}` + (kost ? ` €${kost}` : ''));
      }
      label.append(knop, beeld);
      if (kost) label.append(Object.assign(document.createElement('small'), { textContent: '€' + kost }));
      keuzes.append(label);
    }
    vak.append(rij);
  }
}

/** het vak Jezelf in het menu; geeft een functie die het bijwerkt als je iets gekocht hebt */
export function kleedscherm(vak, G, op) {
  const rijen = document.createElement('div'),
    tip = document.createElement('p');
  vak.append(rijen, tip);
  const ververs = () => {
    kleedrijen(rijen, G, G.aan, op);
    tip.textContent = t(
      'Meer kleren koop je bij de kledingwinkel, een ander kapsel bij de kapper. Ze staan op de kaart.',
    );
    tip.hidden = G.PR.sandbox;
  };
  bijTaal(ververs);
  return ververs;
}
