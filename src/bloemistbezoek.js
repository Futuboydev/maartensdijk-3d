// De bloemenwinkel in en uit lopen en er boeketten binden: knoopt bloemist.js, het beeld, het geluid en de knop aan elkaar.
import { Bloemist, DEUR, naarDorp } from './bloemist.js';
import { Bloemistbeeld } from './bloemistbeeld.js';
import { t } from './taal.js';
import { Winkelbezoek } from './winkelbezoek.js';

const EEN = [
    () => t('een roos'),
    () => t('een tulp'),
    () => t('een zonnebloem'),
    () => t('een gerbera'),
    () => t('een ridderspoor'),
    () => t('een margriet'),
    () => t('een tak eucalyptus'),
  ],
  VEEL = [
    () => t('rozen'),
    () => t('tulpen'),
    () => t('zonnebloemen'),
    () => t('gerbera’s'),
    () => t('ridderspoor'),
    () => t('margrieten'),
    () => t('eucalyptus'),
  ],
  KNOP = {
    pak: (i) => t('Pak {0}', EEN[i]()),
    terug: (i) => t('Zet {0} terug', EEN[i]()),
    haal: (i) => t('Haal {0} uit de koeling', VEEL[i]()),
    vul: () => t('Vul de emmer'),
    leg: () => t('Leg het boeket neer'),
    snij: () => t('Snijd de stelen'),
    bind: () => t('Bind er touw om'),
    papier: () => t('Pak het in papier'),
    neem: () => t('Neem het boeket'),
    geef: () => t('Geef het boeket'),
  },
  ZIN = {
    wacht: () => t('Alle emmers zijn vol. Wacht op een klant.'),
    pak: (i) => t('Pak {0} uit de emmer.', EEN[i]()),
    terug: (i) => t('Dat is er een te veel. Zet {0} terug.', EEN[i]()),
    haal: (i) => t('Haal achterin {0} uit de koeling.', VEEL[i]()),
    vul: (i) => t('Zet de {0} in hun emmer.', VEEL[i]()),
    weg: () => t('Er is te weinig. Leg het boeket even op tafel.'),
    leg: () => t('Het boeket klopt! Leg het op de bindtafel.'),
    verder: () => t('Er moet nog iets bij. Neem het boeket van tafel.'),
    snij: () => t('Snijd de stelen gelijk.'),
    bind: () => t('Bind er touw om.'),
    papier: () => t('Pak het boeket in papier.'),
    neem: () => t('Klaar! Neem het boeket mee.'),
    geef: () => t('Geef het boeket bij de kassa.'),
  };
/** wat een klant wil, als zin */
function vraag(lijst) {
  const w = lijst.flatMap((n, i) =>
      n ? [n === 1 ? EEN[i]() : i === 6 ? t('{0} takken eucalyptus', n) : `${n} ${VEEL[i]()}`] : [],
    ),
    laatste = w.pop();
  return w.length ? t('{0} en {1}', w.join(', '), laatste) : laatste;
}

export class Bloemistbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new Bloemist(), Bloemistbeeld, KNOP);
  }
  get welkom() {
    return t('Jij bent de bloemist. Maak het boeket precies zoals de klant het vraagt.');
  }
  get buiten() {
    return t('De bloemenwinkel. Loop door de deur naar binnen.');
  }
  klank(wat) {
    this.G.bloemist?.(wat);
  }
  gebeurt(w) {
    if (w === 'vraag') this.op.melding(t('Goedemorgen! Een boeket met {0}, graag.', vraag(this.K.klant.lijst)), 6500);
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar de bloemenwinkel aan de Dorpsweg.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [zin, plek, soort, stap] = K.taak,
      [x, z] = plek ? naarDorp(plek[0], plek[1]) : [];
    return { zin: ZIN[zin](soort), naar: plek ? { x, z } : null, dichtbij: true, stap: stap ?? null };
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, op } = this;
    if (!op.vrij()) return false;
    const w = K.doe(S.x, S.z);
    if (!w) return false;
    const [wat, q, vlug] = w;
    this.klank(wat);
    if (wat === 'geef') {
      const geld = op.loon(q, vlug);
      op.melding(
        (vlug ? t('Wat mooi, en zo vlug!') : t('Wat een mooi boeket, dank je wel!')) +
          (geld ? ' ' + t('Je verdient {0}.', '€' + geld) : ''),
        4200,
      );
    } else if (wat === 'pak') op.missie('bloemist');
    this.knopBij();
    return true;
  }
}
