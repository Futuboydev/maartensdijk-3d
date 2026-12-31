// Betaalde rondvluchten: de velden waar je landt, de tochten met wat de gids vertelt, en wat het oplevert. Alleen rekenwerk en tekst.
// Elk verhaal is een openbaar feit met een bron; over bewoners staat er niets in. Het spel staat in rondklus.js.
import { HALTES } from './rondleiding.js';

const RM = 'https://monumentenregister.cultureelerfgoed.nl/monumenten/';
/** open weiland waar een helikopter past: x en z van het midden */
export const VELDEN = {
  noord: { naam: 'het weiland aan de noordkant', x: -636, z: -220 },
  oost: { naam: 'het weiland bij de Bantamlaan', x: 500, z: 60 },
  west: { naam: 'het weiland bij de Tolakkerweg', x: -1278, z: -330 },
};
/** een plek uit de rondleiding, met zijn verhaal en bron */
const uit = (naam, op = {}) => {
  const { lucht, tekst, bron } = HALTES.find((h) => h.naam === naam);
  return { naam, x: lucht[0], z: -lucht[1], hoog: 30, tekst, bron, ...op };
};
/** hoog = zo hoog hangt de ring boven de grond */
export const TOCHTEN = [
  {
    naam: 'Boven het dorp',
    veld: 'noord',
    haltes: [
      uit('De Dorpskerk', { hoog: 46 }),
      uit('De Vierstee'),
      uit('De Sint-Maartenskerk'),
      uit('Het Maertensplein'),
    ],
  },
  {
    naam: 'Langs de landgoederen',
    veld: 'oost',
    haltes: [
      {
        naam: 'Rustenhoven',
        x: 730,
        z: -193,
        hoog: 34,
        tekst:
          'Dit landhuis is uit 1731. In de twintigste eeuw is het aan de achterkant een stuk groter gemaakt, in oude stijl. Het koetshuis is ook uit die tijd.',
        bron: [
          ['Rijksmonumentenregister', RM + '26492'],
          ['Monumenten in Nederland', 'https://www.dbnl.org/tekst/sten009monu01_01/sten009monu01_01_0054.php'],
        ],
      },
      {
        naam: 'Eyckenstein',
        x: 906,
        z: -202,
        hoog: 38,
        tekst:
          'Het witte landhuis kreeg zijn vorm in het begin van de negentiende eeuw. Het voorbeeld waren villa’s in Italië. Vanuit de lucht zie je goed hoe het park eromheen is aangelegd.',
        bron: [['Rijksmonumentenregister', RM + '510509']],
      },
      uit('Een dijk door het veen'),
      uit('Boerderijen aan de weg'),
    ],
  },
  {
    naam: 'Molens en een fort',
    veld: 'west',
    haltes: [
      {
        naam: 'Molen De Kraai',
        x: -4109.7,
        z: 1165.5,
        hoog: 44,
        tekst:
          'Deze korenmolen in Westbroek is gebouwd in 1880. Hij is achtkantig en heeft een stelling: een rand rondom waar de molenaar op loopt.',
        bron: [['Rijksmonumentenregister', RM + '26516']],
      },
      {
        naam: 'Fort Ruigenhoek',
        x: -3846,
        z: 3318.7,
        hoog: 34,
        tekst:
          'Dit fort is gebouwd in 1869 en 1870. Het hoort bij de Nieuwe Hollandse Waterlinie en moest de vijand tegenhouden op de Ruigenhoeksedijk. Nu zorgt Staatsbosbeheer ervoor.',
        bron: [['Wikipedia', 'https://nl.wikipedia.org/wiki/Fort_Ruigenhoek']],
      },
      {
        naam: 'Molen Geesina',
        x: -3010.2,
        z: 3505.6,
        hoog: 40,
        tekst:
          'Deze korenmolen in Groenekan heette vroeger De Groene Kan. In 1941 kreeg hij de naam van de vrouw van de molenaar: Geesina.',
        bron: [
          ['Nederlandse Molendatabase', 'https://www.molendatabase.nl/nederland/molen.php?tenbruggencatenummer=01148'],
        ],
      },
    ],
  },
];
export const BIJ = 8, // meter van het midden van het veld: hier moet hij staan
  DICHTBIJ = 130, // zo dichtbij een plek begint het verhaal
  LAAG = 170; // hoger dan dit zien je passagiers te weinig

const VAST = 40,
  KM = 12,
  FOOI = 0.5;

/** van het veld langs alle plekken en weer terug, als [x, z]; over = welke plekken je nog moet */
export function lijn({ veld, haltes }, over = haltes, vanaf = VELDEN[veld]) {
  const v = VELDEN[veld];
  return [[vanaf.x, vanaf.z], ...over.map((h) => [h.x, h.z]), [v.x, v.z]];
}
export const lengte = (P) => P.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
/** wat een tocht oplevert, met rustig van 0 tot 1: { rit, fooi } in hele euro's */
export function loon(tocht, rustig) {
  const rit = Math.round((VAST + (lengte(lijn(tocht)) / 1000) * KM) / 5) * 5;
  return { rit, fooi: Math.round(rit * FOOI * Math.max(0, Math.min(1, rustig))) };
}
/** zo lang duurt een verhaal, in seconden, als niemand het voorleest */
export const duur = (tekst) => Math.max(8, tekst.length / 15);

/** hoe rustig je vliegt, van 0 tot 1: ver kantelen, snel zakken en stoten kosten punten */
export class Rustig {
  constructor() {
    this.punten = 1;
  }
  af(n) {
    this.punten = Math.max(0, this.punten - n);
  }
  /** hoek = hoe ver hij kantelt in radialen, zak = hoe hard hij zakt in m/s */
  tik(dt, hoek, zak) {
    if (!(dt > 0)) return;
    if (hoek > 0.5) this.af(0.03 * dt * (1 + (hoek - 0.5) * 6));
    if (zak > 9) this.af(0.05 * dt);
  }
  /** k = hoe hard de klap was, van 0 tot 1 */
  klap(k) {
    this.af(0.08 + 0.3 * Math.min(1, k));
  }
  get sterren() {
    return 1 + Math.round(this.punten * 4);
  }
}
