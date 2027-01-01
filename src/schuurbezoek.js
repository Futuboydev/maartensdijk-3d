// De groene schuur in en uit lopen, de koeien voeren en de rest: knoopt schuur.js, het beeld, het geluid en de knop aan elkaar.
import { t } from './taal.js';
import { achterHek, naarDorp, naarSchuur, DEUR, Schuur } from './schuur.js';
import { Stalwerk } from './stalwerk.js';
import { Schuurbeeld } from './schuurbeeld.js';
import { Schuurhalbeeld } from './schuurhalbeeld.js';

const KNOP = {
  voer: () => t('Geef hooi'),
  aai: () => t('Aai de koe'),
  radio: () => t('Radio'),
  poes: () => t('Aai de poes'),
  schep: () => t('Schep de mest op'),
  pak: () => t('Pak een arm vol stro'),
  strooi: () => t('Strooi het stro'),
  water: () => t('Vul de drinkbak'),
  borstel: () => t('Borstel de koe'),
};
/** wat er op het kaartje van de missie staat */
const ZIN = {
  schep: () => t('Loop achterin door het poortje en schep de mest op.'),
  pak: () => t('Alle mest is weg. Pak stro van het pak achterin.'),
  strooi: () => t('Strooi het stro achter de koeien.'),
  voer: () => t('Geef de koeien hooi bij het voerhek.'),
  water: () => t('Loop achterin door het poortje en vul de drinkbak.'),
  loopt: () => t('De bak loopt vol. Blijf even staan.'),
  borstel: () => t('Borstel alle koeien schoon.'),
  klaar: () => t('Klaar! Kies je volgende missie.'),
};

export class Schuurbezoek {
  /** op = { melding(tekst, ms), deur(plek, binnen), fietsWeg(), knop: element, vrij(), balen, missie(id), loon(id, sterren) } */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    this.K = new Schuur();
    this.boe = 4;
  }
  /** de gevel open en de binnenkant erachter; lukt dit niet, dan blijft de schuur van buiten dicht zoals hij in de wereld staat */
  async laad() {
    this.hal = await Schuurhalbeeld.laad(this.M, this.K, this.op.balen());
  }
  get binnen() {
    return this.K.binnen;
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, G, op } = this;
    if (!op.vrij()) return false;
    const wat = K.doe(S.x, S.z);
    if (!wat) return false;
    if (wat in ZIN && wat !== 'voer') {
      G.stal?.(wat);
      const id = Stalwerk.hoort(wat);
      if (this.volgt !== id) op.missie((this.volgt = id));
    } else if (wat === 'voer') G.hooi?.();
    else if (wat === 'aai') {
      G.loei?.();
      op.melding(t('Ze vindt het prima. Je hand ruikt nu wel naar koe.'), 3000);
    } else if (wat === 'poes') {
      G.spin?.();
      op.melding(t('Prrrr. De baas van de schuur keurt je goed.'), 3200);
    } else {
      G.radio?.(K.radio);
      op.melding(K.radio ? t('De koeien houden van een walsje.') : t('Radio uit.'), 2400);
    }
    this.knopBij();
    return true;
  }
  in() {
    const { K, M, S, op } = this;
    try {
      this.beeld ||= new Schuurbeeld(M, K, op.balen());
      this.beeld.balenAan(op.balen());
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
    this.G.deur?.();
    const n = op.balen()?.binnen || 0;
    op.melding(
      n
        ? t('De schuur van binnen. Je eigen balen liggen vooraan: {0}.', n)
        : t('De schuur van binnen. De koeien hebben trek in hooi.'),
      4200,
    );
  }
  /** meteen naar buiten, zonder verplaatsen: ook als je via de kaart weggaat */
  uit() {
    if (!this.K.binnen) return;
    this.K.binnen = false;
    this.K.werk.begin();
    this.volgt = this.K.werk.eerst = null;
    if (this.K.radio) this.G.radio?.((this.K.radio = false));
    this.M.zaal = this.S.zaal = null;
    this.M.belVers = true;
    this.op.knop.hidden = true;
  }
  naarBuiten() {
    if (!this.K.binnen) return;
    this.uit();
    this.op.deur(this.K.bijDeur(false), false);
  }
  voertuigen() {
    const w = this.op.balen()?.wagen;
    return [...this.M.vloot, ...(w?.zichtbaar ? [w] : [])];
  }
  tik(dt) {
    const { K, S, G, op } = this;
    // de balen komen als laatste van het dorp; dan kan de gevel open
    if (!this.gehaald && op.balen()) {
      this.gehaald = true;
      this.laad().catch((e) => console.warn('de groene schuur blijft dicht', e));
    }
    if (this.kapot || (!K.binnen && !op.vrij())) return;
    // staat er een trekker of wagen in de schuur, dan blijf je in het dorp: je loopt er gewoon omheen
    if (!K.binnen && this.hal?.bezet(this.voertuigen())) return;
    const wat = K.tik(dt, S);
    if (wat === 'in') this.in();
    else if (wat === 'uit') return this.naarBuiten();
    else if (wat === 'gevoerd') op.melding(t('Aanvallen! Dit gaat er wel in.'), 2600);
    if (!K.binnen) {
      if (!this.gezien && K.dichtbij(S.x, S.z)) {
        this.gezien = true;
        op.melding(t('Loop door de grote open deur de schuur in.'), 4200);
      }
      return;
    }
    this.beeld.tik(dt);
    this.werk(dt);
    if ((this.boe -= dt) < 0) {
      this.boe = 9 + Math.random() * 14;
      G.loei?.();
    }
    this.knopBij();
  }
  /** mesten, strooien, borstelen en drinken geven */
  werk(dt) {
    const { K, S, G, op } = this,
      { werk } = K;
    for (const [wat, n] of werk.tik(dt, ...naarSchuur(S.x, S.z))) {
      if (wat === 'mestweg') {
        if (!werk.mestOver) op.melding(t('Alle mest is weg. Pak nu stro van het pak achterin.'), 3600);
      } else if (wat === 'schoon') {
        const over = K.koeien.filter((k) => k.vies).length;
        K.koeien[n].aai = 2;
        if (over)
          op.melding(over === 1 ? t('Ze glimt weer. Nog een koe.') : t('Ze glimt weer. Nog {0} koeien.', over), 2000);
      } else if (wat === 'vol') op.melding(t('De drinkbak is vol.'), 2000);
      else {
        G.stal?.('klaar');
        const geld = op.loon(wat, n);
        op.melding(
          (wat === 'uitmesten' ? t('De stal is schoon!') : t('De koeien zijn schoon, gevoerd en hebben water!')) +
            ' ' +
            '★'.repeat(n) +
            (geld ? ' ' + t('Je verdient {0}.', '€' + geld) : ''),
          6000,
        );
      }
    }
    // het geluid van de borstel en het water loopt door zolang je bezig bent
    if (werk.bezig && (this.ruis = (this.ruis || 0) - dt) <= 0) {
      this.ruis = 0.55;
      if (werk.bezig.wat !== 'schep') G.stal?.(werk.bezig.wat);
    }
  }
  /** voor het kaartje van de missie */
  stap(id) {
    const { K, S } = this;
    K.werk.eerst = id;
    if (!K.binnen) return { zin: t('Ga naar de groene schuur.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [l, r] = naarSchuur(S.x, S.z),
      [zin, plek] = K.werk.taak(id, l, r);
    let naar = plek;
    // de weg naar de koeien gaat door het poortje achterin
    if (plek && achterHek(...plek) !== achterHek(l, r) && !(l > 18.2 && r < -4.9))
      naar = l < 18.6 && r > -2.7 ? [19.3, -1.4] : [19.2, -5.9];
    const [x, z] = naar ? naarDorp(...naar) : [];
    return { zin: ZIN[zin](), naar: naar ? { x, z } : null, dichtbij: true, stap: K.werk.stand(id) };
  }
  knopBij() {
    const { K, S, op } = this,
      wat = op.vrij() ? K.kan(S.x, S.z) : null;
    if (op.knop.hidden !== !wat) op.knop.hidden = !wat;
    if (wat && this.wat !== wat) op.knop.firstElementChild.textContent = KNOP[wat]();
    this.wat = wat;
  }
}
