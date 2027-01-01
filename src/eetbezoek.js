// Het eethuis in en uit lopen en er werken: knoopt eethuis.js, het beeld, het geluid en de knop aan elkaar.
import { Eetbeeld, NAAM } from './eetbeeld.js';
import { DEUR, Eethuis, GOED, naarDorp, ZWART } from './eethuis.js';
import { t } from './taal.js';
import { Winkelbezoek } from './winkelbezoek.js';

const KNOP = {
    deeg: () => t('Pak een bol deeg'),
    rol: () => t('Rol het deeg uit'),
    saus: () => t('Doe er saus op'),
    kaas: () => t('Strooi er kaas op'),
    beleg: (q) => t('Leg erop: {0}', NAAM[q]()),
    oven: () => t('Schuif hem in de oven'),
    haal: (_, { pizza: { gaar } }) =>
      gaar < GOED[0]
        ? t('Haal eruit: nog bleek')
        : gaar < GOED[1]
          ? t('Haal eruit: precies goed')
          : gaar < ZWART
            ? t('Haal eruit: te donker')
            : t('Haal eruit: verbrand!'),
    snij: () => t('Snijd de pizza'),
    breng: () => t('Zet de pizza neer'),
    reken: () => t('Reken af'),
    ruim: () => t('Ruim het bord op'),
  },
  ZIN = {
    wacht: () => t('Alles is klaar. Wacht op een gast.'),
    eet: () => t('De gast eet. Kom zo afrekenen.'),
    deeg: () => t('Pak een bol deeg bij de werkbank.'),
    rol: () => t('Rol het deeg uit tot het plat is.'),
    saus: () => t('Doe er tomatensaus op.'),
    kaas: () => t('Strooi er kaas op.'),
    beleg: (q) => t('Leg {0} op de pizza.', NAAM[q]()),
    oven: () => t('Schuif de pizza in de steenoven.'),
    bakt: () => t('De pizza bakt. Wacht tot hij goed is.'),
    haal: () => t('Haal de pizza uit de oven!'),
    snij: () => t('Snijd de pizza op de werkbank.'),
    breng: () => t('Breng de pizza naar de gast.'),
    reken: () => t('De gast is klaar. Reken af aan tafel.'),
    ruim: () => t('Ruim het lege bord op.'),
  };

export class Eetbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new Eethuis(), Eetbeeld, KNOP);
  }
  get welkom() {
    return t('Jij bent de pizzabakker. De keuken is achterin.');
  }
  get buiten() {
    return t('Het eethuis. Loop door de deur naar binnen.');
  }
  klank(wat) {
    this.G.eethuis?.(wat);
  }
  gebeurt(w) {
    const { op, K } = this;
    if (w === 'vraag') {
      const q = K.klant.beleg.map((b) => NAAM[b]()),
        laatste = q.pop();
      op.melding(
        t('Hallo! Mag ik een pizza met {0}?', q.length ? t('{0} en {1}', q.join(', '), laatste) : laatste),
        7000,
      );
    } else if (w === 'gaar') op.melding(t('De pizza is gaar. Haal hem eruit!'), 3200);
    else if (w === 'donker') op.melding(t('De pizza wordt te donker!'), 3200);
    else if (w === 'op') op.melding(t('Dat was lekker! Mag ik afrekenen?'), 4200);
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar het eethuis aan het Maertensplein.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [zin, plek, soort] = K.taak,
      [x, z] = plek ? naarDorp(plek[0], plek[1]) : [];
    return { zin: ZIN[zin](soort), naar: plek ? { x, z } : null, dichtbij: true };
  }
  tik(dt) {
    super.tik(dt);
    // het vuur knettert
    if (this.K.binnen && (this.knetter = (this.knetter ?? 1) - dt) < 0) {
      this.knetter = 0.3 + 1.1 * Math.random();
      this.klank('vuur');
    }
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, op } = this;
    if (!op.vrij()) return false;
    const w = K.doe(S.x, S.z);
    if (!w) return false;
    const [wat, q, vlug, ster, schoon] = w;
    this.klank(wat);
    this.beeld?.deed(wat);
    if (wat === 'beleg' && !q) op.melding(t('Daar vroeg de gast niet om.'), 2600);
    else if (wat === 'haal') op.melding(q ? t('Volgende keer op tijd eruit.') : t('★ Precies goed gebakken!'), 3000);
    else if (wat === 'breng') {
      op.missie('eethuis');
      op.melding(q > 2 ? t('★ Heerlijk, dank je wel!') : t('Dank je wel.'), 3400);
    } else if (wat === 'reken') {
      const geld = op.loon(vlug, ster, schoon);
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
