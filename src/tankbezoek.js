// De winkel van het tankstation in en uit lopen en er werken: knoopt tankstation.js, het beeld, het geluid en de knop aan elkaar.
import { t } from './taal.js';
import { Tankbeeld } from './tankbeeld.js';
import { DEUR, naarDorp, Tankstation } from './tankstation.js';
import { Winkelbezoek } from './winkelbezoek.js';

/** zoals in 'Pak een koffie' */
const WAT = {
    koffie: () => t('een beker koffie'),
    water: () => t('een flesje water'),
    broodje: () => t('een broodje'),
    vloeistof: () => t('ruitenwisservloeistof'),
    snoep: () => t('een zak snoep'),
    was: () => t('een code voor de wasstraat'),
  },
  WAAR = {
    koffie: () => t('Zet koffie bij de machine, rechts achterin.'),
    water: () => t('Pak een flesje water uit de koeling, achterin.'),
    broodje: () => t('Pak een broodje uit de vitrine, links achterin.'),
    vloeistof: () => t('Pak ruitenwisservloeistof, links bij het raam.'),
    snoep: () => t('Pak een zak snoep uit het schap in het midden.'),
  },
  KNOP = {
    pak: (s) => (s === 'koffie' ? t('Zet een beker koffie') : t('Pak {0}', WAT[s]())),
    stop: () => t('Stop de koffie'),
    code: () => t('Print de wascode'),
    kies: (_, K) => t('Kies pomp {0}', K.pomp + 1),
    reken: () => t('Reken af'),
  },
  ZIN = {
    wacht: () => t('Alles is klaar. Wacht op een klant.'),
    pak: (k) => WAAR[k.waar](),
    stop: () => t('Stop als de balk tussen de streepjes is.'),
    code: () => t('Print de wascode achter de toonbank.'),
    kies: (k) => t('Druk achter de toonbank als pomp {0} oplicht.', k.pomp + 1),
    reken: () => t('Reken af bij de kassa.'),
  };

export class Tankbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new Tankstation(), Tankbeeld, KNOP);
  }
  get welkom() {
    return t('Jij werkt hier in de winkel. De kassa is rechts, de koffie en het drinken staan achterin.');
  }
  get buiten() {
    return t('Het tankstation. Loop door de glazen deur naar binnen.');
  }
  klank(w) {
    this.G.tankstation?.(w);
  }
  gebeurt(w) {
    const { klant: k } = this.K;
    if (w === 'over') this.op.melding(t('De beker loopt over! Zet een nieuwe.'), 3000);
    if (w !== 'vraag') return;
    this.op.melding(t('Hoi! Ik stond bij pomp {0}. Doe er ook {1} bij.', k.pomp + 1, WAT[k.waar]()), 9000);
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen)
      return { zin: t('Ga naar het tankstation aan de Koningin Wilhelminaweg.'), naar: { x: DEUR.x, z: DEUR.z } };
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
        wat === 'pak'
          ? t('De klant vroeg om {0}.', WAT[K.klant.waar]())
          : wat === 'stop'
            ? t('De beker is nog niet vol. Wacht tot de balk groen is.')
            : t('Dat is pomp {0}. De klant stond bij pomp {1}.', w[2] + 1, K.klant.pomp + 1),
        3000,
      );
    else if (wat === 'zet') op.melding(t('De koffie loopt. Stop als de balk groen is.'), 3000);
    else if (wat === 'pak' || wat === 'stop' || wat === 'code')
      op.melding(t('★ Goed zo! Kies nu op de kassa pomp {0}.', K.klant.pomp + 1), 3000);
    else if (wat === 'reken') {
      op.missie('tankstation');
      const geld = op.loon(w[2], w[3]);
      op.melding(t('★ Dank je wel, en goede reis!') + (geld ? ' ' + t('Je verdient {0}.', '€' + geld) : ''), 4200);
    }
    this.knopBij();
    return true;
  }
}
