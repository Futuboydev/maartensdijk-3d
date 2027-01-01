// Het pannenkoekenhuis in en uit lopen en er werken: knoopt pannenkoek.js, het beeld, het geluid en de knop aan elkaar.
import { NAAM, Panbeeld } from './panbeeld.js';
import { DEUR, GOED, naarDorp, Pannenkoekenhuis, VANG, ZWART } from './pannenkoek.js';
import { t } from './taal.js';
import { Winkelbezoek } from './winkelbezoek.js';

const KNOP = {
    klop: () => t('Klop het beslag'),
    giet: () => t('Giet beslag in de pan'),
    beleg: (q) => t('Doe erin: {0}', NAAM[q]()),
    gooi: (_, { koek: { gaar } }) =>
      gaar[0] < GOED[0]
        ? t('Gooi om: nog bleek')
        : gaar[0] < GOED[1]
          ? t('Gooi om: goudbruin')
          : gaar[0] < ZWART
            ? t('Gooi om: te donker')
            : t('Gooi om: verbrand!'),
    vang: (_, { koek }) => (koek.lucht < VANG ? t('Wacht...') : t('Vang hem!')),
    haal: (_, { koek: { gaar } }) =>
      gaar[1] < GOED[0]
        ? t('Op een bord: nog bleek')
        : gaar[1] < GOED[1]
          ? t('Op een bord: goudbruin')
          : gaar[1] < ZWART
            ? t('Op een bord: te donker')
            : t('Op een bord: verbrand!'),
    top: (q) => t('Doe erop: {0}', NAAM[q]()),
    breng: () => t('Zet de pannenkoek neer'),
    reken: () => t('Reken af'),
    ruim: () => t('Ruim het bord op'),
  },
  ZIN = {
    wacht: () => t('Alles is klaar. Wacht op een gast.'),
    eet: () => t('De gast eet. Kom zo afrekenen.'),
    klop: () => t('Klop het beslag in de blauwe kom.'),
    giet: () => t('Giet het beslag in de pan.'),
    beleg: (q) => t('Doe er {0} in zolang hij bakt.', NAAM[q]()),
    bakt: () => t('Hij bakt. Wacht tot hij goudbruin is.'),
    gooi: () => t('Gooi de pannenkoek om!'),
    vang: () => t('Vang hem als hij naar beneden komt!'),
    haal: () => t('Leg de pannenkoek op een bord!'),
    top: (q) => t('Doe er {0} op, bij de toonbank.', NAAM[q]()),
    breng: () => t('Breng de pannenkoek naar de gast.'),
    reken: () => t('De gast is klaar. Reken af aan tafel.'),
    ruim: () => t('Ruim het lege bord op.'),
  };

export class Panbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new Pannenkoekenhuis(), Panbeeld, KNOP);
  }
  get welkom() {
    return t('Jij bakt hier de pannenkoeken. De keuken is achterin.');
  }
  get buiten() {
    return t('Het pannenkoekenhuis. Loop door de deur naar binnen.');
  }
  klank(wat) {
    this.G.pannenkoek?.(wat);
  }
  gebeurt(w) {
    const { op, K } = this;
    if (w === 'vraag') {
      const { beleg, top } = K.klant,
        q = beleg.map((b) => NAAM[b]());
      op.melding(t('Hallo! Mag ik een pannenkoek met {0}?', t('{0} en {1}', q.join(', '), NAAM[top]())), 7000);
    } else if (w === 'gaar')
      op.melding(K.koek.kant ? t('Goudbruin! Haal hem eruit.') : t('Goudbruin! Gooi hem om.'), 3000);
    else if (w === 'donker') op.melding(t('De pannenkoek wordt te donker!'), 3000);
    else if (w === 'plof') op.melding(t('Plof! Hij ligt scheef in de pan.'), 3000);
    else if (w === 'op') op.melding(t('Dat was lekker! Mag ik afrekenen?'), 4200);
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar het pannenkoekenhuis bij de Dorpsweg.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [zin, plek, soort] = K.taak,
      [x, z] = plek ? naarDorp(plek[0], plek[1]) : [];
    return { zin: ZIN[zin](soort), naar: plek ? { x, z } : null, dichtbij: true };
  }
  tik(dt) {
    super.tik(dt);
    const { K } = this;
    if (!K.binnen || (this.sis = (this.sis ?? 1) - dt) > 0) return;
    // de haard knettert, en wat in de pan ligt sist
    const bakt = K.koek?.plek === 'pan' && !K.koek.lucht;
    this.sis = bakt ? 0.16 : 0.4 + 1.1 * Math.random();
    this.klank(bakt ? 'sis' : 'vuur');
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, op } = this;
    if (!op.vrij()) return false;
    const w = K.doe(S.x, S.z);
    if (!w) return false;
    const [wat, q, vlug, ster, schoon] = w;
    this.klank(wat);
    this.beeld?.deed(wat);
    if (wat === 'beleg' && !q) op.melding(t('Daar vroeg de gast niet om.'), 2600);
    else if (wat === 'top' && !q) op.melding(t('Daar vroeg de gast niet om.'), 2600);
    else if (wat === 'vang') op.melding(q ? t('★ Mooi gevangen!') : t('Te vroeg! Hij ligt scheef in de pan.'), 2600);
    else if (wat === 'haal')
      op.melding(q ? t('Let op de kleur: goudbruin is het lekkerst.') : t('★ Precies goudbruin!'), 3000);
    else if (wat === 'breng') {
      op.missie('pannenkoek');
      op.melding(q > 2 ? t('★ Heerlijk, dank je wel!') : t('Dank je wel.'), 3400);
    } else if (wat === 'reken') {
      const geld = op.loon(vlug, ster, schoon);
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
