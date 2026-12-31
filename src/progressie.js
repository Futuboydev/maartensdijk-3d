// Spelvoortgang: geld, missies, voertuigen en vastgoed. De spelwereld gebruikt alleen deze kleine opslaglaag.
export const VOERTUIGEN = {
  fiets: { naam: 'Fiets', prijs: 40 },
  motorfiets: { naam: 'Motorfiets', prijs: 110 },
  auto: { naam: 'Auto', prijs: 180 },
  trekker: { naam: 'Trekker', prijs: 350 },
  heli: { naam: 'Helikopter', prijs: 1200 },
  f35: { naam: 'F-35', prijs: 5000 },
  chinook: { naam: 'Chinook', prijs: 3000 },
};

// Verzonnen woningen en spelprijzen, niet gekoppeld aan echte bewoners.
export const VASTGOED = {
  studio: { naam: 'Studio', buurt: 'Maertensplein', prijs: 200, huur: 15 },
  loods: { naam: 'Bedrijfsloods', buurt: 'Industrieweg', prijs: 650, huur: 55 },
  winkel: { naam: 'Winkelpand', buurt: 'Dorpsweg', prijs: 2000, huur: 190 },
  dorpswoning: { naam: 'Dorpswoning', buurt: 'Dorpsweg', prijs: 25000, huur: 250 },
  rijtjeshuis: { naam: 'Rijtjeshuis', buurt: 'Tolakkerweg', prijs: 35000, huur: 350 },
  vrijstaand: { naam: 'Vrijstaande woning', buurt: 'Maartensdijk', prijs: 75000, huur: 750 },
  landhuis: { naam: 'Landhuis', buurt: 'Buitengebied', prijs: 150000, huur: 1500 },
};

export const MISSIE = { balen: 8, geld: 250 },
  BAAL = { geleend: 25, eigen: 40 }, // voor elke baal daarna
  RACE = [100, 60, 40, 20], // eerste, tweede, derde en verder
  BRAND = 80, // per ster voor een brand die je blust
  WAGEN = { ombouw: 90, nieuw: 70, wassen: 30 }, // per ster voor een wagen uit de wagenbouw
  BAKKER = { stuk: 6, vlug: 5, goud: 4 }, // per brood dat je verkoopt, en extra voor vlug en voor goudbruin
  STER = 30, // per ster in het ringenspel, in de trein en bij het voeren
  SAMEN = 50, // race of ringen via internet
  EERSTE = 150; // eenmalig, voor een parcours dat je wint of een level dat je haalt

export const MISSIES = {
  lopen: { doel: 100, loon: 40 },
  balen: { doel: MISSIE.balen, loon: MISSIE.geld },
  kipper: { doel: 1, loon: 120 },
  gelekipper: { doel: 1, loon: 220 },
  charcuterie: { doel: 3, loon: 300 },
  maaier: { doel: 1000, loon: 150 },
  hark: { doel: 1000, loon: 180 },
  pers: { doel: 4, loon: 200 },
  giertank: { doel: 1000, loon: 200 },
};
const aantal = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);

// Een kalenderdag in UTC. Een teruggezette klok mag geen extra huur opleveren.
function huurdag(datum) {
  if (!(datum instanceof Date) || !Number.isFinite(datum.valueOf())) return null;
  const dag = datum.toISOString().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(dag) ? dag : null;
}
function bewaardeHuurdag(dag) {
  return typeof dag === 'string' && huurdag(new Date(dag)) === dag ? dag : null;
}

export class Progressie {
  constructor({ bewaar, sandbox = false, beloonKlus = () => {} } = {}) {
    this.sandbox = sandbox;
    this.bewaar = bewaar;
    this.beloonKlus = beloonKlus;
    this.betaald = 0;
    const oud = bewaar?.lees('progressie', null);
    this.staat = {
      geld: aantal(oud?.geld),
      voertuigen: Array.isArray(oud?.voertuigen)
        ? [...new Set(oud.voertuigen.filter((v) => typeof v === 'string' && Object.hasOwn(VOERTUIGEN, v)))]
        : [],
      vastgoed: Array.isArray(oud?.vastgoed)
        ? [...new Set(oud.vastgoed.filter((id) => typeof id === 'string' && Object.hasOwn(VASTGOED, id)))]
        : [],
      laatsteHuur: bewaardeHuurdag(oud?.laatsteHuur),
      missies: oud?.missies && typeof oud.missies === 'object' && !Array.isArray(oud.missies) ? oud.missies : {},
      stand: {},
    };
    this.stand = this.staat.stand;
    for (const id of Object.keys(MISSIES)) this.stand[id] = aantal(oud?.stand?.[id]);
    if (this.voltooid('balen')) this.stand.balen = MISSIE.balen;
    this.afstand = this.stand.lopen;
  }
  bewaarNu() {
    this.bewaar?.zet('progressie', this.staat);
  }
  get geld() {
    return this.staat.geld;
  }
  eigen(soort) {
    return (this.sandbox && Object.hasOwn(VOERTUIGEN, soort)) || this.staat.voertuigen.includes(soort);
  }
  leenbaar(soort) {
    return soort === 'trekker' || soort === 'hakselaar';
  }
  mag(soort) {
    if (soort === 'vrachtwagen' || soort === 'brandwagen' || soort === 'bakwagen') return true;
    return this.eigen(soort) || this.leenbaar(soort);
  }
  voltooid(id) {
    return !!this.staat.missies[id];
  }
  verdien(bedrag) {
    if (!Number.isSafeInteger(bedrag) || bedrag <= 0 || !Number.isSafeInteger(this.geld + bedrag)) return;
    this.staat.geld += bedrag;
    this.bewaarNu();
  }
  koop(soort) {
    if (typeof soort !== 'string' || !Object.hasOwn(VOERTUIGEN, soort)) return false;
    const v = VOERTUIGEN[soort];
    if (!v || this.eigen(soort) || this.geld < v.prijs) return false;
    this.staat.geld -= v.prijs;
    this.staat.voertuigen.push(soort);
    this.bewaarNu();
    return true;
  }
  verkoopVastgoed(id) {
    if (!this.bezitVastgoed(id)) return false;
    const na = this.geld + (this.sandbox ? 0 : Math.floor(VASTGOED[id].prijs * 0.8));
    if (!Number.isSafeInteger(na)) return false;
    this.staat.vastgoed.splice(this.staat.vastgoed.indexOf(id), 1);
    this.staat.geld = na;
    this.bewaarNu();
    return true;
  }
  get huur() {
    return this.sandbox ? 0 : this.staat.vastgoed.reduce((som, k) => som + VASTGOED[k].huur, 0);
  }
  bezitVastgoed(id) {
    return this.staat.vastgoed.includes(id);
  }
  koopVastgoed(id) {
    if (typeof id !== 'string' || !Object.hasOwn(VASTGOED, id) || this.bezitVastgoed(id)) return false;
    const prijs = this.sandbox ? 0 : VASTGOED[id].prijs;
    if (this.geld < prijs) return false;
    this.staat.geld -= prijs;
    this.staat.vastgoed.push(id);
    this.bewaarNu();
    return true;
  }
  huurBeschikbaar(datum = new Date()) {
    const dag = huurdag(datum),
      bedrag = this.huur;
    if (!dag || (this.staat.laatsteHuur && dag <= this.staat.laatsteHuur)) return 0;
    return Number.isSafeInteger(this.geld + bedrag) ? bedrag : 0;
  }
  huurinkomsten(datum = new Date()) {
    const bedrag = this.huurBeschikbaar(datum);
    if (!bedrag) return 0;
    // Saldo en laatst geïnde dag worden als één voortgangsobject bewaard.
    this.staat.geld += bedrag;
    this.staat.laatsteHuur = huurdag(datum);
    this.bewaarNu();
    return bedrag;
  }
  // De teller van de balen begint elk bezoek opnieuw. Alleen wat erbij komt telt mee.
  // Ook een halve eerste lading blijft bewaard als je het spel tussendoor sluit.
  balen(gebracht) {
    if (!Number.isSafeInteger(gebracht) || gebracht < 0) return null;
    let bij = gebracht - this.betaald;
    this.betaald = gebracht;
    if (bij <= 0) return null;
    let missie = false;
    if (!this.voltooid('balen')) {
      const eerste = Math.min(bij, MISSIE.balen - this.stand.balen);
      this.stand.balen += eerste;
      bij -= eerste;
      if (this.stand.balen < MISSIE.balen) {
        this.bewaarNu();
        return null;
      }
      this.staat.missies.balen = { beloning: MISSIE.geld, op: Date.now() };
      missie = true;
    }
    const geld = (missie ? MISSIE.geld : 0) + bij * (this.eigen('trekker') ? BAAL.eigen : BAAL.geleend);
    this.verdien(geld);
    return { missie, geld };
  }
  loop(meters) {
    const { doel } = MISSIES.lopen;
    if (this.afstand >= doel || !Number.isFinite(meters) || meters <= 0) return;
    this.afstand = Math.min(doel, this.afstand + meters);
    this.tel('lopen', this.afstand);
  }
  erf(gedaan) {
    for (const id of Object.keys(gedaan))
      if (id !== 'lopen' && id !== 'balen' && Object.hasOwn(MISSIES, id)) this.tel(id, gedaan[id]);
  }
  tel(id, n) {
    const nu = aantal(Math.floor(n)),
      was = this.stand[id];
    if (nu <= was) return;
    const { doel, loon } = MISSIES[id];
    const bij = (Math.floor(nu / doel) - Math.floor(was / doel)) * loon;
    if (!Number.isSafeInteger(this.geld + bij)) return;
    this.stand[id] = nu;
    this.staat.geld += bij;
    this.bewaarNu();
    if (bij) this.beloonKlus(id, bij, id === 'gelekipper' && was === 0 && this.voltooid('balen') ? 'ultra' : undefined);
  }
  /** Een race uitgereden: hoe beter je plaats, hoe meer, en de eerste keer winnen telt extra. Geeft wat je verdient. */
  race(n, plaats, samen = false) {
    if (samen) return this.beloon(SAMEN);
    return this.beloon(RACE[plaats - 1] ?? RACE.at(-1), plaats === 1 && 'race' + n);
  }
  /** Een level van het ringenspel gevlogen, met 0 tot 3 sterren */
  ringen(n, sterren, samen = false) {
    if (samen) return this.beloon(SAMEN);
    return this.beloon(sterren * STER, sterren > 0 && 'ringen' + n);
  }
  /** Een rit als machinist, met 1 tot 3 sterren */
  trein(n, sterren) {
    return this.beloon(sterren * STER, 'trein' + n);
  }
  /** een stap op de akker is klaar: ploegen, eggen, zaaien of oogsten */
  akker(sterren) {
    return this.beloon(sterren * STER, 'akker');
  }
  /** een brand geblust, met 1 tot 3 sterren */
  blus(sterren) {
    return this.beloon(sterren * BRAND, 'brand');
  }
  /** een wagen klaar in de wagenbouw */
  wagen(sterren, soort) {
    return this.beloon(sterren * WAGEN[soort], 'wagen');
  }
  /** een klant geholpen in de bakkerij; ster 3 = alles was goudbruin */
  brood(stuks, vlug, ster) {
    return this.beloon(stuks * BAKKER.stuk + (vlug ? BAKKER.vlug : 0) + (ster > 2 ? BAKKER.goud : 0), 'bakker');
  }
  /** de koeien zijn gevoerd */
  voer(sterren) {
    return this.beloon(sterren * STER, 'voeren');
  }
  /** een klus voor een andere boer; vanaf trede 2 (zie TREDEN in loonwerk.js) krijg je de vierwielgestuurde trekker erbij */
  loonwerk(geld, trede = 0) {
    if (trede >= 2 && !this.voltooid('vakman')) this.staat.missies.vakman = { beloning: 0, op: Date.now() };
    return this.beloon(geld, 'loonwerk');
  }
  beloon(geld, eerste) {
    if (eerste && !this.voltooid(eerste)) {
      this.staat.missies[eerste] = { beloning: EERSTE, op: Date.now() };
      geld += EERSTE;
    }
    if (geld) this.verdien(geld);
    return geld;
  }
}
