// De bibliotheek in en uit lopen en er werken: knoopt bibliotheek.js, het beeld, het geluid en de knop aan elkaar.
import { Bibliotheek, DEUR, LETTERS, naarDorp } from './bibliotheek.js';
import { Boekenbeeld, ONDERWERP } from './bibliotheekbeeld.js';
import { t } from './taal.js';
import { Winkelbezoek } from './winkelbezoek.js';

const letter = (K) => LETTERS[K.letter],
  KNOP = {
    kijk: (s) => t('Zoek bij de boeken over {0}', ONDERWERP[s]()),
    pak: (_, K) => t('Pak het boek bij de {0}', letter(K)),
    zet: (_, K) => t('Zet het boek bij de {0}', letter(K)),
    neem: () => t('Neem het boek aan'),
    scan: () => t('Scan het boek'),
    geef: () => t('Geef het boek mee'),
  },
  ZIN = {
    wacht: () => t('Alles is klaar. Wacht op een lezer.'),
    kijk: (k) => t('Ga naar de kast over {0}, achterin.', ONDERWERP[k.kast]()),
    pak: (k) => t('Druk als je vinger bij de {0} is.', LETTERS[k.letter]),
    zet: (k) => t('Druk als je vinger bij de {0} is.', LETTERS[k.letter]),
    neem: () => t('Neem het boek aan bij de balie.'),
    scan: () => t('Scan het boek bij de balie.'),
    geef: () => t('Geef het boek mee aan de lezer.'),
  };

export class Biebbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new Bibliotheek(), Boekenbeeld, KNOP);
  }
  get welkom() {
    return t('Jij werkt hier in de bibliotheek. De balie is rechts en de boekenkasten staan achterin.');
  }
  get buiten() {
    return t('De bibliotheek. Loop door de rechter glazen deur naar binnen.');
  }
  klank(w) {
    this.G.bibliotheek?.(w);
  }
  gebeurt(w) {
    if (w !== 'vraag') return;
    const { klant: k } = this.K,
      over = ONDERWERP[k.kast](),
      l = LETTERS[k.letter];
    this.op.melding(
      k.soort === 'leen'
        ? t('Hallo! Ik zoek een boek over {0}. De schrijver begint met de {1}.', over, l)
        : t('Hallo! Ik breng dit boek over {0} terug. De schrijver begint met de {1}.', over, l),
      9000,
    );
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar de bibliotheek in De Vierstee.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [zin, plek] = K.taak,
      [x, z] = plek ? naarDorp(plek[0], plek[1]) : [];
    return { zin: ZIN[zin](K.klant), naar: plek ? { x, z } : null, dichtbij: true };
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, op } = this;
    if (!op.vrij()) return false;
    const w = K.doe(S.x, S.z);
    if (!w) return false;
    const [wat, goed] = w;
    this.klank(goed ? wat : 'fout');
    this.beeld?.deed(wat, goed);
    if (!goed)
      op.melding(
        wat === 'kijk'
          ? t('Hier staan de boeken over {0}. Kijk naar de borden.', ONDERWERP[w[2]]())
          : t('Dat is de {0}. Je zoekt de {1}.', LETTERS[w[2]], LETTERS[K.klant.letter]),
        3000,
      );
    else if (wat === 'pak') op.melding(t('★ Gevonden! Scan het boek bij de balie.'), 3000);
    else if (wat === 'scan' && K.klant.soort === 'breng')
      op.melding(t('Het boek is terug. Zet het nog even in de goede kast.'), 3500);
    else if (K.klant.fase === 'weg') {
      op.missie('bibliotheek');
      const geld = op.loon(w[2], w[3]);
      op.melding(
        (wat === 'geef' ? t('★ Dank je wel! Ik ga meteen lezen.') : t('★ Het boek staat weer op zijn plek!')) +
          (geld ? ' ' + t('Je verdient {0}.', '€' + geld) : ''),
        4200,
      );
    }
    this.knopBij();
    return true;
  }
}
