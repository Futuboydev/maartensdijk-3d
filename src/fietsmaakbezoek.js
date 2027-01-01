// De fietsenmaker in en uit lopen en er werken: knoopt fietsenmaker.js, het beeld, het geluid en de knop aan elkaar.
import { DEUR, Fietsenmaker, naarDorp } from './fietsenmaker.js';
import { Fietsbeeld } from './fietsmaakbeeld.js';
import { getal, t } from './taal.js';
import { Winkelbezoek } from './winkelbezoek.js';

const bar = (d) => getal(d, 1),
  PAK = {
    olie: () => t('Pak het flesje olie'),
    lamp: () => t('Pak een nieuw lampje'),
    blokjes: () => t('Pak nieuwe remblokjes'),
    belletje: () => t('Pak een nieuwe bel'),
    pomp: () => t('Pak de fietspomp'),
  },
  ZET = {
    olie: () => t('Leg de ketting erop en smeer hem'),
    lamp: () => t('Draai het lampje erin'),
    blokjes: () => t('Zet de remblokjes erop'),
    belletje: () => t('Zet de bel op het stuur'),
  },
  KNOP = {
    pak: (s) => PAK[s](),
    zet: (s) => ZET[s](),
    haal: () => t('Haal de binnenband eruit'),
    zoek: () => t('Houd de band in het water'),
    hier: () => t('Hier zit het lek!'),
    plak: () => t('Schuur, lijm en plak het lek'),
    leg: () => t('Leg de band weer om het wiel'),
    pomp: () => t('Pomp de band op'),
    klaar: (_, K) => t('Stop met pompen: {0} bar', bar(K.druk)),
    reken: () => t('Reken af'),
  },
  VRAAG = {
    lek: () => t('Hallo! Mijn voorband is lek. Kunt u hem plakken?'),
    ketting: () => t('Hallo! Mijn ketting ligt eraf.'),
    donker: () => t('Hallo! Mijn voorlicht doet het niet meer.'),
    rem: () => t('Hallo! Mijn voorrem remt bijna niet meer.'),
    bel: () => t('Hallo! Mijn fietsbel is weg. Heeft u een nieuwe?'),
  },
  ZIN = {
    wacht: () => t('Alles is klaar. Wacht op een klant.'),
    zoek: () => t('Houd de band in de bak water, links achterin.'),
    hier: () => t('Let op! Druk als er bellen komen.'),
    plak: () => t('Plak het lek op de werkbank.'),
    klaar: () => t('Stop als de band 4 bar heeft.'),
    reken: () => t('Reken af aan de toonbank.'),
  };

export class Fietsbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new Fietsenmaker(), Fietsbeeld, KNOP);
  }
  get welkom() {
    return t('Jij bent hier de fietsenmaker. Loop links om de fietsstandaard heen.');
  }
  get buiten() {
    return t('De fietsenmaker. Loop door de deur naar binnen.');
  }
  klank(w) {
    this.G.fietsenmaker?.(w);
  }
  gebeurt(w) {
    const { op, K } = this;
    if (w === 'vraag') op.melding(VRAAG[K.klant.kwaal](), 8000);
    else if (w === 'gevonden') op.melding(t('Daar zit het! Volgende keer drukken bij de bellen.'), 3500);
    else if (w === 'tehard') op.melding(t('Dat is veel te hard! Je laat er wat lucht uit.'), 3500);
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar de fietsenmaker aan het Maertensplein.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [zin, plek, soort] = K.taak,
      [x, z] = plek ? naarDorp(plek[0], plek[1]) : [];
    return {
      zin: ZIN[zin]?.() ?? KNOP[zin](soort, K) + '.',
      naar: plek ? { x, z } : null,
      dichtbij: true,
    };
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, op } = this;
    if (!op.vrij()) return false;
    const w = K.doe(S.x, S.z);
    if (!w) return false;
    const [wat, goed, vlug, ster] = w;
    this.klank(wat === 'zet' ? vlug : wat);
    this.beeld?.deed(wat, wat === 'zet' ? vlug : goed);
    if (wat === 'hier') op.melding(goed ? t('★ Gevonden! Plak nu het lek.') : t('Hier komen geen bellen uit.'), 2600);
    else if (wat === 'plak') op.melding(t('Het lek is dicht. Leg de band weer om het wiel.'), 3000);
    else if (wat === 'zet')
      op.melding(goed ? t('★ Gemaakt! Pomp nu de banden op.') : t('Daar wordt deze fiets niet beter van.'), 3000);
    else if (wat === 'klaar') {
      const tekst = goed
        ? t('★ {0} bar, precies goed!', bar(vlug))
        : vlug < 4
          ? t('{0} bar is nog wat zacht.', bar(vlug))
          : t('{0} bar is wel erg hard.', bar(vlug));
      op.melding(tekst, 3000);
    } else if (wat === 'reken') {
      op.missie('fietsenmaker');
      const geld = op.loon(vlug, ster);
      op.melding(
        (goed ? t('★ Hij rijdt weer als nieuw! Dank je wel!') : t('Hij doet het weer. Dank je wel!')) +
          (geld ? ' ' + t('Je verdient {0}.', '€' + geld) : ''),
        4200,
      );
    }
    this.knopBij();
    return true;
  }
}
