// De supermarkt in en uit lopen en boodschappen doen: knoopt supermarkt.js, het beeld, het geluid en de knop aan elkaar.
import { DEUR, naarDorp, STUKS, Supermarkt } from './supermarkt.js';
import { Supermarktbeeld, vaknaam } from './supermarktbeeld.js';
import { t } from './taal.js';
import { laadModel } from './voertuig.js';

const NAAM = {
    brood: () => t('brood'),
    bolletjes: () => t('bolletjes'),
    krentenbrood: () => t('krentenbrood'),
    appels: () => t('appels'),
    bananen: () => t('bananen'),
    sinaasappels: () => t('sinaasappels'),
    tomaten: () => t('tomaten'),
    aardappels: () => t('aardappels'),
    wortels: () => t('wortels'),
    komkommers: () => t('komkommers'),
    "paprika's": () => t("paprika's"),
    kaas: () => t('kaas'),
    ham: () => t('ham'),
    eieren: () => t('eieren'),
    melk: () => t('melk'),
    karnemelk: () => t('karnemelk'),
    yoghurt: () => t('yoghurt'),
    vla: () => t('vla'),
    boter: () => t('boter'),
    soepvlees: () => t('soepvlees'),
    kip: () => t('kip'),
    vis: () => t('vis'),
    hagelslag: () => t('hagelslag'),
    pindakaas: () => t('pindakaas'),
    jam: () => t('jam'),
    koffie: () => t('koffie'),
    thee: () => t('thee'),
    koekjes: () => t('koekjes'),
    pasta: () => t('pasta'),
    rijst: () => t('rijst'),
    tomatensaus: () => t('tomatensaus'),
    soep: () => t('soep'),
    bruinebonen: () => t('bruine bonen'),
    chips: () => t('chips'),
    nootjes: () => t('nootjes'),
    drop: () => t('drop'),
    chocola: () => t('chocola'),
    limonade: () => t('limonade'),
    water: () => t('water'),
    sap: () => t('sap'),
    'wc-papier': () => t('wc-papier'),
    afwasmiddel: () => t('afwasmiddel'),
    shampoo: () => t('shampoo'),
    tandpasta: () => t('tandpasta'),
    kattenvoer: () => t('kattenvoer'),
    "pizza's": () => t("pizza's"),
    ijs: () => t('ijs'),
    doperwten: () => t('doperwten'),
    vissticks: () => t('vissticks'),
  },
  KNOP = {
    wagen: () => t('Pak een wagentje'),
    pak: (id) => t('Pak {0}', NAAM[id]()),
    band: () => t('Leg alles op de band'),
    betaal: () => t('Betaal'),
  };
/** melk, brood en kaas */
function rij(ids) {
  const w = ids.map((id) => NAAM[id]()),
    laatste = w.pop();
  return w.length ? t('{0} en {1}', w.join(', '), laatste) : laatste;
}

export class Supermarktbezoek {
  /** op = { melding(tekst, ms), deur(plek, binnen), fietsWeg(), knop, vrij(), missie(id), loon(stuks, vlug) } */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    this.K = new Supermarkt();
  }
  get binnen() {
    return this.K.binnen;
  }
  /** voor het kaartje van de missie */
  stap() {
    const { K, S } = this;
    if (!K.binnen) return { zin: t('Ga naar de supermarkt aan het Maertensplein.'), naar: { x: DEUR.x, z: DEUR.z } };
    const [wat, plek, id, stap] = K.taak(...K.plek(S)),
      [x, z] = plek ? naarDorp(plek[0], plek[1]) : [];
    return {
      zin: {
        wagen: () => t('Pak een wagentje. Je krijgt een lijstje mee.'),
        pak: () => t('Op je lijstje: {0}. Het dichtst bij: {1}, bij {2}.', rij(K.nog), NAAM[id](), vaknaam(plek[2])),
        band: () => t('Je hebt alles. Ga naar kassa 1.'),
        scan: () => t('De kassa telt alles op.'),
        betaal: () => t('Loop door en betaal.'),
      }[wat](),
      naar: plek ? { x, z } : null,
      dichtbij: true,
      stap: stap ?? null,
    };
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, G, op } = this;
    if (!op.vrij()) return false;
    const w = K.doe(S.x, S.z);
    if (!w) return false;
    const [wat, wie, vlug] = w;
    G.supermarkt?.(wat);
    if (wat === 'wagen') {
      this.beeld.bijvullen();
      op.missie('boodschappen');
      op.melding(t('Je lijstje staat linksboven.'), 5000);
    } else if (wat === 'pak') {
      this.beeld.neem(wie, ...K.plek(S));
      op.melding(K.nog.length ? t('Gepakt. Nog {0}.', K.nog.length) : t('Je hebt alles. Ga naar kassa 1.'), 5000);
    } else if (wat === 'betaal') {
      const geld = op.loon(wie, vlug);
      op.melding(
        (vlug ? t('Betaald, en lekker vlug!') : t('Betaald. Fijne dag nog!')) +
          (geld ? ' ' + t('Je verdient {0}.', '€' + geld) : ''),
        5200,
      );
    }
    this.knopBij();
    return true;
  }
  haal() {
    return (this.model ||= this.maak());
  }
  async maak() {
    try {
      this.beeld = new Supermarktbeeld(this.M, await laadModel(this.M.L, 'speler'), this.K);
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
    this.beeld.bijvullen();
    this.beeld.tik(0.01);
    op.deur(K.bijDeur(true), true);
    this.G.supermarkt?.('deur');
    op.melding(t('Doe boodschappen voor iemand uit het dorp. Pak rechts een wagentje.'), 6500);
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
    this.G.supermarkt?.('deur');
  }
  tik(dt) {
    const { K, S, G, op } = this;
    if (this.kapot || (!K.binnen && !op.vrij())) return;
    if (!K.binnen && K.dichtbij(S.x, S.z)) {
      this.haal();
      if (!this.gezien) {
        this.gezien = true;
        op.melding(t('De supermarkt. Loop door de deur naar binnen.'), 4200);
      }
    }
    for (const w of K.tik(dt, S)) {
      if (w === 'in') {
        // het beeld wordt al gemaakt als je aan komt lopen
        if (this.beeld) this.in();
        break;
      }
      if (w === 'uit') return this.naarBuiten();
      G.supermarkt?.(w);
      if (w === 'poort') op.melding(t('Piep! Je had nog niet betaald. Alles gaat terug in het schap.'), 5000);
      else if (w === 'klaar') op.melding(t('Dat waren {0} dingen. Loop door en betaal.', STUKS), 4200);
    }
    if (!K.binnen) return;
    this.beeld.tik(dt);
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
