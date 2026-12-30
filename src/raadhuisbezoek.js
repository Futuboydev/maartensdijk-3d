// Het oude raadhuis in en uit lopen en een bruidspaar trouwen: knoopt raadhuis.js, het beeld, het geluid en de knop aan elkaar.
import { t } from './taal.js';
import { Raadhuis } from './raadhuis.js';
import { Raadhuisbeeld } from './raadhuisbeeld.js';
import { laadModel } from './voertuig.js';

const KNOP = {
    keten: () => t('Doe de ambtsketen om'),
    bel: () => t('Luid de bel'),
    stil: () => t('Sla met de hamer'),
    ja: () => t('Vraag het ja-woord'),
    ja2: () => t('Vraag het de ander ook'),
    ringen: () => t('Laat ze de ringen geven'),
    raap: () => t('Raap de ring op'),
    hamer: () => t('Sla met de hamer'),
    akte: () => t('Laat ze de akte tekenen'),
  },
  SLEUTEL = 'md_bruidsparen';

export class Raadhuisbezoek {
  /** op = { melding(tekst, ms), deur(plek, binnen), fietsWeg(), knop: element, vrij() } */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    this.K = new Raadhuis();
    this.wacht = 0;
    try {
      this.sleutel = op.bewaar?.sandbox ? SLEUTEL.replace('md_', 'md_sandbox_') : SLEUTEL;
      this.K.keer = Math.max(0, Math.floor(Number(localStorage.getItem(this.sleutel)) || 0));
    } catch {}
  }
  get binnen() {
    return this.K.binnen;
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, G, op } = this;
    if (!op.vrij()) return false;
    const wat = K.doe(S);
    if (!wat) return false;
    G.raadhuis?.(wat);
    const zeg = {
      keten: t('Die staat je goed! Trek nu aan het koord van de bel, aan de andere kant.'),
      bel: t('Daar komt het bruidspaar. Ga maar vast achter de tafel staan.'),
      stil: t('Stilte in de zaal!'),
      valt: t('Oeps! De ring valt en rolt weg!'),
      raap: t('Gevonden! Snel terug naar de tafel.'),
    }[wat];
    if (zeg) op.melding(zeg, 4200);
    this.knopBij();
    return true;
  }
  async haal() {
    if (this.haalt) return;
    this.haalt = true;
    try {
      this.beeld ||= new Raadhuisbeeld(this.M, await laadModel(this.M.L, 'speler'), this.K);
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
    this.beeld.tik(0.01, [1.2, 0]);
    op.deur(K.bijDeur(true), true);
    this.G.deur?.();
    op.melding(
      t('De raadzaal. Vandaag trouw jij een bruidspaar! De ambtsketen ligt op de kast, rechts achterin.'),
      6500,
    );
  }
  /** meteen naar buiten, zonder verplaatsen: ook als je via de kaart weggaat */
  uit() {
    if (!this.K.binnen) return;
    this.K.binnen = false;
    this.K.begin();
    this.M.zaal = this.S.zaal = null;
    this.M.belVers = true;
    this.op.knop.hidden = true;
  }
  naarBuiten() {
    if (!this.K.binnen) return;
    this.uit();
    this.op.deur(this.K.bijDeur(false), false);
    this.G.deur?.();
  }
  tik(dt) {
    const { K, S, G, op } = this;
    if (this.kapot || (!K.binnen && !op.vrij())) return;
    if (!K.binnen && K.dichtbij(S.x, S.z)) {
      this.haal();
      if (!this.gezien) {
        this.gezien = true;
        op.melding(t('Het oude raadhuis. Loop door de groene deur naar binnen.'), 4200);
      }
    }
    for (const w of K.tik(dt, S)) {
      if (w === 'in') {
        // het beeld wordt al opgehaald als je aan komt lopen
        if (this.beeld) this.in();
        break;
      }
      if (w === 'uit') return this.naarBuiten();
      this.gebeurt(w);
    }
    if (!K.binnen) return;
    // applaus zolang de gasten klappen
    const klapt = (K.bezig === 'hamer' && K.t > 0.9) || K.fase === 'weg';
    if (klapt && (this.wacht -= dt) < 0) {
      this.wacht = 0.09;
      G.raadhuis?.('klap');
    }
    this.beeld.tik(dt, K.plek(S));
    this.knopBij();
  }
  gebeurt(w) {
    const { K, G, op } = this,
      n = K.keer;
    if (w === 'staan') op.melding(t('Lieve mensen, welkom! Vraag nu het ja-woord.'), 3600);
    else if (w === 'zegja') {
      G.raadhuis?.('ja');
      op.melding(
        K.bezig === 'ja' ? t('Ja! Heel graag zelfs.') : [t('Ja, ik wil!'), t('Eh... ja! Natuurlijk ja!')][n % 2],
        2400,
      );
    } else if (w === 'zoek') op.melding(t('Waar is de ring? Volg de blikken van de gasten.'), 5200);
    else if (w === 'weg') {
      op.melding(
        n === 1
          ? t('Je eerste bruidspaar is getrouwd. Luid de bel voor het volgende paar.')
          : t('Je hebt nu {0} bruidsparen getrouwd. Luid de bel voor het volgende paar.', n),
        5200,
      );
    } else if (w[1] === 'ja2') op.melding(t('Dat is twee keer ja. Nu de ringen!'), 3000);
    else if (w[1] === 'ringen') op.melding(t('De ringen zitten. Sla met de hamer, dan is het echt.'), 3600);
    else if (w[1] === 'hamer') op.melding(t('Getrouwd! Nu nog de akte tekenen.'), 3600);
    else if (w[1] === 'akte') {
      G.raadhuis?.('feest');
      op.melding(t('Gefeliciteerd! Leve het bruidspaar!'), 4200);
      try {
        localStorage.setItem(this.sleutel, String(n));
      } catch {}
    }
  }
  knopBij() {
    const { K, S, op } = this,
      wat = op.vrij() ? K.kan(S) : null;
    if (op.knop.hidden !== !wat) op.knop.hidden = !wat;
    if (wat && this.wat !== wat) op.knop.firstElementChild.textContent = KNOP[wat]();
    this.wat = wat;
  }
}
