// De boekwinkel in en uit lopen en er werken: knoopt boekwinkel.js, het beeld, het geluid en de knop aan elkaar.
import { Boekbeeld, KLEUR, ONDERWERP, titel } from './boekbeeld.js';
import { Boekwinkel, DEUR, kleur, naarDorp, onderwerp } from './boekwinkel.js';
import { t } from './taal.js';
import { Winkelbezoek } from './winkelbezoek.js';

const KNOP = {
    pak: (i) => t('Pak: {0}', titel(i)),
    terug: () => t('Zet het boek in de kast'),
    toon: () => t('Geef het boek'),
    doos: () => t('Pak een nieuw boek'),
    papier: () => t('Leg het papier neer'),
    vouw: () => t('Vouw het papier dicht'),
    strik: () => t('Doe er een strik om'),
    reken: () => t('Reken af'),
  },
  ZIN = {
    wacht: () => t('Alles staat op zijn plek. Wacht op een klant.'),
    pak: (i) => t('Zoek het {0} boek over {1}.', KLEUR[kleur(i)](), ONDERWERP[onderwerp(i)]()),
    terug: (i) => t('Zet het boek terug bij {0}.', ONDERWERP[onderwerp(i)]()),
    toon: () => t('Dat is het! Geef het boek bij de kassa.'),
    doos: () => t('Vul de kast bij. Pak een nieuw boek uit de doos.'),
    papier: () => t('Het is een cadeau. Leg het papier neer.'),
    vouw: () => t('Vouw het papier om het boek.'),
    strik: () => t('Doe er een mooie strik om.'),
    reken: () => t('Reken af bij de kassa.'),
  };

export class Boekbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new Boekwinkel(), Boekbeeld, KNOP);
  }
  get welkom() {
    return t('Jij werkt in de boekwinkel. Zoek voor elke klant het goede boek.');
  }
  get buiten() {
    return t('De boekwinkel. Loop door de deur naar binnen.');
  }
  klank(wat) {
    this.G.boekwinkel?.(wat);
  }
  gebeurt(w) {
    if (w !== 'vraag') return;
    const { boek, cadeau } = this.K.klant,
      q = [KLEUR[kleur(boek)](), ONDERWERP[onderwerp(boek)]()];
    this.op.melding(
      cadeau
        ? t('Hallo! Heb je het {0} boek over {1}? Het is een cadeau.', ...q)
        : t('Hallo! Heb je het {0} boek over {1}?', ...q),
      6500,
    );
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar de boekwinkel aan de Dorpsweg.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [zin, plek, soort] = K.taak,
      [x, z] = plek ? naarDorp(plek[0], plek[1]) : [];
    return { zin: ZIN[zin](soort), naar: plek ? { x, z } : null, dichtbij: true };
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, op } = this;
    if (!op.vrij()) return false;
    const w = K.doe(S.x, S.z);
    if (!w) return false;
    const [wat, q, vlug, ster, cadeau] = w;
    this.klank(wat);
    if (wat === 'toon') {
      op.missie('boekwinkel');
      op.melding(q ? t('★ Ja, dat is het boek!') : t('Nee, dat is het niet. Ik zoek een ander boek.'), 3400);
    } else if (wat === 'reken') {
      const geld = op.loon(cadeau, vlug, ster);
      op.melding(
        (vlug ? t('Dank je wel, lekker vlug!') : t('Dank je wel, tot ziens!')) +
          (geld ? ' ' + t('Je verdient {0}.', '€' + geld) : ''),
        4200,
      );
    }
    this.knopBij();
    return true;
  }
}
