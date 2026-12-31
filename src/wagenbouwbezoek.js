// De wagenbouw in en uit lopen en er werken: knoopt wagenbouw.js, het beeld, het geluid en de knop aan elkaar.
import { EIGEN } from './bakwagen.js';
import { t } from './taal.js';
import { laadModel } from './voertuig.js';
import { DEUR, naarDorp, Wagenbouw } from './wagenbouw.js';
import { Wagenbouwerf } from './wagenbouwerf.js';
import { kleurnaam, opbouwnaam, Wagenbouwbeeld } from './wagenbouwbeeld.js';

const KNOP = {
    begin: () => t('Bekijk de opdracht'),
    water: () => t('Pak de hogedrukspuit'),
    verf: () => t('Pak de verfspuit'),
    aan: (W) => (W.hand === 'verf' ? t('Verf aan') : t('Water aan')),
    uit: (W) => (W.hand === 'verf' ? t('Verf uit') : t('Water uit')),
    los: () => t('Draai de bout los'),
    vast: () => t('Draai de bout vast'),
    af: () => t('Til eraf met de kraan'),
    pak: () => t('Hang aan de kraan'),
    zak: () => t('Laat zakken'),
    rijd: () => t('Rijd hem naar buiten'),
  },
  ZIN = {
    wacht: () => t('Loop naar het bureau en bekijk de opdracht.'),
    wassen: (W) => (W.hand ? t('Spuit alle modder van de wagen.') : t('Pak de hogedrukspuit achter in de hal.')),
    los: () => t('Draai de vier bouten van de oude opbouw los.'),
    af: () => t('Til de oude opbouw eraf met de kraan.'),
    kies: (W) => t('Ga naar {0} en hang die aan de kraan.', opbouwnaam(W.wil)),
    mik: () => t('Laat hem zakken als hij recht boven de wagen hangt.'),
    vast: () => t('Draai de vier bouten vast.'),
    verf: (W) =>
      W.hand
        ? t('Spuit de cabine helemaal in de kleur {0}.', kleurnaam(W.kleur))
        : t('Pak de verfspuit bij de verfkast.'),
    klaar: () => t('Klaar! Rijd de wagen naar buiten.'),
  };

export class Wagenbouwbezoek {
  /** op = { melding(tekst, ms), deur(plek, binnen), fietsWeg(), knop, vrij(), missie(id), loon(sterren, soort), rijd(plek),
   * mist() = de opbouw die je nog nodig hebt, houd(opbouw, kleur) = deze wagen is van jou, geeft of hij nieuw is } */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    this.K = new Wagenbouw(Math.random, op.mist);
    this.erf = new Wagenbouwerf(M);
    M.leven.push(this.erf);
    this.klok = 0;
  }
  get binnen() {
    return this.K.binnen;
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar de wagenbouw in Groenekan.'), naar: { x: DEUR.x, z: DEUR.z } };
    const d = K.kraan.werk.length ? null : K.doel,
      [x, z] = d ? naarDorp(...d) : [],
      spuit = K.hand && (K.fase === 'wassen' || K.fase === 'verf');
    return {
      zin: K.kraan.werk.length ? t('De kraan is bezig.') : ZIN[K.fase](K),
      naar: d && !spuit ? { x, z } : null,
      dichtbij: true,
      stap: spuit ? [Math.round(100 - 100 * K.rest), 100] : null,
    };
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, G, op } = this;
    if (!op.vrij()) return false;
    const w = K.doe(S.x, S.z);
    if (!w) return false;
    const [wat, stap] = w;
    G.wagenbouw?.(wat);
    if (wat === 'begin') op.missie('wagen');
    else if (wat === 'fout') op.melding(t('Dat is {0}. De klant wil {1}.', opbouwnaam(stap), opbouwnaam(K.wil)), 3200);
    else if (wat === 'mis') op.melding(t('Net ernaast. Wacht tot hij recht boven de wagen hangt.'), 2600);
    else if (wat === 'water' || wat === 'verf') op.melding(ZIN[K.fase](K), 3200);
    else if (wat === 'rijd') return (this.wegrijden(), true);
    if (Array.isArray(stap)) this.gebeurd(stap);
    this.knopBij();
    return true;
  }
  gebeurd([wat, x]) {
    const { K, op, G } = this;
    if (wat === 'stap') op.melding(ZIN[x](K), 4200);
    else if (wat === 'klaar') {
      G.wagenbouw?.('klaar');
      const geld = op.loon(x, K.soort),
        jouw = K.soort !== 'wassen';
      if (jouw) op.houd(K.opbouw, K.kleur);
      op.melding(
        '★'.repeat(x) +
          ' ' +
          t('De wagen is klaar!') +
          (geld ? ' ' + t('Je verdient {0}.', '€' + geld) : '') +
          (jouw ? ' ' + t('Hij is van jou.') : ''),
        5500,
      );
    }
  }
  /** de wagen die je maakte staat buiten voor de deur, met jou erin */
  async wegrijden() {
    const { K, op } = this;
    if (this.weg) return;
    this.weg = true;
    Object.assign(EIGEN, {
      opbouw: K.opbouw,
      kleur: K.soort === 'wassen' ? K.van : K.kleur,
      klant: K.soort === 'wassen',
    });
    this.naarBuiten();
    try {
      const [x, z] = naarDorp(-7.5, 0);
      await op.rijd([x, z, Math.atan2(DEUR.u[0], DEUR.u[1])]);
      K.nieuw();
    } finally {
      this.weg = false;
    }
  }
  in() {
    const { K, M, S, op } = this;
    if (!this.model) {
      // het model wordt opgehaald als je in de buurt komt; is het er nog niet, dan loop je zo naar binnen
      this.haal();
      return;
    }
    try {
      this.beeld ||= new Wagenbouwbeeld(M, K, this.model, S);
    } catch (e) {
      // lukt de binnenkant niet, dan blijft de deur gewoon dicht
      console.error(e);
      this.kapot = true;
      return;
    }
    if (S.fiets) op.fietsWeg();
    K.binnen = true;
    M.zaal = this.beeld;
    S.zaal = K.vast;
    this.beeld.tik(0.01);
    op.deur(K.bijDeur(true), true);
    op.melding(ZIN[K.fase](K), 5000);
  }
  haal() {
    return (this.bezig ||= laadModel(this.M.L, 'bakwagen').then(
      (m) => {
        this.erf.zetWagens(m);
        return (this.model = m);
      },
      (e) => {
        console.error(e);
        setTimeout(() => (this.bezig = null), 5000);
      },
    ));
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
  }
  tik(dt) {
    const { K, S, G, op } = this;
    if (this.kapot || this.weg || (!K.binnen && !op.vrij())) return;
    if (this.erf.dichtbij) this.haal();
    for (const w of K.tik(dt, {
      x: S.x,
      z: S.z,
      vx: S.vx,
      vz: S.vz,
      kijk: S.kijk,
      hoogte: S.hoogte,
      y: S.oog ?? 1.64,
    })) {
      if (w === 'in') this.in();
      else if (w === 'uit') return this.naarBuiten();
      else if (w[0] === 'stap' || w[0] === 'klaar') this.gebeurd(w);
      else G.wagenbouw?.(w[0]);
    }
    if (!K.binnen) {
      if (!this.gezien && K.dichtbij(S.x, S.z)) {
        this.gezien = true;
        op.melding(t('De wagenbouw. Loop door de open roldeur naar binnen.'), 4200);
      }
      return;
    }
    // water, verf en de kraan klinken in korte stukjes
    this.klok += dt;
    if (this.klok > 0.2) {
      this.klok = 0;
      if (K.aan) G.wagenbouw?.(K.hand === 'verf' ? '_verft' : '_spuit');
      if (K.kraan.werk.length) G.wagenbouw?.('_kraan');
    }
    this.beeld.tik(dt);
    this.knopBij();
  }
  knopBij() {
    const { K, S, op } = this,
      wat = op.vrij() ? K.kan(S.x, S.z) : null,
      sleutel = wat && wat + K.hand;
    if (op.knop.hidden !== !wat) op.knop.hidden = !wat;
    if (wat && this.wat !== sleutel) op.knop.firstElementChild.textContent = KNOP[wat](K);
    this.wat = sleutel;
  }
}
