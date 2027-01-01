// De melkstal in en uit lopen en de koeien melken: knoopt stal.js, het beeld, het geluid en de knop aan elkaar.
import { getal, t } from './taal.js';
import { DEUR, KOEIEN, naarDorp, naarStal, plekL, Stal, VLUG } from './stal.js';
import { Stalbeeld } from './stalbeeld.js';

const KNOP = {
    was: () => t('Maak het uier schoon'),
    melk: () => t('Hang het melkstel eraan'),
    tap: () => t('Tap een glas melk'),
    opnieuw: () => t('Nieuwe melkronde'),
  },
  ZIN = {
    was: () => t('Loop de put in en maak een uier schoon, bij de rode lamp.'),
    melk: () => t('Hang het melkstel eraan, bij de oranje lamp.'),
    wacht: () => t('Wacht tot de melk eruit is.'),
    klaar: () => t('Klaar! Kies je volgende missie.'),
  },
  SLEUTEL = 'md_melkstal';

export class Stalbezoek {
  /** op = { melding(tekst, ms), deur(plek, binnen), fietsWeg(), knop: element, vrij(), missie(id), loon(sterren) } */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    this.K = new Stal();
    this.klok = 0;
    this.boe = 6;
    try {
      this.sleutel = op.bewaar?.sandbox ? SLEUTEL.replace('md_', 'md_sandbox_') : SLEUTEL;
      this.K.best = Math.max(0, Number(localStorage.getItem(this.sleutel)) || 0);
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
    G.stal?.(wat);
    if (wat === 'was' && this.K.klaar + this.K.liter === 0) op.missie('melken');
    if (wat === 'was' && !this.uitleg) {
      this.uitleg = true;
      op.melding(t('Schoon! De lamp wordt oranje: hang nu het melkstel eraan.'), 4200);
    } else if (wat === 'tap') op.melding(t('Vers uit de tank. Je hebt nu een melksnor.'), 3200);
    else if (wat === 'opnieuw') op.melding(t('De koeien staan weer klaar.'), 2600);
    this.knopBij();
    return true;
  }
  in() {
    const { K, M, S, op } = this;
    try {
      this.beeld ||= new Stalbeeld(M, K);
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
    op.melding(
      t('De melkstal. Loop de put in en melk alle {0} koeien. Een rode lamp betekent: eerst schoonmaken.', KOEIEN),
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
    for (const w of K.tik(dt, S)) {
      if (w === 'in') this.in();
      else if (w === 'uit') return this.naarBuiten();
      else if (w === 'hek') G.stal?.('hek');
      else if (w[0] === 'trap') {
        G.stal?.('trap');
        op.melding(t('Ze trapt het melkstel eraf! Hang het er weer aan.'), 2800);
      } else if (w[0] === 'leeg') {
        G.stal?.('leeg');
        const n = KOEIEN - K.klaar;
        if (n) op.melding(n === 1 ? t('Nog een koe.') : t('Nog {0} koeien.', n), 1500);
      } else if (w[0] === 'klaar') this.klaar(w[1], w[2], w[3]);
    }
    if (!K.binnen) {
      if (!this.gezien && K.dichtbij(S.x, S.z) && !op.buiten()) {
        this.gezien = true;
        op.melding(t('Loop door de grote groene deuren de melkstal in.'), 4200);
      }
      return;
    }
    // het tikken van de melkmachine, en af en toe een koe
    this.klok += dt;
    if (this.klok > 0.5) {
      this.klok = 0;
      if (K.koeien.some((k) => k.staat === 'melkt')) G.stal?.((this.maat = !this.maat) ? 'tik' : 'tak');
    }
    if ((this.boe -= dt) < 0) {
      this.boe = 10 + Math.random() * 15;
      G.loei?.();
    }
    this.beeld.tik(dt);
    this.knopBij();
  }
  klaar(tijd, liter, record) {
    this.G.stal?.('klaar');
    const s = getal(tijd, 1);
    const geld = this.op.loon(3 - VLUG.filter((q) => tijd > q).length);
    this.op.melding(
      (record
        ? t('Alle koeien gemolken: {0} liter in {1} seconden. Je snelste tijd!', liter, s)
        : t('Alle koeien gemolken: {0} liter in {1} seconden. Goed gedaan!', liter, s)) +
        (geld ? ' ' + t('Je verdient {0}.', '€' + geld) : ''),
      6500,
    );
    if (!record) return;
    try {
      localStorage.setItem(this.sleutel, String(tijd));
    } catch {}
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K, S } = this;
    if (!K.binnen) return { zin: t('Ga naar de melkstal.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [zin, k] = K.taak(naarStal(S.x, S.z)[0]),
      [x, z] = k ? naarDorp(plekL(k.i), k.kant * 0.9) : [];
    return { zin: ZIN[zin](), naar: k ? { x, z } : null, dichtbij: true, stap: [K.klaar, KOEIEN] };
  }
  knopBij() {
    const { K, S, op } = this,
      wat = op.vrij() ? K.kan(S) : null;
    if (op.knop.hidden !== !wat) op.knop.hidden = !wat;
    if (wat && this.wat !== wat) op.knop.firstElementChild.textContent = KNOP[wat]();
    this.wat = wat;
  }
}
