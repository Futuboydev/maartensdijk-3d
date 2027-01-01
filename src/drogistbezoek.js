// De drogist in en uit lopen en er werken: knoopt drogist.js, het beeld, het geluid en de knop aan elkaar.
import { DEUR, DICHT, Drogist, DRUPPELS, naarDorp, ROER } from './drogist.js';
import { Drogistbeeld, GEUR, NAAM } from './drogistbeeld.js';
import { t } from './taal.js';
import { Winkelbezoek } from './winkelbezoek.js';

const KNOP = {
    pak: (s) => t('Pak een fles: {0}', NAAM[s]()),
    vul: () => t('Draai de kraan open'),
    stop: (_, { fles: { vol } }) => (vol < DICHT ? t('Stop: nog niet vol') : t('Stop: bij de streep')),
    druppel: (g, { fles }) => t('Druppel {0}: {1} van {2}', GEUR[g](), fles.druppels + 1, DRUPPELS),
    roer: (_, { fles }) => t('Roer: {0} van {1}', fles.roer + 1, ROER),
    dop: () => t('Doe de dop erop'),
    spoel: () => t('Gooi weg en begin opnieuw'),
    tas: () => t('Doe het in een tas'),
    papier: () => t('Pak het in'),
    strik: () => t('Doe er een strik om'),
    reken: () => t('Reken af'),
  },
  ZIN = {
    wacht: () => t('Alles is klaar. Wacht op een klant.'),
    pak: (s) => t('Pak een lege fles of pot voor {0}.', NAAM[s]()),
    vul: () => t('Vul hem onder de kraan tot de streep.'),
    stop: () => t('Draai de kraan dicht bij de streep.'),
    druppel: (g) => t('Druppel er {0} in, drie keer.', GEUR[g]()),
    roer: () => t('Roer tot de kleur overal gelijk is.'),
    dop: () => t('Doe de dop erop.'),
    spoel: () => t('Dat is niet wat de klant wil. Gooi het weg bij de spoelbak.'),
    tas: () => t('Doe het in een tas.'),
    papier: () => t('Het is een cadeautje. Pak het in op de toonbank.'),
    strik: () => t('Doe er een strik om.'),
    reken: () => t('Reken af bij de kassa.'),
  };

export class Drogistbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new Drogist(), Drogistbeeld, KNOP);
  }
  get welkom() {
    return t('Jij maakt hier zelf zeep, badzout en shampoo. De mengbank is achterin.');
  }
  get buiten() {
    return t('De drogist. Loop door de deur naar binnen.');
  }
  klank(w) {
    this.G.drogist?.(w);
  }
  gebeurt(w) {
    const { op, K } = this;
    if (w === 'vraag') {
      const { soort, geur, cadeau } = K.klant.wil;
      op.melding(
        t('Hallo! Mag ik {0} met {1}?', NAAM[soort](), GEUR[geur]()) + (cadeau ? ' ' + t('Het is een cadeautje.') : ''),
        7000,
      );
    } else if (w === 'over') op.melding(t('Hij loopt over!'), 2800);
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar de drogist aan het Maertensplein.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [zin, plek, soort] = K.taak,
      [x, z] = plek ? naarDorp(plek[0], plek[1]) : [];
    return { zin: ZIN[zin](soort), naar: plek ? { x, z } : null, dichtbij: true };
  }
  tik(dt) {
    super.tik(dt);
    // de kraan klatert
    if (this.K.loopt && (this.klater = (this.klater ?? 0) - dt) < 0) {
      this.klater = 0.11;
      this.klank('kraan');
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
    if (wat === 'stop' && vlug) op.melding(goed ? t('★ Precies tot de streep!') : t('Dat is te veel.'), 2600);
    else if (wat === 'dop') op.melding(goed ? t('★ Dat ruikt lekker!') : t('Dat is niet wat de klant vroeg.'), 2800);
    else if (wat === 'strik') op.melding(t('Wat een mooi cadeautje!'), 2800);
    else if (wat === 'reken') {
      op.missie('drogist');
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
