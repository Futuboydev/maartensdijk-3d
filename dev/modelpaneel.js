import { modelgegevens } from './modelgegevens.js';

const getal = new Intl.NumberFormat('nl-NL');

// Werk alleen de tabel bij als de samenstelling verandert, niet bij iedere draai van een wiel.
export function modelpaneel(vak) {
  let voertuig,
    vorige = '',
    laatst = -Infinity;
  const totaal = vak.querySelector('#modeltotaal'),
    tabel = vak.querySelector('tbody');
  function ververs(nu) {
    if (!voertuig || nu - laatst < 250) return;
    laatst = nu;
    const gegevens = modelgegevens(voertuig);
    if (!gegevens) {
      vak.hidden = true;
      return;
    }
    vak.hidden = false;
    const sleutel = JSON.stringify(gegevens);
    if (sleutel === vorige) return;
    vorige = sleutel;
    totaal.textContent = getal.format(gegevens.driehoeken) + ' driehoeken';
    tabel.replaceChildren(
      ...gegevens.regels.map(({ naam, aantal, driehoeken }) => {
        const rij = document.createElement('tr');
        for (const inhoud of [naam, getal.format(aantal), getal.format(driehoeken)]) {
          const cel = document.createElement('td');
          cel.textContent = inhoud;
          rij.append(cel);
        }
        return rij;
      }),
    );
  }
  return {
    toon(v) {
      voertuig = v;
      vorige = '';
      laatst = -Infinity;
      vak.hidden = true;
      totaal.textContent = '';
      tabel.replaceChildren();
      ververs(performance.now());
    },
    ververs,
  };
}
