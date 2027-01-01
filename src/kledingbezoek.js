// De kledingwinkel in en uit lopen en er werken: knoopt kledingwinkel.js, het beeld, het geluid en de knop aan elkaar. Zelf kleren kopen
// doe je voor de deur; dat staat in kleedbezoek.js.
import { Kledingbeeld, NAAM } from './kledingbeeld.js';
import { CM, DEUR, Kledingwinkel, KLAAR, naarDorp } from './kledingwinkel.js';
import { t } from './taal.js';
import { Winkelbezoek } from './winkelbezoek.js';

const wat = ([soort, kleur]) => NAAM[soort][kleur](),
  KNOP = {
    pak: (q) => t('Pak: {0}', wat(q)),
    geef: (q) => t('Geef: {0}', wat(q)),
    mooi: () => t('Zeg dat het mooi staat'),
    speld: () => t('Speld de zoom af'),
    neem: () => t('Neem het mee naar de naaimachine'),
    naai: () => t('Naai de zoom'),
    stop: (_, { stuk: { naad } }) =>
      naad >= KLAAR ? t('Stop: bij de speld') : t('Stop: nog {0} cm', Math.ceil((1 - naad) * CM)),
    vouw: () => t('Vouw het op'),
    tas: () => t('Doe het in een tas'),
    reken: () => t('Reken af'),
  },
  ZIN = {
    wacht: () => t('Alles is klaar. Wacht op een klant.'),
    past: () => t('De klant is in de paskamer. Wacht even.'),
    pak: (q) => t('Pak van het rek: {0}.', wat(q)),
    geef: () => t('Geef het aan de klant.'),
    mooi: () => t('Kijk bij de spiegel hoe het staat.'),
    speld: () => t('Het is te lang. Speld de zoom af bij de spiegel.'),
    neem: () => t('Pak het van de toonbank. De zoom moet korter.'),
    naai: () => t('Naai de zoom op de naaimachine.'),
    stop: () => t('Stop met naaien bij de speld.'),
    vouw: () => t('Vouw het op de toonbank.'),
    tas: () => t('Doe het in een tas.'),
    reken: () => t('Reken af bij de kassa.'),
  };

export class Kledingbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new Kledingwinkel(), Kledingbeeld, KNOP);
  }
  get welkom() {
    return t('Jij helpt de klanten. De kleren hangen links, rechts en in het midden.');
  }
  get buiten() {
    return t('De kledingwinkel. Loop door de deur naar binnen.');
  }
  klank(w) {
    this.G.kledingwinkel?.(w);
  }
  gebeurt(w) {
    const { op, K } = this;
    if (w === 'vraag') {
      const { soort, kleur } = K.klant.wil;
      op.melding(t('Hallo! Ik zoek een {0}.', wat([soort, kleur])), 6000);
    } else if (w === 'past') op.melding(t('Het past precies! Hoe staat het?'), 4200);
    else if (w === 'lang') op.melding(t('Het is een beetje te lang. Kun je dat korter maken?'), 4600);
    else if (w === 'balie') op.melding(K.klant.wil.lang ? t('Ik wacht hier wel even.') : t('Ik neem het!'), 3400);
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar de kledingwinkel aan het Maertensplein.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [zin, plek, soort] = K.taak,
      [x, z] = plek ? naarDorp(plek[0], plek[1]) : [];
    return { zin: ZIN[zin](soort), naar: plek ? { x, z } : null, dichtbij: true };
  }
  tik(dt) {
    super.tik(dt);
    // de naaimachine ratelt zolang je naait
    if (this.K.naait && (this.ratel = (this.ratel ?? 0) - dt) < 0) {
      this.ratel = 0.1;
      this.klank('steek');
    }
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, op } = this;
    if (!op.vrij()) return false;
    const w = K.doe(S.x, S.z);
    if (!w) return false;
    const [wat, goed, vlug, ster] = w;
    this.klank(wat);
    this.beeld?.deed(wat);
    if (wat === 'geef')
      op.melding(goed ? t('Dank je wel. Ik ga het even passen.') : t('Nee, dat zocht ik niet.'), 3000);
    else if (wat === 'mooi') op.melding(t('Dank je wel! Ik kleed me even om.'), 3000);
    else if (wat === 'speld') op.melding(t('De speld zit erin. Ik kleed me even om.'), 3000);
    else if (wat === 'stop' && goed)
      op.melding(vlug ? t('Je ging voorbij de speld.') : t('★ Een mooie rechte zoom!'), 3200);
    else if (wat === 'reken') {
      op.missie('kledingwinkel');
      const geld = op.loon(vlug, ster, w[4]);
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
