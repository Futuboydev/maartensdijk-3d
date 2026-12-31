// De bakkerij in en uit lopen en er werken: knoopt bakker.js, het beeld, het geluid en de knop aan elkaar.
import { Bakker, DEUR, KNEED, naarDorp } from './bakker.js';
import { Bakkerbeeld } from './bakkerbeeld.js';
import { t } from './taal.js';
import { laadModel } from './voertuig.js';

const DEEG = [() => t('brooddeeg'), () => t('bolletjesdeeg'), () => t('croissantdeeg')],
  VEEL = [() => t('de broden'), () => t('de bolletjes'), () => t('de croissants')],
  EEN = [() => t('een brood'), () => t('een bolletje'), () => t('een croissant')],
  KNOP = {
    kneed: () => t('Maak deeg'),
    deeg: () => t('Pak het deeg'),
    leg: () => t('Leg het deeg neer'),
    vorm: (i, K) => t('Vorm {0}', EEN[K.bank.soort]()),
    plaat: () => t('Pak de bakplaat'),
    erin: () => t('Schuif in de oven'),
    eruit: () => t('Haal uit de oven'),
    plank: (i, K) => t('Leg {0} op de plank', VEEL[K.hand.soort]()),
    pak: (i) => t('Pak {0}', EEN[i]()),
    reken: () => t('Reken af'),
  },
  ZIN = {
    kneed: (i) => t('Loop naar achteren en maak {0} in de kneder.', DEEG[i]()),
    kneedt: (i) => t('De kneder maakt {0}.', DEEG[i]()),
    deeg: (i) => t('Haal het {0} uit de kneder.', DEEG[i]()),
    leg: () => t('Leg het deeg op de werkbank.'),
    vorm: () => t('Vorm het deeg op de werkbank.'),
    plaat: () => t('Pak de volle bakplaat.'),
    erin: () => t('Schuif de plaat in de oven.'),
    bezet: () => t('Wacht tot de oven klaar is.'),
    bakt: () => t('Het bakt. Haal het eruit als het goudbruin is.'),
    eruit: () => t('Goudbruin! Haal het snel uit de oven.'),
    plank: (i) => t('Leg {0} op de plank in de winkel.', VEEL[i]()),
    pak: (i) => t('De klant wil {0}. Pak dat van de plank.', EEN[i]()),
    reken: () => t('Alles zit in de tas. Reken af bij de kassa.'),
  };
/** wat een klant wil, als zin */
function vraag(lijst) {
  const w = lijst.flatMap((n, i) =>
      n ? [n === 1 ? EEN[i]() : `${n} ${[t('broden'), t('bolletjes'), t('croissants')][i]}`] : [],
    ),
    laatste = w.pop();
  return w.length ? t('{0} en {1}', w.join(', '), laatste) : laatste;
}

export class Bakkerbezoek {
  /** op = { melding(tekst, ms), deur(plek, binnen), fietsWeg(), knop, vrij(), missie(id), loon(stuks, vlug) } */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    this.K = new Bakker();
    this.klok = 0;
  }
  get binnen() {
    return this.K.binnen;
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K } = this;
    if (!K.binnen) return { zin: t('Ga naar de bakkerij aan de Dorpsweg.'), naar: { x: DEUR.x, z: DEUR.z } };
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
    G.bakker?.(wat);
    if (wat === 'eruit') {
      op.melding(
        [
          t('Verbrand! Dit gaat in de vuilnisbak.'),
          t('Nog een beetje bleek, maar je kunt het verkopen.'),
          t('Een beetje donker, maar nog lekker.'),
          t('★ Precies goed: goudbruin!'),
        ][q],
        3600,
      );
    } else if (wat === 'reken') {
      const geld = op.loon(q, vlug, Math.min(...K.klant.lijst.map((n, i) => (n ? this.keur(i) : 3))));
      op.melding(
        (vlug ? t('Dank je wel, lekker vlug!') : t('Dank je wel, tot ziens!')) +
          (geld ? ' ' + t('Je verdient {0}.', '€' + geld) : ''),
        4200,
      );
    } else if (wat === 'kneed') op.missie('bakker');
    this.knopBij();
    return true;
  }
  /** hoe goed het brood op de plank is: 3 = goudbruin, 1 = te licht of te donker */
  keur(i) {
    const g = this.K.gaar[i];
    return g > 0.85 && g < 1.35 ? 3 : 1;
  }
  haal() {
    return (this.model ||= this.maak());
  }
  async maak() {
    try {
      this.beeld = new Bakkerbeeld(this.M, await laadModel(this.M.L, 'speler'), this.K, this.S);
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
    this.G.bakker?.('bel');
    op.melding(t('Jij bent de bakker. Achterin bak je, voorin help je klanten.'), 6500);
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
    this.G.bakker?.('bel');
  }
  tik(dt) {
    const { K, S, G, op } = this;
    if (this.kapot || (!K.binnen && !op.vrij())) return;
    if (!K.binnen && K.dichtbij(S.x, S.z)) {
      this.haal();
      if (!this.gezien) {
        this.gezien = true;
        op.melding(t('De bakkerij. Loop door de deur naar binnen.'), 4200);
      }
    }
    for (const w of K.tik(dt, S)) {
      if (w === 'in') {
        // het beeld wordt al gemaakt als je aan komt lopen
        if (this.beeld) this.in();
        break;
      }
      if (w === 'uit') return this.naarBuiten();
      G.bakker?.(w);
      if (w === 'vraag') op.melding(t('Goedemorgen! Mag ik {0}?', vraag(K.klant.lijst)), 5200);
      else if (w === 'ping') op.melding(t('Goudbruin! Haal het snel uit de oven.'), 3200);
      else if (w === 'rook') op.melding(t('Het brandt aan! Haal het uit de oven.'), 3600);
    }
    if (!K.binnen) return;
    // de kneder bromt in korte stukjes
    if ((this.klok += dt) > 0.25) {
      this.klok = 0;
      if (K.kneder?.t < KNEED) G.bakker?.('_kneedt');
    }
    this.beeld.tik(dt, K.plek(S));
    this.knopBij();
  }
  knopBij() {
    const { K, S, op } = this,
      wat = op.vrij() ? K.kan(S.x, S.z) : null,
      zin = wat && KNOP[wat[0]](wat[1], K);
    if (op.knop.hidden !== !wat) op.knop.hidden = !wat;
    if (wat && this.wat !== zin) op.knop.firstElementChild.textContent = zin;
    this.wat = zin;
  }
}
