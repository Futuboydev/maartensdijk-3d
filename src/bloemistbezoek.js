// De bloemenwinkel in en uit lopen en er boeketten binden: knoopt bloemist.js, het beeld, het geluid en de knop aan elkaar.
import { Bloemist, DEUR, naarDorp } from './bloemist.js';
import { Bloemistbeeld } from './bloemistbeeld.js';
import { t } from './taal.js';
import { laadModel } from './voertuig.js';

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

export class Bloemistbezoek {
  /** op = { melding(tekst, ms), deur(plek, binnen), fietsWeg(), knop, vrij(), missie(id), loon(stuks, vlug) } */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    this.K = new Bloemist();
  }
  get binnen() {
    return this.K.binnen;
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
    const { K, S, G, op } = this;
    if (!op.vrij()) return false;
    const w = K.doe(S.x, S.z);
    if (!w) return false;
    const [wat, q, vlug] = w;
    G.bloemist?.(wat);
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
  haal() {
    return (this.model ||= this.maak());
  }
  async maak() {
    try {
      this.beeld = new Bloemistbeeld(this.M, await laadModel(this.M.L, 'speler'), this.K, this.S);
    } catch (e) {
      // lukt de binnenkant niet, dan blijft de deur gewoon dicht
      console.error(e);
      this.kapot = true;
    }
  }
  in() {
    const { K, M, S, op } = this;
    if (S.fiets) op.fietsWeg();
    K.binnen = true;
    M.zaal = this.beeld;
    S.zaal = K.vast;
    this.beeld.tik(0.01, [0.95, 0]);
    op.deur(K.bijDeur(true), true);
    this.G.bloemist?.('bel');
    op.melding(t('Jij bent de bloemist. Maak het boeket precies zoals de klant het vraagt.'), 6500);
  }
  /** meteen naar buiten, zonder verplaatsen: ook als je via de kaart weggaat */
  uit() {
    if (!this.K.binnen) return;
    this.K.stop();
    this.M.zaal = this.S.zaal = null;
    this.M.belVers = true;
    this.op.knop.hidden = true;
  }
  naarBuiten() {
    if (!this.K.binnen) return;
    this.uit();
    this.op.deur(this.K.bijDeur(false), false);
    this.G.bloemist?.('bel');
  }
  tik(dt) {
    const { K, S, G, op } = this;
    if (this.kapot || (!K.binnen && !op.vrij())) return;
    if (!K.binnen && K.dichtbij(S.x, S.z)) {
      this.haal();
      if (!this.gezien) {
        this.gezien = true;
        op.melding(t('De bloemenwinkel. Loop door de deur naar binnen.'), 4200);
      }
    }
    for (const w of K.tik(dt, S)) {
      if (w === 'in') {
        // het beeld wordt al gemaakt als je aan komt lopen
        if (this.beeld) this.in();
        break;
      }
      if (w === 'uit') return this.naarBuiten();
      G.bloemist?.(w);
      if (w === 'vraag') op.melding(t('Goedemorgen! Een boeket met {0}, graag.', vraag(K.klant.lijst)), 6500);
    }
    if (!K.binnen) return;
    this.beeld.tik(dt, K.plek(S));
    this.knopBij();
  }
  knopBij() {
    const { K, S, op } = this,
      wat = op.vrij() ? K.kan(S.x, S.z) : null,
      zin = wat && KNOP[wat[0]](wat[1]);
    if (op.knop.hidden !== !wat) op.knop.hidden = !wat;
    if (wat && this.wat !== zin) op.knop.firstElementChild.textContent = zin;
    this.wat = zin;
  }
}
