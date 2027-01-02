// Missies: alles waar je geld mee verdient, op een rij. Je kiest er een, en dan zegt een kaartje in beeld wat je nu moet doen,
// welke kant op en hoe ver. Het geld zelf telt progressie.js.
import { TREKKERNAMEN, trekkerVrij } from './trekkerkeuze.js';
import { loon as vluchtloon, TOCHTEN } from './rondvlucht.js';
import { KRANTLOON, wijk } from './vierklank.js';
import { KORT, loon } from './taxi.js';
import {
  BAAL,
  BAKKER,
  BOEKET,
  BOSBRAND,
  BRAND,
  DRONES,
  BOODSCHAP,
  SNACK,
  KNIP,
  BOEK,
  SLAGER,
  EET,
  KLEREN,
  DROGIST,
  PANNENKOEK,
  BIBLIOTHEEK,
  TANKSTATION,
  FIETSENMAKER,
  DIERENARTS,
  IJSSALON,
  EERSTE,
  MISSIES,
  PAKJE,
  RACE,
  STER,
  VEE,
  VOERTUIGEN,
  WAGEN,
} from './progressie.js';
import { bedrag } from './saldobalk.js';
import { LOON } from './slagerij.js';
import { Dorpsvenster, tekst, zoek } from './dorpsvenster.js';
import { t, bijTaal } from './taal.js';

const teken = {
  rondvlucht:
    '<path d="M4 4h16M12 4v4M6 13a6 5 0 0 1 12 0v2a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3zM12 8v5h6M7 21h10M9 18v3M15 18v3"/>',
  taxi: '<path d="M4 17v-4l2-5h12l2 5v4zM4 13h16M9 8V5h6v3"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/>',
  vierklank: '<path d="M5 18V4h16v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9h2M8 8h10M8 12h4v4H8zM15 12h3m-3 4h3"/>',
  bezorger: '<path d="M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9M8 6l8 4"/>',
  lopen: '<circle cx="13" cy="4" r="2"/><path d="M8 21l3-7-1-5 4 1 3 3M10 9l-3 3M11 14l4 3v4"/>',
  balen: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.500"/><path d="M12 12h.01"/>',
  kipper: '<path d="M4 16L17 4l3 3.500-9 9zM3 20h18"/><circle cx="8" cy="19" r="2"/><circle cx="16" cy="19" r="2"/>',
  giertank:
    '<circle cx="7" cy="17" r="3"/><path d="M4 13V9a4 4 0 0 1 4-4h7a4 4 0 0 1 4 4v5H9M19 11h3M15 14v4m-3 0h6m-6 0v3m6-3v3"/>',
  opraapwagen:
    '<path d="M3 5v9h13V5M3 9h13M16 14l5-1M19.500 11V4M17 6.500 19.500 4 22 6.500"/><circle cx="7" cy="17.500" r="2.200"/><circle cx="12.500" cy="17.500" r="2.200"/>',
  gelekipper:
    '<path d="M12 21V8M12 8c0-3 1-5 3-6 1 3 0 5-3 6zM12 13c-3 0-5-1-6-4 3 0 5 1 6 4zM12 17c3 0 5-1 6-4-3 0-5 1-6 4z"/>',
  maaier: '<path d="M3 20h18M5 20c0-5 0-8-2-11M9 20c0-6 1-10 0-14M14 20c0-6-1-9 1-13M19 20c0-4 0-7 2-10"/>',
  hark: '<path d="M12 21V8M5 8h14M5 8V4M8.500 8V4M12 8V4M15.500 8V4M19 8V4"/>',
  pers: '<rect x="3" y="7" width="12" height="9" rx="1.500"/><circle cx="19" cy="17" r="3"/><circle cx="7" cy="18.500" r="2"/>',
  loonwerk: '<path d="M4 4h16v13H4zM4 21v-4M20 21v-4M7.500 8h4v5h-4zM14 8h3M14 10.500h3M14 13h3"/>',
  voeren:
    '<path d="M7 8c-2 0-4-1-4-3 2 0 3 .5 4 1.500M17 8c2 0 4-1 4-3-2 0-3 .5-4 1.500M7 7h10l-1 7c0 3-1 6-4 6s-4-3-4-6zM10 11h.01M14 11h.01M10.500 17h.01M13.500 17h.01"/>',
  melken:
    '<path d="M6 9h12l-1.500 12h-9zM5 6.500h14V9H5zM8 6.500a4 4 0 0 1 8 0M12 12.500c1.500 2 2 2.700 2 3.700a2 2 0 0 1-4 0c0-1 .5-1.700 2-3.700z"/>',
  uitmesten: '<path d="M12 21v-9M7 3v6a3 3 0 0 0 3 3h4a3 3 0 0 0 3-3V3M10.300 3v9M13.700 3v9M4 21h16"/>',
  ophalen:
    '<path d="M3 20h18M4 20v-6M9.500 20v-6M15 20v-6M20 20v-6M3 16h18M6 5h7a2 2 0 0 1 2 2v3H6zM15 7h3M7.500 10v2M13 10v2M4 5l2 2"/>',
  kalfjes:
    '<path d="M9 9h6v11a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1zM8.500 9h7V6.500h-7zM10.500 6.500C10.500 5 11 4.500 11 3h2c0 1.500.5 2 .5 3.500M9 13h3M9 16.500h3"/>',
  koeien:
    '<path d="M3 7h13a2 2 0 0 1 2 2v3H3zM18 9.500h3M5 12v4M7.500 12v4M10 12v4M12.500 12v4M15 12v4M5 21c2-1.500 4 1.500 6 0s4 1.500 6 0"/>',
  hakselaar:
    '<path d="M3 20h18M9 17V9h7v8M9 12H4v5M16 10l3-6h3"/><circle cx="11" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  akker: '<path d="M3 6l15 3M7 7c0 5-1 8-4 10M12 8c0 5-1 8-4 10M17 9c0 5-1 8-4 10M2 21h20"/>',
  brand:
    '<path d="M12 2.500c.6 3.600 5.500 6 5.500 11.500a5.500 5.500 0 0 1-11 0c0-2.300 1-3.700 2.300-5 .2 1.700 1 2.500 1.900 2.700C10 8.500 10.500 5 12 2.500zM12 19.500a2.300 2.300 0 0 0 2.300-2.300c0-1.500-1.300-2.200-2.300-3.700-1 1.500-2.300 2.200-2.300 3.700a2.300 2.300 0 0 0 2.300 2.300z"/>',
  bosbrand:
    '<path d="M2 4.500h20M12 4.500v3M7 7.500h10l1.500 3H5.500zM12 10.500v3M8.500 13.500h7l-1 4h-5zM10 20v1.500M14 20v1.500M12 19.500v2.500"/>',
  drones:
    '<path d="M12 8l9 6-9-2-9 2zM12 8v4M3 4.500V2.500h2M19 2.500h2v2M21 19.500v2h-2M5 21.500H3v-2"/><circle cx="12" cy="17.500" r="1.500"/>',
  boodschappen:
    '<path d="M2 4h3l2.500 11h10.500L20.500 7H6M8 11h11.500"/><circle cx="9" cy="19" r="1.700"/><circle cx="17" cy="19" r="1.700"/>',
  bakker: '<path d="M4 11c-2-1-2-5 2-5h12c4 0 4 4 2 5v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM9 6l2 4M13 6l2 4"/>',
  wagen:
    '<path d="M14.500 6.500a4 4 0 0 1 5-5L17 4l.5 2.500L20 7l2.500-2.500a4 4 0 0 1-5 5L9 18a2.100 2.100 0 0 1-3-3zM2 21h20"/>',
  kerk: '<path d="M12 2v5M10 4h4M8 21V11l4-4 4 4v10M8 14l-5 3v4h18v-4l-5-3M11 21v-4h2v4"/>',
  werk: '<path d="M4 15c3 3 9 3 12-1s4-6 4-9M4 15c-1-1-1-3 1-3 6 0 8-3 9-6 1-2 4-3 6-1"/>',
  vracht:
    '<circle cx="7" cy="18" r="2.200"/><circle cx="17.500" cy="18" r="2.200"/><path d="M4.800 18H2V5h12.500v13H9.200M14.500 9H18l3.500 4v5h-1.800"/>',
  race: '<path d="M5 21V3.500M5 4.500h14v9H5M9.700 4.500v9M14.300 4.500v9M5 9h14"/>',
  ringen: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.500"/>',
  trein:
    '<path d="M7 3h10a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM5 11h14M12 3v8M9 18l-2.500 3.500M15 18l2.500 3.500"/>',
  huur: '<path d="M3 11.500L12 4l9 7.500M5.500 9.500V20h13V9.500"/>',
  bloemist: '<circle cx="12" cy="8" r="3"/><path d="M12 11v10M12 17l-5-4M12 17l5-4M9 5l-3-2M15 5l3-2"/>',
  bibliotheek: '<path d="M3 5h5v15H3zM10 5h5v15h-5zM17 5l4 14-4 1-3-14"/>',
  tankstation: '<path d="M4 21V3h10v18M4 11h10M2 21h14M14 13h3v5a2 2 0 0 0 4 0V8l-3-3"/>',
  fietsenmaker:
    '<circle cx="5" cy="17" r="4"/><circle cx="19" cy="17" r="4"/><path d="M5 17l5-9 5 9H5M15 17l4-9h-3M8 8h4"/>',
  dierenarts: '<path d="M8 3h8v5h5v8h-5v5H8v-5H3V8h5z"/>',
  ijssalon: '<path d="M7 11l5 11 5-11zM7 11a5 5 0 1 1 10 0"/>',
  pannenkoek: '<ellipse cx="9" cy="12" rx="7" ry="5"/><path d="M16 12h6M5 12h8M7 9h4"/>',
  drogist: '<rect x="7" y="8" width="10" height="13" rx="2"/><path d="M10 8V3h7M12 12v5M9 14.5h6"/>',
  kledingwinkel: '<path d="M8 4l4 3 4-3 6 5-4 5-2-2v9H8v-9l-2 2-4-5z"/>',
  eethuis: '<path d="M12 3L3 20h18zM6 15h12"/><circle cx="12" cy="10" r="1"/><circle cx="9" cy="16" r="1"/>',
  slagerswinkel: '<path d="M4 4h13v9H4zM17 9h4v3h-4M7 13v7"/>',
  boekwinkel: '<path d="M12 6C8 3 4 4 2 5v15c4-2 7-1 10 1 3-2 6-3 10-1V5c-2-1-6-2-10 1zM12 6v15"/>',
  kapper: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M8 15L19 3M16 15L5 3"/>',
  snackbar: '<path d="M5 10h14l-2 11H7zM7 10L6 3M11 10V2M15 10l2-7"/>',
};
// werk voor een andere boer heeft hetzelfde teken als dat werk op je eigen land
Object.assign(teken, { buurmais: teken.hakselaar, buurgras: teken.maaier, buurakker: teken.akker });
export const svg = (naam) => `<svg viewBox="0 0 24 24" aria-hidden="true">${teken[naam] ?? teken.werk}</svg>`;

/** groep, naam, wat het oplevert en in een zin wat je doet; de volgorde is die van makkelijk naar moeilijk */
const LIJST = [
  {
    id: 'lopen',
    groep: 0,
    naam: () => t('Loop 100 meter'),
    uitleg: () => t('Een wandeling door het dorp. Goed om mee te beginnen.'),
  },
  {
    id: 'werk',
    groep: 5,
    naam: () => t('Worst maken bij 1906'),
    loon: () => LOON.map(bedrag).join(' – '),
    uitleg: () =>
      t(
        'Maak op de Industrieweg 40 zelf ossenworst of paté, van koelcel tot pallet. Elke drie dozen geven €300 extra.',
      ),
  },
  {
    id: 'bezorger',
    groep: 4,
    naam: () => t('Pakjes bezorgen in het dorp'),
    loon: () => t('{0} per pakje', bedrag(PAKJE)),
    uitleg: () =>
      t('Haal pakjes op bij een winkel en breng ze te voet rond. Drie rondes leveren samen een trekker op.'),
  },
  {
    id: 'vierklank',
    groep: 4,
    nodig: 'fiets',
    naam: () => t('De Vierklank bezorgen'),
    loon: () => t('{0} per krantenronde', bedrag(KRANTLOON)),
    uitleg: () => t('Vul je fietstassen en stop bij drie brievenbussen. Gebruik de fiets en volg de groene ringen.'),
  },
  {
    id: 'taxi',
    groep: 4,
    nodig: 'auto',
    naam: () => t('Taxiritten'),
    loon: () => t('{0} – {1} per rit', bedrag(loon(KORT, 0).rit), bedrag(50)),
    uitleg: () =>
      t(
        'Haal iemand op van de stoep en breng diegene met je eigen auto naar de overkant van het dorp. Netjes rijden geeft fooi.',
      ),
  },
  {
    id: 'vracht',
    groep: 4,
    wagen: true, // eerst zelf bouwen, zie dorp.js
    naam: () => t('Een vracht bezorgen'),
    loon: () => '€55 – €200',
    uitleg: () => t('Rijd met de vrachtwagen die je zelf bouwde van 1906 naar het dorp en los de lading.'),
  },
  {
    id: 'wagen',
    groep: 5,
    naam: () => t('Bouw een vrachtwagen'),
    loon: () => `${bedrag(WAGEN.wassen)} – ${bedrag(WAGEN.ombouw * 3)}`,
    uitleg: () =>
      t(
        'Was in de wagenbouw in Groenekan een wagen, zet er met de kraan een andere bak op en spuit hem in de goede kleur.',
      ),
  },
  {
    id: 'boodschappen',
    groep: 0,
    naam: () => t('Doe boodschappen'),
    loon: () => t('{0} per keer', bedrag(6 * BOODSCHAP.stuk)),
    uitleg: () =>
      t(
        'Zoek met een wagentje zes dingen van je lijstje in de supermarkt aan het Maertensplein, en betaal bij de kassa.',
      ),
  },
  {
    id: 'bakker',
    groep: 5,
    naam: () => t('Bak brood in de bakkerij'),
    loon: () => t('{0} per brood', bedrag(BAKKER.stuk)),
    uitleg: () => t('Maak deeg, bak het goudbruin en verkoop het in de winkel aan de Dorpsweg.'),
  },
  {
    id: 'bloemist',
    groep: 5,
    naam: () => t('Bind een boeket in de bloemenwinkel'),
    loon: () => t('{0} per bloem', bedrag(BOEKET.stuk)),
    uitleg: () => t('Zoek de bloemen die de klant vraagt, snijd ze af, bind ze en pak ze in.'),
  },
  {
    id: 'bibliotheek',
    groep: 0,
    naam: () => t('Help lezers in de bibliotheek'),
    loon: () => t('{0} per boek', bedrag(BIBLIOTHEEK.boek)),
    uitleg: () =>
      t(
        'Zoek het goede boek op onderwerp en letter, scan het en zet teruggebrachte boeken op hun plek. De bibliotheek zit in De Vierstee.',
      ),
  },
  {
    id: 'tankstation',
    groep: 0,
    naam: () => t('Help klanten in het tankstation'),
    loon: () => t('{0} per klant', bedrag(TANKSTATION.klant)),
    uitleg: () =>
      t(
        'Pak wat de klant wil, kies op de kassa de goede pomp en reken af. Het tankstation staat aan de Koningin Wilhelminaweg.',
      ),
  },
  {
    id: 'fietsenmaker',
    groep: 0,
    naam: () => t('Maak fietsen bij de fietsenmaker'),
    loon: () => t('{0} per fiets', bedrag(FIETSENMAKER.fiets)),
    uitleg: () =>
      t('Plak een lekke band, maak de ketting of het licht en pomp de banden op. De winkel zit aan het Maertensplein.'),
  },
  {
    id: 'dierenarts',
    groep: 0,
    naam: () => t('Maak dieren beter bij de dierenarts'),
    loon: () => t('{0} per dier', bedrag(DIERENARTS.dier)),
    uitleg: () => t('Luister naar het hart, help het dier en geef iets lekkers. De dierenarts zit aan de Dorpsweg.'),
  },
  {
    id: 'ijssalon',
    groep: 5,
    naam: () => t('Schep ijs in de ijssalon'),
    loon: () => t('{0} per klant', bedrag(IJSSALON.klant)),
    uitleg: () => t('Schep bolletjes of draai softijs, en geef het voor het smelt. De ijssalon zit aan de Dorpsweg.'),
  },
  {
    id: 'pannenkoek',
    groep: 5,
    naam: () => t('Bak pannenkoeken'),
    loon: () => t('{0} per gast', bedrag(PANNENKOEK.gast)),
    uitleg: () => t('Bak een pannenkoek, gooi hem om en vang hem weer. Het pannenkoekenhuis zit bij de Dorpsweg.'),
  },
  {
    id: 'drogist',
    groep: 5,
    naam: () => t('Maak zeep bij de drogist'),
    loon: () => t('{0} per klant', bedrag(DROGIST.klant)),
    uitleg: () => t('Meng zeep, badzout en shampoo met een lekkere geur. De drogist zit aan het Maertensplein.'),
  },
  {
    id: 'kledingwinkel',
    groep: 0,
    naam: () => t('Help klanten in de kledingwinkel'),
    loon: () => t('{0} per klant', bedrag(KLEREN.klant)),
    uitleg: () => t('Zoek kleren uit, laat ze passen en naai een te lange zoom. De winkel zit aan het Maertensplein.'),
  },
  {
    id: 'eethuis',
    groep: 5,
    naam: () => t('Bak pizza in het eethuis'),
    loon: () => t('{0} per gast', bedrag(EET.gast)),
    uitleg: () => t('Rol deeg uit, beleg de pizza en bak hem in de steenoven. Het eethuis zit aan het Maertensplein.'),
  },
  {
    id: 'slagerswinkel',
    groep: 5,
    naam: () => t('Werk bij de slager'),
    loon: () => t('{0} per klant', bedrag(SLAGER.klant + SLAGER.stuk)),
    uitleg: () => t('Snijd ham en biefstuk, draai gehakt en weeg het af. De slager zit aan het Maertensplein.'),
  },
  {
    id: 'boekwinkel',
    groep: 0,
    naam: () => t('Help in de boekwinkel'),
    loon: () => t('{0} per klant', bedrag(BOEK.klant)),
    uitleg: () => t('Zoek het goede boek voor elke klant, en pak cadeaus mooi in. De winkel zit aan de Dorpsweg.'),
  },
  {
    id: 'kapper',
    groep: 0,
    naam: () => t('Knip haar bij de kapper'),
    loon: () => t('{0} per klant', bedrag(KNIP.klant)),
    uitleg: () => t('Was, verf, knip en föhn het haar van de klanten bij de kapper aan de Dorpsweg.'),
  },
  {
    id: 'snackbar',
    groep: 5,
    naam: () => t('Bak friet in de snackbar'),
    loon: () => t('{0} per friet of snack', bedrag(SNACK.stuk)),
    uitleg: () => t('Bak friet en snacks goudbruin en help de klanten in de snackbar aan de Dorpsweg.'),
  },
  {
    id: 'brand',
    groep: 0,
    naam: () => t('Blus een brand in het dorp'),
    loon: () => t('{0} per ster', bedrag(BRAND)),
    uitleg: () =>
      t('Rijd met sirene en zwaailicht naar de brand en blus hem met de slang. Hoe sneller, hoe meer sterren.'),
  },
  {
    id: 'kerk',
    groep: 0,
    naam: () => t('Zondag naar de kerk'),
    loon: () => t('elke zondag'),
    uitleg: () => t('Elke zevende dag is er een dienst in de Dorpskerk, met een dominee, het orgel en een collecte.'),
  },
  {
    id: 'loonwerk',
    groep: 1,
    nodig: 'trekker',
    naam: () => t('Loonwerk voor andere boeren'),
    loon: () => t('per klus'),
    uitleg: () => t('Kies een klus van een boer in de buurt. Hoe sneller je klaar bent, hoe meer sterren en geld.'),
  },
  {
    id: 'buurmais',
    groep: 1,
    nodig: 'trekker',
    naam: () => t('Haksel de maïs van een andere boer'),
    loon: () => t('per klus'),
    uitleg: () => t('Jij rijdt de hakselaar op een akker in de buurt. Je collega brengt de maïs weg.'),
  },
  {
    id: 'buurgras',
    groep: 1,
    nodig: 'trekker',
    naam: () => t('Werk op het hooiland van een andere boer'),
    loon: () => t('per klus'),
    uitleg: () => t('Maaien, harken of persen: je begint met de goede machine op het land.'),
  },
  {
    id: 'buurakker',
    groep: 1,
    nodig: 'trekker',
    naam: () => t('Bewerk de akker van een andere boer'),
    loon: () => t('per klus'),
    uitleg: () => t('Ploegen, eggen of zaaien op een akker in de buurt van het dorp.'),
  },
  {
    id: 'balen',
    groep: 1,
    nodig: 'trekker',
    naam: () => t('Breng 8 balen naar de schuur'),
    uitleg: () =>
      t('Laad balen in het hooiland en los ze in de groene schuur. Daarna krijg je {0} per baal.', bedrag(BAAL)),
  },
  {
    id: 'maaier',
    groep: 1,
    nodig: 'trekker',
    naam: () => t('Maai 1.000 m² gras'),
    uitleg: () => t('Rijd met de maaier door het hoge gras van het weiland.'),
  },
  {
    id: 'hark',
    groep: 1,
    nodig: 'trekker',
    naam: () => t('Hark 1.000 m² gras'),
    uitleg: () => t('Veeg gemaaid gras op rijen. Eerst maaien dus.'),
  },
  {
    id: 'pers',
    groep: 1,
    nodig: 'trekker',
    naam: () => t('Pers 4 balen'),
    uitleg: () => t('Rijd over de geharkte rijen. De pers rolt er balen van.'),
  },
  {
    id: 'kipper',
    groep: 1,
    nodig: 'trekker',
    naam: () => t('Kiep een vracht gras'),
    uitleg: () => t('Breng een volle kipper naar het weiland en kiep hem leeg.'),
  },
  {
    id: 'opraapwagen',
    groep: 1,
    nodig: 'trekker',
    naam: () => t('Breng een wagen gras naar de kuilplaat'),
    uitleg: () => t('Raap met de opraapwagen de rijen op en los ze bij het erf, tussen de betonnen wanden.'),
  },
  {
    id: 'gelekipper',
    groep: 1,
    nodig: 'trekker',
    naam: () => t('Breng een vracht maïs naar de kuilplaat'),
    uitleg: () => t('Rijd naast de hakselaar tot de bak vol is en los bij het erf.'),
  },
  {
    id: 'giertank',
    groep: 1,
    nodig: 'trekker',
    naam: () => t('Bemest 1.000 m² gras'),
    uitleg: () => t('Vul de tank bij de mestsilo en bemest het bruine perceel in de lente of zomer.'),
  },
  {
    id: 'voeren',
    groep: 1,
    nodig: 'trekker',
    naam: () => t('Voer de koeien'),
    loon: () => t('{0} per ster', bedrag(STER)),
    uitleg: () => t('Snij happen uit de kuil, laat de mengwagen mengen en rijd langs het voerhek.'),
  },
  {
    id: 'melken',
    groep: 1,
    naam: () => t('Melk de koeien'),
    loon: () => t('{0} per ster', bedrag(VEE)),
    uitleg: () => t('Melk in de melkstal zestien koeien: uier schoonmaken, melkstel eraan en op tijd de volgende.'),
  },
  {
    id: 'ophalen',
    groep: 1,
    naam: () => t('Haal de koeien uit de wei'),
    loon: () => t('{0} per ster', bedrag(VEE)),
    uitleg: () => t('Loop om de koeien heen en drijf ze voor je uit naar de melkstal. Blijf rustig.'),
  },
  {
    id: 'kalfjes',
    groep: 1,
    naam: () => t('Geef de kalfjes melk'),
    loon: () => t('{0} per ster', bedrag(VEE)),
    uitleg: () => t('Vul flessen bij de melkkar en hang ze bij de zes kalfjes in hun witte hokken.'),
  },
  {
    id: 'uitmesten',
    groep: 1,
    naam: () => t('Mest de koeienstal uit'),
    loon: () => t('{0} per ster', bedrag(VEE)),
    uitleg: () => t('Schep in de groene schuur de mest weg en strooi vers stro achter de koeien.'),
  },
  {
    id: 'koeien',
    groep: 1,
    naam: () => t('Verzorg de koeien'),
    loon: () => t('{0} per ster', bedrag(VEE)),
    uitleg: () => t('Geef de koeien in de groene schuur hooi en water, en borstel ze schoon.'),
  },
  {
    id: 'akker',
    groep: 1,
    nodig: 'trekker',
    naam: () => t('Ploegen, eggen en maïs zaaien'),
    loon: () => t('{0} per ster', bedrag(STER)),
    uitleg: () => t('Drie werktuigen na elkaar over je eigen akker. Daarna zie je de maïs groeien.'),
  },
  {
    id: 'race',
    groep: 2,
    naam: () => t('Win een race'),
    loon: () => bedrag(RACE.at(-1)) + ' – ' + bedrag(RACE[0]),
    uitleg: () =>
      t('Tegen de robots of de computer. De eerste keer winnen op een parcours geeft {0} extra.', bedrag(EERSTE)),
  },
  {
    id: 'ringen',
    groep: 2,
    nodig: 'f35',
    naam: () => t('Vlieg door de ringen'),
    loon: () => t('{0} per ster', bedrag(STER)),
    uitleg: () => t('Met je eigen F-35. Elk nieuw level geeft {0} extra.', bedrag(EERSTE)),
  },
  {
    id: 'rondvlucht',
    groep: 2,
    nodig: 'heli',
    naam: () => t('Rondvluchten'),
    loon: () => {
      const L = TOCHTEN.map((q) => vluchtloon(q, 0).rit);
      return t('{0} – {1} per vlucht', bedrag(Math.min(...L)), bedrag(Math.max(...L)));
    },
    uitleg: () => t('Laat twee mensen het dorp zien vanuit je eigen helikopter. Rustig vliegen geeft fooi.'),
  },
  {
    id: 'trein',
    groep: 4,
    naam: () => t('Rijd de trein op tijd'),
    loon: () => t('{0} per ster', bedrag(STER)),
    uitleg: () => t('Vertrek op tijd en stop precies bij het bord op het perron.'),
  },
  {
    id: 'bosbrand',
    groep: 2,
    nodig: 'chinook',
    naam: () => t('Blus een bosbrand met de Chinook'),
    loon: () => t('{0} per ster', bedrag(BOSBRAND)),
    uitleg: () => t('Vul de waterzak onder je eigen Chinook in een plas en gooi hem leeg boven het vuur.'),
  },
  {
    id: 'drones',
    groep: 2,
    nodig: 'f35',
    naam: () => t('Onderschep drones met de F-35'),
    loon: () => t('{0} per ster', bedrag(DRONES)),
    uitleg: () => t('Er vliegen onbekende drones zonder piloot rond. Haal ze neer met raketten en het kanon.'),
  },
  {
    id: 'huur',
    groep: 3,
    naam: () => t('Koop een huis op Munda'),
    loon: () => t('elke dag huur'),
    uitleg: () => t('Wat je koopt levert elke dag geld op.'),
  },
];
const GROEP = [
  () => t('Begin hier'),
  () => t('Op de boerderij'),
  () => t('Racen, vliegen en rijden'),
  () => t('Geld laten werken'),
  () => t('Vervoer'),
  () => t('Productie'),
];

export class Missies extends Dorpsvenster {
  /**
   * kas = Progressie, begin(id) = brengt je naar het begin, stap(id) = { zin, naar: { x, z }, klaar } voor wat je nu moet doen,
   * hier() = { x, z, kijk }, bezit(soort) = heb je dat voertuig, anders gaat de shop open
   */
  constructor({ kas, open, begin, stap, hier, bewaar, bezit = () => true }) {
    super(open);
    Object.assign(this, { kas, begin, stap, hier, bewaar, bezit });
    this.d.id = 'missies';
    this.volgt = null;
    const el = (this.el = zoek('#missie'));
    el.innerHTML =
      '<i class="pijl" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2.500l7 17-7-4-7 4z"/></svg></i>' +
      '<div><b></b><span aria-live="polite"></span><i class="ver"></i><u><u></u></u></div>' +
      '<button class="stop"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
    [this.pijl, this.vak] = el.children;
    [this.naam, this.zin, this.ver, this.streep] = this.vak.children;
    el.querySelector('.stop').onclick = () => this.volg(null);
    this.vak.onclick = () => this.menu();
    this.vak.tabIndex = 0;
    this.vak.setAttribute('role', 'button');
    this.vak.onkeydown = (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      e.stopPropagation();
      this.menu();
    };
    bijTaal(() => {
      el.querySelector('.stop').setAttribute('aria-label', t('Missie niet meer volgen'));
      this.vak.setAttribute('aria-label', t('Missies'));
      this.vak.title = t('Missies');
      this.vorig = null;
      this.tik();
    });
    const oud = bewaar.lees('missie', undefined);
    // wie voor het eerst speelt krijgt meteen iets te doen
    this.volg(oud === undefined ? (kas.sandbox || this.klaar('lopen') ? null : 'lopen') : oud, true);
  }
  loon(m) {
    return m.loon ? m.loon() : bedrag(MISSIES[m.id].loon);
  }
  /** hoe ver ben je: [nu, doel], of niets als dat niet te tellen is */
  stand(id) {
    if (id === 'vierklank') {
      const staat = this.kas.staat.vierklank;
      return [staat.af.length, wijk(staat).naar.length];
    }
    const m = MISSIES[id];
    if (!m) return null;
    const n = this.kas.stand[id];
    return id === 'lopen' || id === 'balen' ? [Math.min(n, m.doel), m.doel] : [n % m.doel, m.doel];
  }
  klaar(id) {
    return id === 'lopen' && this.kas.stand.lopen >= MISSIES.lopen.doel;
  }
  menu() {
    const d = this.toon(t('Missies'));
    tekst(d, 'p', t('Kies een missie. Je begint meteen op de goede plek, en in beeld staat wat je moet doen.'));
    const zoekveld = tekst(d, 'input');
    zoekveld.type = 'search';
    zoekveld.placeholder = t('Zoek een missie');
    zoekveld.setAttribute('aria-label', t('Zoek een missie'));
    zoekveld.className = 'missiezoek';
    const wissen = tekst(d, 'button', t('Wissen'));
    wissen.type = 'button';
    wissen.disabled = true;
    wissen.onclick = () => {
      zoekveld.value = '';
      zoekveld.oninput();
      zoekveld.focus();
    };
    const actief = LIJST.find((m) => m.id === this.volgt)?.groep ?? 0;
    const groepen = [actief, ...GROEP.map((_, g) => g).filter((g) => g !== actief)];
    groepen.forEach((g) => {
      const L = LIJST.filter((m) => m.groep === g).sort(
        (a, b) => Number(b.id === this.volgt) - Number(a.id === this.volgt),
      );
      const vak = tekst(d, 'details');
      vak.open = g === actief;
      tekst(vak, 'summary', GROEP[g]() + ' (' + L.length + ')');
      const ul = tekst(vak, 'ul', null, 'missielijst');
      for (const m of L) {
        const li = tekst(ul, 'li'),
          stand = this.stand(m.id),
          klaar = this.klaar(m.id),
          vaker = !klaar && !!MISSIES[m.id] && this.gedaan(m.id);
        li.dataset.missie = m.id;
        li.classList.toggle('klaar', klaar);
        li.classList.toggle('volgt', this.volgt === m.id);
        li.insertAdjacentHTML('beforeend', '<i class="beeld">' + svg(m.id) + '</i>');
        const v = tekst(li, 'div');
        tekst(v, 'b', m.naam());
        tekst(v, 'small', m.uitleg());
        if (stand && !klaar && stand[1] > 0) {
          const b = tekst(v, 'u');
          tekst(b, 'u').style.width = (stand[0] / stand[1]) * 100 + '%';
          tekst(
            v,
            'small',
            Math.floor(stand[0]) +
              ' / ' +
              stand[1] +
              ' · ' +
              Math.floor(Math.max(0, Math.min(100, (stand[0] / stand[1]) * 100))) +
              '%',
            'stand',
          );
        }
        const mist = m.nodig && !this.kas.mag(m.nodig) && VOERTUIGEN[m.nodig];
        if (mist) tekst(v, 'small', t('Eerst nodig: {0}, {1}', t(mist.naam), bedrag(mist.prijs)), 'nodig');
        const prijs = { balen: 'akkerpro', gelekipper: 'ultra' }[m.id];
        if (prijs && !trekkerVrij(prijs, this.kas))
          tekst(
            v,
            'small',
            t('Beloning: {0}', t(TREKKERNAMEN[prijs])) +
              (prijs === 'ultra' && !trekkerVrij('akkerpro', this.kas) ? ' · ' + t('Voltooi ook de balenmissie') : ''),
            'nodig',
          );
        const bouw = m.wagen && !this.kas.vracht;
        if (bouw) tekst(v, 'small', t('Eerst nodig: een zelfgebouwde vrachtwagen met een dichte bak'), 'nodig');
        const r = tekst(li, 'div', null, 'rechts');
        if (!this.kas.sandbox) tekst(r, 'strong', this.loon(m));
        const k = tekst(
          r,
          'button',
          klaar ? t('Gedaan') : t(bouw ? 'Bouwen' : mist ? 'Shop' : vaker ? 'Nog een keer' : 'Begin'),
        );
        k.disabled = klaar;
        k.onclick = () => {
          this.d.close();
          if (mist && !this.bezit(m.nodig)) return;
          const id = bouw ? 'wagen' : m.id;
          this.volg(id);
          this.begin(id);
        };
      }
    });
    zoekveld.oninput = () => {
      wissen.disabled = !zoekveld.value;
      const term = zoekveld.value.trim().toLocaleLowerCase();
      for (const vak of d.querySelectorAll('details')) {
        let aantal = 0;
        for (const kaart of vak.querySelectorAll('li[data-missie]')) {
          kaart.hidden = !`${kaart.textContent} ${vak.querySelector('summary').textContent}`
            .toLocaleLowerCase()
            .includes(term);
          if (!kaart.hidden) aantal++;
        }
        vak.hidden = !aantal;
        vak.open = term ? aantal > 0 : vak === d.querySelector('details');
      }
    };
  }
  gedaan(id) {
    return id === 'balen' ? this.kas.voltooid('balen') : this.kas.stand[id] >= MISSIES[id].doel;
  }
  /** deze missie in beeld houden, of geen */
  volg(id, stil) {
    this.volgt = LIJST.some((m) => m.id === id) ? id : null;
    if (!stil) this.bewaar.zet('missie', this.volgt);
    this.vorig = null;
    this.tik();
  }
  /** het kaartje in beeld bijwerken; tien keer per seconde is genoeg */
  tik() {
    const { volgt, el } = this,
      m = LIJST.find((q) => q.id === volgt),
      s = m && this.stap(m.id);
    if (el.hidden !== !s) el.hidden = !s;
    this.er = false;
    if (!s) return;
    const { x, z, kijk } = this.hier(),
      ver = s.naar ? Math.hypot(s.naar.x - x, s.naar.z - z) : 0,
      toon = !!s.naar && ver > (s.dichtbij ? 1.3 : 9),
      stand = s.stap || this.stand(m.id),
      nu = [
        s.naam || m.naam(),
        s.zin,
        toon
          ? ver < 12
            ? Math.round(ver) + ' m'
            : ver < 995
              ? Math.round(ver / 5) * 5 + ' m'
              : (ver / 1000).toFixed(1) + ' km'
          : s.tijd || '',
      ];
    this.er = !!s.naar && ver < 12; // je bent waar de missie je wil hebben
    if (toon) {
      // de pijl wijst zoals jij kijkt: recht omhoog is rechtdoor
      const hoek = Math.atan2(-(s.naar.x - x), -(s.naar.z - z)) - kijk;
      this.pijl.style.rotate = -hoek.toFixed(3) + 'rad';
    }
    this.pijl.hidden = !toon;
    const zelfde = JSON.stringify([nu, stand]);
    if (zelfde === this.vorig) return;
    this.vorig = zelfde;
    [this.naam.textContent, this.zin.textContent, this.ver.textContent] = nu;
    this.streep.hidden = !stand;
    if (stand) {
      const [nu, doel] = stand;
      this.streep.firstChild.style.width = Math.max(0, Math.min(100, doel > 0 ? (nu / doel) * 100 : 0)) + '%';
      this.streep.setAttribute('role', 'progressbar');
      this.streep.setAttribute('aria-label', m.naam());
      this.streep.setAttribute('aria-valuemin', '0');
      this.streep.setAttribute('aria-valuemax', String(Math.max(0, doel)));
      this.streep.setAttribute('aria-valuenow', String(Math.max(0, Math.min(nu, doel))));
    }
  }
}
