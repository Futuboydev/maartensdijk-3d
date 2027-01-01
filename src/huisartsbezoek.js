// De huisartsenpraktijk in en uit lopen en er werken: knoopt huisarts.js, het beeld, het geluid en de knop aan elkaar.
import { DEUR, Huisarts, naarDorp, NODIG } from './huisarts.js';
import { Huisartsbeeld, NAAM } from './huisartsbeeld.js';
import { t } from './taal.js';
import { Winkelbezoek } from './winkelbezoek.js';

const ZEGT = {
    oor: () => t('Au, mijn oor doet zo’n pijn.'),
    koorts: () => t('Ik heb het zo warm, en ik ben rillerig.'),
    knie: () => t('Ik ben van mijn fiets gevallen. Mijn knie doet zeer.'),
    hoest: () => t('Ik moet de hele dag hoesten.'),
    duizelig: () => t('Ik ben steeds een beetje duizelig.'),
  },
  MEET = {
    oor: () => t('Kijk in het oor'),
    koorts: () => t('Meet de temperatuur'),
    knie: () => t('Plak de pleister'),
    hoest: () => t('Luister naar de longen'),
    duizelig: () => t('Meet de bloeddruk'),
  },
  UITSLAG = {
    oor: () => t('★ Er zit een propje in het oor. Daar helpen we je vanaf.'),
    koorts: () => t('★ 38,6 graden. Dat wordt lekker uitrusten.'),
    knie: () => t('★ De wond is schoon en de pleister zit.'),
    hoest: () => t('★ De longen klinken goed. Het is een verkoudheid.'),
    duizelig: () => t('★ De bloeddruk is goed. Vandaag wat meer water drinken.'),
  },
  KNOP = {
    roep: () => t('Roep de patiënt'),
    pak: (s) => t('Pak: {0}', NAAM[s]()),
    meet: (s) => MEET[s](),
    print: () => t('Print het briefje'),
    geef: () => t('Geef het briefje mee'),
  },
  ZIN = {
    wacht: () => t('Alles is klaar. Wacht op een patiënt.'),
    loopt: () => t('De patiënt loopt naar de onderzoeksbank.'),
    roep: () => t('Roep de patiënt achter het bureau.'),
    pak: (k) => t('Pak van de kast achterin: {0}', NAAM[NODIG[k.klacht]]()),
    meet: () => t('Druk bij de patiënt als de wijzer in het groen is.'),
    print: () => t('Print het briefje achter het bureau.'),
    geef: () => t('Geef het briefje mee aan de patiënt.'),
  };

export class Huisartsbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new Huisarts(), Huisartsbeeld, KNOP);
  }
  get welkom() {
    return t(
      'Jij bent hier de dokter. De wachtkamer is links, je bureau staat rechts en de instrumenten liggen achterin.',
    );
  }
  get buiten() {
    return t('De huisarts. Loop door de blauwe deur naar binnen.');
  }
  klank(w) {
    this.G.huisarts?.(w);
  }
  gebeurt(w) {
    const { klant: k } = this.K;
    if (w === 'vraag') this.op.melding(t('Goedemorgen, ik heb een afspraak. Ik ga vast zitten.'), 5000);
    if (w === 'klacht') this.op.melding(ZEGT[k.klacht](), 8000);
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar de huisarts aan het Maertensplein.'), naar: { x: DEUR.x, z: DEUR.z } };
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
          ? t('Daar heb je nu niets aan. Lees de bordjes boven de kast.')
          : t('Net mis. Druk als de wijzer in het groene stuk staat.'),
        3000,
      );
    else if (wat === 'roep') op.melding(t('Komt u maar mee!'), 2500);
    else if (wat === 'meet') op.melding(UITSLAG[K.klant.klacht](), 4500);
    else if (wat === 'geef') {
      op.missie('huisarts');
      const geld = op.loon(w[2], w[3]);
      op.melding(t('★ Dank u wel, dokter!') + (geld ? ' ' + t('Je verdient {0}.', '€' + geld) : ''), 4200);
    }
    this.knopBij();
    return true;
  }
}
