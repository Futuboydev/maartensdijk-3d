// De slagerswinkel in en uit lopen en er werken: knoopt slagerswinkel.js, het beeld, het geluid en de knop aan elkaar.
import { NAAM, Slagersbeeld } from './slagersbeeld.js';
import { DEUR, mesgram, naarDorp, Slagerswinkel, WORST } from './slagerswinkel.js';
import { t } from './taal.js';
import { Winkelbezoek } from './winkelbezoek.js';

const KNOP = {
    ham: () => t('Snijd een plak'),
    draai: (_, K) => (K.bak ? t('Draai nog wat') : t('Draai gehakt')),
    stop: (_, K) => t('Stop: {0} gram', Math.round(K.bak.gram / 10) * 10),
    biefstuk: (_, K) => t('Snijd: {0} gram', mesgram(K.klok)),
    worst: () => t('Pak een rookworst'),
    weeg: () => t('Leg het op de weegschaal'),
    pak: () => t('Pak het in'),
    poets: () => t('Maak het hakblok schoon'),
    reken: () => t('Reken af'),
  },
  /** wat de klant vraagt: 200 gram ham, of 2 rookworsten */
  VRAAG = (soort, gram) =>
    soort !== 'worst'
      ? t('{0} gram {1}', gram, NAAM[soort]())
      : gram > WORST
        ? t('{0} rookworsten', gram / WORST)
        : t('een rookworst'),
  ZIN = {
    wacht: () => t('Alles is schoon. Wacht op een klant.'),
    ham: (q) => t('Snijd {0} op de snijmachine. Een plak is 30 gram.', q),
    draai: (q) => t('Draai {0} in de gehaktmolen.', q),
    stop: (q) => t('Stop de molen bij {0}.', q),
    biefstuk: (q) => t('Snijd {0} op het hakblok. Druk als het mes goed staat.', q),
    worst: (q) => t('Pak {0} van het rek.', q),
    weeg: () => t('Leg het op de weegschaal.'),
    pak: () => t('Pak het in.'),
    poets: () => t('Maak het hakblok schoon.'),
    reken: () => t('Reken af bij de kassa.'),
  };

export class Slagersbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new Slagerswinkel(), Slagersbeeld, KNOP);
  }
  get welkom() {
    return t('Jij bent de slager. Loop rechts om de toonbank heen.');
  }
  get buiten() {
    return t('De slagerswinkel. Loop door de deur naar binnen.');
  }
  klank(wat) {
    this.G.slagerswinkel?.(wat);
  }
  gebeurt(w) {
    if (w !== 'vraag') return;
    const [a, b] = this.K.klant.lijst.map((q) => VRAAG(...q));
    this.op.melding(b ? t('Hallo! Mag ik {0} en {1}?', a, b) : t('Hallo! Mag ik {0}?', a), 6000);
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar de slagerswinkel aan het Maertensplein.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [zin, plek, soort, gram] = K.taak,
      [x, z] = plek ? naarDorp(plek[0], plek[1]) : [];
    return { zin: ZIN[zin](soort && VRAAG(soort, gram)), naar: plek ? { x, z } : null, dichtbij: true };
  }
  tik(dt) {
    super.tik(dt);
    // de molen bromt zolang hij draait
    if (this.K.draait && (this.brom = (this.brom ?? 0) - dt) < 0) {
      this.brom = 0.22;
      this.klank('molen');
    }
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, op } = this;
    if (!op.vrij()) return false;
    const wil = K.wil,
      w = K.doe(S.x, S.z);
    if (!w) return false;
    const [wat, q, vlug, , stuks, precies] = w;
    this.klank(wat);
    this.beeld?.deed(wat);
    if (wat === 'weeg') {
      op.missie('slagerswinkel');
      const over = (q - wil[1]) / wil[1];
      op.melding(
        over < -0.1
          ? t('Dat is te weinig. Er moet nog iets bij.')
          : over > 0.1
            ? t('Mag het ietsje meer zijn?')
            : t('★ Precies goed!'),
        3200,
      );
    } else if (wat === 'reken') {
      const geld = op.loon(stuks, vlug, precies, !K.vuil);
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
