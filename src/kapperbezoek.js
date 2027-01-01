// De kapper in en uit lopen en er werken: knoopt kapper.js, het beeld, het geluid en de knop aan elkaar.
import { DEUR, Kapper, naarDorp } from './kapper.js';
import { Kapperbeeld, KLEUR, LENGTE } from './kapperbeeld.js';
import { t } from './taal.js';
import { Winkelbezoek } from './winkelbezoek.js';

const KANT = [() => t('links'), () => t('achter'), () => t('rechts')],
  KNOP = {
    pak: (i) => t('Pak de verf: {0}', KLEUR[i]()),
    verf: () => t('Smeer de verf erin'),
    was: (i) => (i ? t('Spoel de verf uit') : t('Was het haar')),
    mantel: () => t('Doe de kapmantel om'),
    knip: (i) => t('Knip {0}', KANT[i]()),
    fohn: () => t('Föhn het haar'),
    spiegel: () => t('Laat het zien'),
    reken: () => t('Reken af'),
    veeg: () => t('Veeg het haar op'),
  },
  ZIN = {
    wacht: () => t('Alles ligt klaar. Wacht op een klant.'),
    komt: () => t('De klant gaat zitten.'),
    pak: (i) => t('Pak de verf uit de kast: {0}.', KLEUR[i]()),
    verf: () => t('Smeer de verf in het haar, bij de wasbak.'),
    trekt: () => t('De verf trekt in. Spoel hem uit als hij goed is.'),
    was: (i) => (i ? t('De verf is goed! Spoel hem snel uit.') : t('Was het haar bij de wasbak.')),
    mantel: () => t('Doe de klant de kapmantel om.'),
    knip: (i, k) => t('Knip {0}, {1}.', KANT[i](), LENGTE[k.lang]()),
    fohn: () => t('De lengte is goed. Föhn het haar droog.'),
    fohnt: () => t('Föhnen maar!'),
    spiegel: () => t('Laat het zien in de spiegel.'),
    reken: () => t('Reken af bij de balie.'),
    veeg: () => t('Veeg het haar rond de stoel op.'),
  };

export class Kapperbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new Kapper(), Kapperbeeld, KNOP);
    this.klok = 0;
  }
  get welkom() {
    return t('Jij bent de kapper. Was, knip en föhn het haar van je klanten.');
  }
  get buiten() {
    return t('De kapper. Loop door de deur naar binnen om zelf te knippen.');
  }
  klank(wat) {
    this.G.kapper?.(wat);
  }
  gebeurt(w) {
    const { op, K } = this,
      k = K.klant;
    if (w === 'vraag')
      op.melding(
        k.kleur < 0
          ? t('Hallo! Knip je het {0}?', LENGTE[k.lang]())
          : t('Hallo! Knip je het {0}, en verf je het {1}?', LENGTE[k.lang](), KLEUR[k.kleur]()),
        6500,
      );
    else if (w === 'klaar') op.melding(t('De verf is goed! Spoel hem snel uit.'), 3400);
    else if (w === 'telang') op.melding(t('De verf zit er al lang in. Spoel hem uit!'), 3400);
  }
  tik(dt) {
    super.tik(dt);
    // water en föhn klinken in korte stukjes
    if (this.K.binnen && (this.klok += dt) > 0.12) {
      this.klok = 0;
      const k = this.K.klant;
      if (k?.wast) this.klank('_water');
      if (k?.fohnt) this.klank('_wind');
    }
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar de kapper aan de Dorpsweg.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [zin, plek, soort, stap] = K.taak,
      [x, z] = plek ? naarDorp(plek[0], plek[1]) : [];
    return { zin: ZIN[zin](soort, K.klant), naar: plek ? { x, z } : null, dichtbij: true, stap: stap ?? null };
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, op } = this;
    if (!op.vrij()) return false;
    const w = K.doe(S.x, S.z);
    if (!w) return false;
    const [wat, q, vlug, ster, geverfd, schoon] = w;
    this.klank(wat);
    if (wat === 'was') {
      op.missie('kapper');
      if (q)
        op.melding(
          [
            t('Een beetje bleek, de verf zat er kort in.'),
            t('Een beetje donker, de verf zat er lang in.'),
            t('★ Precies de goede kleur!'),
          ][q - 1],
          3400,
        );
    } else if (wat === 'knip') {
      if (vlug === 'goed') op.melding(t('Goed zo! {0} is klaar.', [t('Links'), t('Achter'), t('Rechts')][q]), 1800);
      else if (vlug === 'kort') op.melding(t('Oei, dat is korter dan gevraagd.'), 2600);
    } else if (wat === 'spiegel')
      op.melding(
        [t('O… het is wel erg anders geworden.'), t('Best leuk, dank je wel.'), t('★ Prachtig! Precies wat ik wilde.')][
          q - 1
        ],
        3600,
      );
    else if (wat === 'reken') {
      const geld = op.loon(geverfd, vlug, ster, schoon);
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
