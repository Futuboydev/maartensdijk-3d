// De dierenarts in en uit lopen en er werken: knoopt dierenarts.js, het beeld, het geluid en de knop aan elkaar.
import { DEUR, Dierenarts, naarDorp, TEL } from './dierenarts.js';
import { Dierenbeeld } from './dierenartsbeeld.js';
import { t } from './taal.js';
import { Winkelbezoek } from './winkelbezoek.js';

const PAK = {
    luisteraar: () => t('Pak de stethoscoop'),
    verband: () => t('Pak het verband'),
    spuit: () => t('Pak het prikje'),
    kam: () => t('Pak de vlooienkam'),
    tang: () => t('Pak de tekentang'),
    bot: () => t('Pak een hondenkoekje'),
    vis: () => t('Pak een visje'),
    wortel: () => t('Pak een worteltje'),
  },
  DOE = {
    verband: () => t('Doe het verband om'),
    spuit: () => t('Geef het prikje'),
    kam: () => t('Kam de vlooien eruit'),
    tang: () => t('Haal de teek weg'),
  },
  KNOP = {
    pak: (s) => PAK[s](),
    luister: () => t('Luister naar het hart'),
    stop: (_, { slagen: n }) => t('Stop: {0} van {1} slagen', n, TEL),
    behandel: (s) => DOE[s](),
    geef: () => t('Geef het en reken af'),
  },
  VRAAG = {
    hond: {
      mank: () => t('Hallo! Mijn hond loopt mank. Kunt u helpen?'),
      prik: () => t('Hallo! Mijn hond komt voor een prikje.'),
      vlooien: () => t('Hallo! Mijn hond heeft jeuk. Ik denk dat het vlooien zijn.'),
      teek: () => t('Hallo! Mijn hond heeft een teek in zijn nek.'),
    },
    poes: {
      mank: () => t('Hallo! Mijn poes loopt mank. Kunt u helpen?'),
      prik: () => t('Hallo! Mijn poes komt voor een prikje.'),
      vlooien: () => t('Hallo! Mijn poes heeft jeuk. Ik denk dat het vlooien zijn.'),
      teek: () => t('Hallo! Mijn poes heeft een teek in haar nek.'),
    },
    konijn: {
      mank: () => t('Hallo! Mijn konijn loopt mank. Kunt u helpen?'),
      prik: () => t('Hallo! Mijn konijn komt voor een prikje.'),
      vlooien: () => t('Hallo! Mijn konijn heeft jeuk. Ik denk dat het vlooien zijn.'),
      teek: () => t('Hallo! Mijn konijn heeft een teek in zijn nek.'),
    },
  },
  ZIN = {
    wacht: () => t('Alles is klaar. Wacht op een dier.'),
    pakluister: () => t('Pak de stethoscoop, achterin links.'),
    luister: () => t('Luister bij de tafel naar het hart.'),
    tel: () => t('Tel mee en stop bij {0} slagen.', TEL),
    pak: (s) => PAK[s]() + '.',
    behandel: (s) => DOE[s]() + '.',
    geef: () => t('Geef het lekkers aan het dier.'),
  };

export class Dierenbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new Dierenarts(), Dierenbeeld, KNOP);
  }
  get welkom() {
    return t('Jij bent hier de dierenarts. Loop langs de tafel naar achteren.');
  }
  get buiten() {
    return t('De dierenarts. Loop door de deur naar binnen.');
  }
  klank(w) {
    this.G.dierenarts?.(w);
  }
  gebeurt(w) {
    const { op, K } = this;
    if (w === 'vraag') {
      op.melding(VRAAG[K.klant.dier][K.klant.kwaal](), 8000);
      this.klank(K.klant.dier);
    } else if (w === 'telang') op.melding(t('Dat waren er te veel. Het hart klinkt wel gezond.'), 3000);
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar de dierenarts aan de Dorpsweg.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [zin, plek, soort] = K.taak,
      [x, z] = plek ? naarDorp(plek[0], plek[1]) : [];
    return { zin: ZIN[zin](soort), naar: plek ? { x, z } : null, dichtbij: true };
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, op } = this;
    if (!op.vrij()) return false;
    const dier = K.klant?.dier,
      w = K.doe(S.x, S.z);
    if (!w) return false;
    const [wat, goed, vlug, ster] = w;
    this.klank(wat === 'behandel' ? vlug : wat);
    this.beeld?.deed(wat, wat === 'behandel' ? vlug : goed);
    if (wat === 'stop')
      op.melding(
        goed ? t('★ Precies vijf! Het hart klinkt gezond.') : t('Dat waren er geen vijf, maar het klinkt gezond.'),
        3000,
      );
    else if (wat === 'behandel') {
      op.melding(goed ? t('★ Dat helpt! Geef nu iets lekkers.') : t('Daar wordt dit dier niet beter van.'), 3000);
      if (goed) this.klank(dier);
    } else if (wat === 'geef') {
      op.missie('dierenarts');
      const geld = op.loon(vlug, ster);
      op.melding(
        (goed ? t('★ Lekker! Dank je wel, tot ziens!') : t('Dat lust dit dier niet zo. Dank je wel!')) +
          (geld ? ' ' + t('Je verdient {0}.', '€' + geld) : ''),
        4200,
      );
    }
    this.knopBij();
    return true;
  }
}
