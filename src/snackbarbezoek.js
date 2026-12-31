// De snackbar in en uit lopen en er werken: knoopt snackbar.js, het beeld, het geluid en de knop aan elkaar.
import { DEUR, naarDorp, Snackbar } from './snackbar.js';
import { Snackbarbeeld } from './snackbarbeeld.js';
import { t } from './taal.js';
import { Winkelbezoek } from './winkelbezoek.js';

const EEN = [() => t('een friet'), () => t('een kroket'), () => t('een frikandel'), () => t('een kaassoufflé')],
  VEEL = [() => t('friet'), () => t('kroketten'), () => t('frikandellen'), () => t('kaassoufflés')],
  SAUS = [() => t('mayonaise'), () => t('ketchup')],
  KNOP = {
    haal: (i) => t('Pak {0} uit de vriezer', VEEL[i]()),
    erin: () => t('Laat in het vet zakken'),
    eruit: () => t('Haal uit het vet'),
    stort: () => t('Stort in de bak'),
    leg: () => t('Leg in de vitrine'),
    schep: () => t('Schep een friet'),
    pak: (i) => t('Pak {0}', EEN[i]()),
    saus: (i) => t('Doe er {0} op', SAUS[i]()),
    zet: () => t('Zet het blad neer'),
    neem: () => t('Pak het blad'),
    geef: () => t('Reken af'),
  },
  ZIN = {
    wacht: () => t('Alles ligt klaar. Wacht op een klant.'),
    haal: (i) => t('Haal {0} uit de vriezer.', VEEL[i]()),
    erin: () => t('Laat het mandje in het vet zakken.'),
    bezet: () => t('De frituur is nog bezet. Wacht even.'),
    bakt: () => t('Het bakt. Haal het eruit als het goudbruin is.'),
    eruit: () => t('Goudbruin! Haal het snel uit het vet.'),
    stort: () => t('Stort de friet in de schepbak.'),
    leg: (i) => t('Leg de {0} in de warme vitrine.', VEEL[i]()),
    schep: () => t('Schep een friet uit de bak.'),
    pak: (i) => t('Pak {0} uit de vitrine.', EEN[i]()),
    saus: (i) => t('Doe er {0} op, bij de toonbank.', SAUS[i]()),
    zet: () => t('Zet het blad even op de toonbank.'),
    neem: () => t('Pak het blad weer van de toonbank.'),
    geef: () => t('Alles is klaar. Reken af bij de kassa.'),
  };
/** wat een klant wil, als zin */
function vraag({ lijst, saus }) {
  const w = lijst.flatMap((n, i) => (n ? [n === 1 ? EEN[i]() : `${n} ${VEEL[i]()}`] : []));
  if (saus < 2) w[0] = t('{0} met {1}', w[0], SAUS[saus]());
  const laatste = w.pop();
  return w.length ? t('{0} en {1}', w.join(', '), laatste) : laatste;
}

export class Snackbarbezoek extends Winkelbezoek {
  constructor(M, S, G, op) {
    super(M, S, G, op, new Snackbar(), Snackbarbeeld, KNOP);
    this.klok = 0;
  }
  get welkom() {
    return t('Jij staat achter de toonbank. Bak de friet goudbruin en help de klanten.');
  }
  get buiten() {
    return t('De snackbar. Loop door de deur naar binnen.');
  }
  klank(wat) {
    this.G.snackbar?.(wat);
  }
  gebeurt(w) {
    if (w === 'vraag') this.op.melding(t('Hallo! Mag ik {0}?', vraag(this.K.klant)), 6500);
    else if (w === 'klaar') this.op.melding(t('Goudbruin! Haal het snel uit het vet.'), 3200);
    else if (w === 'rook') this.op.melding(t('Het brandt aan! Haal het uit het vet.'), 3600);
  }
  tik(dt) {
    super.tik(dt);
    // het vet pruttelt in korte stukjes
    if (this.K.binnen && (this.klok += dt) > 0.2) {
      this.klok = 0;
      if (this.K.pan.some((p) => p)) this.klank('_bakt');
    }
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar de snackbar aan de Dorpsweg.'), naar: { x: DEUR.x, z: DEUR.z } };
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
    const [wat, q, vlug, ster] = w;
    this.klank(wat);
    if (wat === 'eruit')
      op.melding(
        [
          t('Verbrand! Dit gaat in de vuilnisbak.'),
          t('Nog een beetje bleek, maar je kunt het verkopen.'),
          t('Een beetje donker, maar nog lekker.'),
          t('★ Precies goed: goudbruin!'),
        ][q],
        3600,
      );
    else if (wat === 'geef') {
      const geld = op.loon(q, vlug, ster);
      op.melding(
        (vlug ? t('Dank je wel, lekker vlug!') : t('Dank je wel, tot ziens!')) +
          (geld ? ' ' + t('Je verdient {0}.', '€' + geld) : ''),
        4200,
      );
    } else if (wat === 'schep' || wat === 'haal') op.missie('snackbar');
    this.knopBij();
    return true;
  }
}
