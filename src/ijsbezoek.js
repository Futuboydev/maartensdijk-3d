// De ijssalon in en uit lopen en er werken: knoopt ijssalon.js, het beeld, het geluid en de knop aan elkaar.
import { IJsbeeld, NAAM } from './ijsbeeld.js';
import { BOLLEN, DEUR, GENOEG, IJssalon, naarDorp } from './ijssalon.js';
import { t } from './taal.js';
import { Winkelbezoek } from './winkelbezoek.js';

const KNOP = {
    pak: (s) => (s === 'hoorn' ? t('Pak een hoorntje') : t('Pak een bakje')),
    schep: (s, { ijs }) => t('Schep {0}: {1} van {2}', NAAM[s](), ijs.bollen.length + 1, BOLLEN[ijs.houder]),
    draai: () => t('Draai softijs'),
    stop: (_, { ijs: { soft } }) => (soft < GENOEG ? t('Stop: nog te klein') : t('Stop: hoog genoeg!')),
    top: (s) => t('Doe erop: {0}', NAAM[s]()),
    geef: () => t('Geef het ijsje en reken af'),
    weg: () => t('Gooi weg en begin opnieuw'),
  },
  ZIN = {
    wacht: () => t('Alles is klaar. Wacht op een klant.'),
    pak: (s) => (s === 'hoorn' ? t('Pak een hoorntje, achterin.') : t('Pak een bakje, achterin.')),
    schep: (s) => t('Schep een bolletje {0}.', NAAM[s]()),
    draai: () => t('Houd het onder de softijsmachine.'),
    stop: () => t('Stop als het hoog genoeg is, anders valt het om!'),
    top: (s) => t('Doe er {0} op.', NAAM[s]()),
    geef: () => t('Geef het ijsje aan de klant, voor het smelt!'),
    weg: () => t('Dat is niet wat de klant wil. Gooi het weg.'),
  };

/** 'vanille, chocola en munt' */
const som = (rij) => {
  const n = rij.map((s) => NAAM[s]());
  return n.length < 2 ? n[0] : n.slice(0, -1).join(', ') + ' ' + t('en') + ' ' + n.at(-1);
};

export class IJsbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new IJssalon(), IJsbeeld, KNOP);
  }
  get welkom() {
    return t('Jij schept hier het ijs. Loop rechts langs de toonbank.');
  }
  get buiten() {
    return t('De ijssalon. Loop door de deur naar binnen.');
  }
  klank(w) {
    this.G.ijssalon?.(w);
  }
  gebeurt(w) {
    const { op, K } = this;
    if (w === 'vraag') {
      const { houder, bollen, soft, top } = K.klant.wil,
        wat = soft ? t('softijs') : som(bollen);
      op.melding(
        houder === 'hoorn'
          ? t('Hallo! Mag ik een hoorntje met {0}, en {1} erop?', wat, NAAM[top]())
          : t('Hallo! Mag ik een bakje met {0}, en {1} erop?', wat, NAAM[top]()),
        8000,
      );
    } else if (w === 'val') op.melding(t('Oeps, te hoog! Het valt om.'), 2800);
    else if (w === 'druip') op.melding(t('Het ijs begint te smelten!'), 2800);
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar de ijssalon aan de Dorpsweg.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [zin, plek, soort] = K.taak,
      [x, z] = plek ? naarDorp(plek[0], plek[1]) : [];
    return { zin: ZIN[zin](soort), naar: plek ? { x, z } : null, dichtbij: true };
  }
  tik(dt) {
    super.tik(dt);
    // de machine bromt
    if (this.K.loopt && (this.brom = (this.brom ?? 0) - dt) < 0) {
      this.brom = 0.12;
      this.klank('brom');
    }
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, op } = this;
    if (!op.vrij()) return false;
    const w = K.doe(S.x, S.z);
    if (!w) return false;
    const [wat, goed, vlug, ster] = w;
    this.klank(wat);
    this.beeld?.deed(wat);
    if (wat === 'stop' && vlug) op.melding(goed ? t('★ Een prachtige toren!') : t('Dat is wel erg hoog.'), 2600);
    else if (wat === 'schep' && !goed) op.melding(t('Die smaak vroeg de klant niet.'), 2600);
    else if (wat === 'top')
      op.melding(goed ? t('★ Dat ziet er lekker uit!') : t('Dat is niet wat de klant vroeg.'), 2600);
    else if (wat === 'geef') {
      op.missie('ijssalon');
      const geld = op.loon(vlug, ster, w[4]);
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
