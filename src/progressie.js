// Spelvoortgang: geld, missies, voertuigen en vastgoed. De spelwereld gebruikt alleen deze kleine opslaglaag.
import { Bank, leesBank, LOOPTIJD } from './bank.js';
import { NIEUWS, nieuweBron, WERK, WERKT } from './beursnieuws.js';
import { beurswaarde, handel, leesBeurs, opbrengst, tikNu, verreken } from './beurs.js';
import { lees as leesBezorger, perPakje } from './bezorger.js';
import { bezorg, KRANTLOON, leesKrant } from './vierklank.js';
import { geldig, keuzes, VERBOUW } from './pand.js';

export const VOERTUIGEN = {
  fiets: { naam: 'Fiets', prijs: 40 },
  motorfiets: { naam: 'Motorfiets', prijs: 110 },
  auto: { naam: 'Auto', prijs: 180 },
  vrachtwagen: { naam: 'Vrachtwagen', prijs: 250 },
  trekker: { naam: 'Trekker', prijs: 350 },
  heli: { naam: 'Helikopter', prijs: 1200 },
  f35: { naam: 'F-35', prijs: 5000 },
  chinook: { naam: 'Chinook', prijs: 3000 },
};

// Zeven panden uit het dorp, zie pand.js. Prijs en huur zijn verzonnen en er staat niets over wie er woont.
export const VASTGOED = {
  studio: { naam: 'Wit huisje', buurt: 'Dorpsweg', prijs: 200, huur: 15 },
  loods: { naam: 'Bedrijfspand', buurt: 'Industrieweg', prijs: 650, huur: 55 },
  winkel: { naam: 'Winkelpand', buurt: 'Dorpsweg', prijs: 2000, huur: 190 },
  dorpswoning: { naam: 'Dorpswoning', buurt: 'Dorpsweg', prijs: 25000, huur: 250 },
  rijtjeshuis: { naam: 'Hoekhuis', buurt: 'Prins Willem-Alexanderplantsoen', prijs: 35000, huur: 350 },
  vrijstaand: { naam: 'Vrijstaande woning', buurt: 'Dorpsweg', prijs: 75000, huur: 750 },
  landhuis: { naam: 'Rieten boerderij', buurt: 'Dorpsweg', prijs: 150000, huur: 1500 },
};

// wie alle pakjes bezorgt, kan meteen een trekker kopen
export const PAKJE = perPakje(VOERTUIGEN.trekker.prijs);
export const MISSIE = { balen: 8, geld: 250 },
  BAAL = 40, // voor elke baal daarna
  RACE = [100, 60, 40, 20], // eerste, tweede, derde en verder
  BRAND = 80, // per ster voor een brand die je blust
  BOSBRAND = 150, // en voor een bosbrand
  VEE = 40, // per ster voor het werk bij de koeien
  DRONES = 200, // en voor drones neerhalen met de F-35
  WAGEN = { ombouw: 90, nieuw: 70, wassen: 30 }, // per ster voor een wagen uit de wagenbouw
  BAKKER = { stuk: 6, vlug: 5, goud: 4 }, // per brood dat je verkoopt, en extra voor vlug en voor goudbruin
  BOEKET = { stuk: 5, vlug: 15 }, // per bloem in het boeket, en extra als je vlug bent
  BIBLIOTHEEK = { boek: 38, vlug: 9, goed: 13 }, // per boek in de bibliotheek, en wat er extra bij kan
  TANKSTATION = { klant: 40, vlug: 9, goed: 13 }, // per klant in de winkel van het tankstation, en wat er extra bij kan
  FIETSENMAKER = { fiets: 44, vlug: 10, goed: 14 }, // per fiets bij de fietsenmaker, en wat er extra bij kan
  DIERENARTS = { dier: 42, vlug: 10, goed: 14 }, // per dier bij de dierenarts, en wat er extra bij kan
  IJSSALON = { klant: 38, vlug: 12, lekker: 12, koud: 6 }, // per klant in de ijssalon, en wat er extra bij kan
  PANNENKOEK = { gast: 44, vlug: 12, lekker: 14, schoon: 6 }, // per gast in het pannenkoekenhuis, en wat er extra bij kan
  DROGIST = { klant: 40, vlug: 12, lekker: 12, cadeau: 10 }, // per klant bij de drogist, en wat er extra bij kan
  KLEREN = { klant: 42, vlug: 12, tevreden: 10, naad: 16 }, // per klant in de kledingwinkel, en wat er extra bij kan
  EET = { gast: 48, vlug: 15, lekker: 14, schoon: 6 }, // per gast in het eethuis, en wat er extra bij kan
  SLAGER = { klant: 22, stuk: 10, vlug: 12, precies: 12, schoon: 5 }, // per klant bij de slager en per soort vlees, en wat er extra bij kan
  BOEK = { klant: 25, cadeau: 15, vlug: 12, raak: 8 }, // per klant in de boekwinkel, en wat er extra bij kan
  KNIP = { klant: 35, verf: 15, vlug: 12, mooi: 10, schoon: 5 }, // per klant bij de kapper, en wat er extra bij kan
  SNACK = { stuk: 9, vlug: 12, goud: 6 }, // per friet of snack, en extra voor vlug en voor goudbruin
  BOODSCHAP = { stuk: 7, vlug: 18 }, // per ding van je lijstje, en extra als je vlug bent
  STER = 30, // per ster in het ringenspel, in de trein en bij het voeren
  SAMEN = 50, // race of ringen via internet
  COLLECTE = 0.1, // van je vermogen, op zondag in de kerk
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
  opraapwagen: { doel: 1, loon: 200 },
};
/** loon per vracht maïs voor wie je inhuurt op de tweede trekker; de rest van de vracht is voor jou */
export const CHAUFFEUR = 120;
const WAARDE = 0.8; // deel van de prijs dat je bezit nog waard is
/** de wagens die je zelf bouwde: per opbouw de kleur, de laatste achteraan. Welke er zijn weet bakwagen.js */
const leesWagens = (oud) =>
  Object.fromEntries(
    Object.entries(oud && typeof oud === 'object' ? oud : {}).filter(
      ([k, kleur]) => ['kast', 'kipper', 'laadbak'].includes(k) && /^(wit|rood|blauw|groen|geel|oranje)$/.test(kleur),
    ),
  );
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
      verbouwd: {}, // per pand wat je eraan veranderde
      laatsteHuur: bewaardeHuurdag(oud?.laatsteHuur),
      collecte: aantal(oud?.collecte), // de laatste zondag dat je iets in de collectezak deed
      missies: oud?.missies && typeof oud.missies === 'object' && !Array.isArray(oud.missies) ? oud.missies : {},
      stand: {},
      bezorger: leesBezorger(oud?.bezorger),
      vierklank: leesKrant(oud?.vierklank),
      // gekochte kleren, zie garderobe.js; null = nog nooit in de garderobe geweest
      garderobe: Array.isArray(oud?.garderobe)
        ? [...new Set(oud.garderobe.filter((k) => typeof k === 'string' && /^[a-z]{2,8}\d{1,2}$/.test(k)))]
        : null,
      beurs: leesBeurs(oud?.beurs),
    };
    this.staat.wagens = leesWagens(oud?.wagens);
    this.staat.bank = leesBank(oud?.bank, (id) => this.bezitVastgoed(id));
    this.bank = new Bank(this);
    for (const id of this.staat.vastgoed) {
      const wat = geldig(id, oud?.verbouwd?.[id]);
      if (Object.keys(wat).length) this.staat.verbouwd[id] = wat;
    }
    const { nieuws } = this.staat.beurs;
    if (nieuws.bron) for (const r of nieuws.regels) NIEUWS.zet(nieuws.bron, r);
    this.stand = this.staat.stand;
    for (const id of Object.keys(MISSIES)) this.stand[id] = aantal(oud?.stand?.[id]);
    // Oudere spellen bewaren soms alleen de eindstand of alleen de voltooide missie.
    // Herstel de vrijgespeelde uitvoeringen zonder het loon nog eens te betalen.
    if (this.stand.balen >= MISSIE.balen && !this.voltooid('balen')) this.staat.missies.balen = { beloning: 0 };
    if (this.voltooid('balen')) this.stand.balen = MISSIE.balen;
    if (this.voltooid('gelekipper')) this.stand.gelekipper = Math.max(1, this.stand.gelekipper);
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
  /** mag je hiermee weg? Alleen met wat je hebt gekocht; de brandweerwagen en de wagen die je bouwde horen bij hun klus */
  mag(soort) {
    if (soort === 'brandwagen' || soort === 'bakwagen') return true;
    // de hakselaar staat klaar op de akker voor wie een trekker heeft
    // en de taxi is een uitvoering van je eigen auto
    if (soort === 'vrachtwagen' && this.eigenWagen()) return true;
    return this.eigen({ hakselaar: 'trekker', taxi: 'auto' }[soort] || soort);
  }
  /** de wagen die je zelf bouwde: die met deze opbouw, of de laatste; { opbouw, kleur } of niets */
  eigenWagen(opbouw = Object.keys(this.staat.wagens).at(-1)) {
    const kleur = this.staat.wagens[opbouw];
    return kleur ? { opbouw, kleur } : null;
  }
  /** vrachten van 1906 rijd je met een dichte bak die je er zelf op zette */
  get vracht() {
    return this.sandbox || !!this.staat.wagens.kast;
  }
  /** hij is af en blijft van jou; geeft of je deze opbouw nog niet had */
  kreegWagen(opbouw, kleur) {
    const { wagens } = this.staat,
      nieuw = !wagens[opbouw];
    delete wagens[opbouw];
    wagens[opbouw] = kleur;
    this.bewaarNu();
    return nieuw;
  }
  voltooid(id) {
    return !!this.staat.missies[id];
  }
  verdien(bedrag) {
    if (!Number.isSafeInteger(bedrag) || bedrag <= 0 || !Number.isSafeInteger(this.geld + bedrag)) return;
    this.staat.geld += bedrag;
    this.bewaarNu();
  }
  /** Een boete: nooit meer dan je hebt, je komt niet in de schuld. Geeft wat er betaald is. */
  boete(bedrag) {
    if (this.sandbox || !Number.isSafeInteger(bedrag) || bedrag <= 0) return 0;
    const n = Math.min(bedrag, this.geld);
    if (!n) return 0;
    this.staat.geld -= n;
    this.bewaarNu();
    return n;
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
  /** total loss: weg, en opnieuw te koop; beloningstrekkers doen het weer zodra je een nieuwe trekker hebt */
  verlies(soort) {
    if (soort.startsWith('bak_')) {
      const { wagens } = this.staat,
        opbouw = soort.slice(4);
      if (this.sandbox || !wagens[opbouw]) return false;
      delete wagens[opbouw];
      this.bewaarNu();
      return true;
    }
    const n = this.staat.voertuigen.indexOf(soort);
    if (this.sandbox || n < 0) return false;
    this.staat.voertuigen.splice(n, 1);
    this.bewaarNu();
    return true;
  }
  /** Een hypotheek gaat er meteen af. Met dwang verkoopt de bank, ook als er dan nog schuld overblijft. */
  verkoopVastgoed(id, dwang = false) {
    if (!this.bezitVastgoed(id)) return false;
    const q = this.sandbox ? null : this.bank.hypotheek(id);
    let na = this.geld + this.verkoopprijs(id) - (q?.rest || 0);
    if (!Number.isSafeInteger(na) || (na < 0 && !dwang)) return false;
    if (na < 0) {
      q.rest = -na;
      na = 0;
    } else if (q) this.bank.klaar(q);
    this.staat.vastgoed.splice(this.staat.vastgoed.indexOf(id), 1);
    delete this.staat.verbouwd[id];
    this.staat.geld = na;
    this.bewaarNu();
    return true;
  }
  get huur() {
    return this.sandbox ? 0 : this.staat.vastgoed.reduce((som, k) => som + this.huurVan(k), 0);
  }
  /** een verbouwd pand brengt meer huur op */
  huurVan(id) {
    const { huur } = VASTGOED[id];
    return Object.keys(this.staat.verbouwd[id] || {}).reduce((s, w) => s + Math.ceil(huur * VERBOUW[w].huur), huur);
  }
  /** een keer betalen, daarna is een andere kleur gratis */
  verbouwprijs(id, wat) {
    if (this.sandbox || this.staat.verbouwd[id]?.[wat]) return 0;
    return Math.ceil(VASTGOED[id].prijs * VERBOUW[wat].prijs);
  }
  /** 80% van wat je erin stak */
  verkoopprijs(id) {
    if (this.sandbox) return 0;
    return Math.floor(this.kostte(id) * WAARDE);
  }
  /** de prijs van een pand met alles wat je eraan verbouwde */
  kostte(id) {
    const { prijs } = VASTGOED[id];
    return Object.keys(this.staat.verbouwd[id] || {}).reduce((s, w) => s + Math.ceil(prijs * VERBOUW[w].prijs), prijs);
  }
  /**
   * Alles bij elkaar: je geld, en wat je panden, aandelen en voertuigen nu waard zijn. Een pand telt voor wat verkopen oplevert, een
   * voertuig voor hetzelfde deel van de prijs. Wat je de bank schuldig bent gaat eraf, dus het kan onder nul komen.
   */
  get vermogen() {
    return (
      this.geld +
      this.staat.voertuigen.reduce((s, k) => s + this.voertuigwaarde(k), 0) +
      this.staat.vastgoed.reduce((s, id) => s + this.verkoopprijs(id), 0) +
      (this.sandbox ? 0 : beurswaarde(this.staat.beurs)) -
      this.bank.schuld
    );
  }
  voertuigwaarde(soort) {
    return Math.floor(VOERTUIGEN[soort].prijs * WAARDE);
  }
  /** je aandelen per bedrijf, met wat ze nu opbrengen */
  aandelen(tik = Math.max(tikNu(), this.staat.beurs.tot)) {
    return Object.entries(this.staat.beurs.bezit).map(([id, { n }]) => ({
      ...{ id, waarde: opbrengst(id, n, tik) },
      doe: () => this.handel(id, -n, tik) !== null,
    }));
  }
  /** failliet: alles weg, behalve je kleren en welke dag het is */
  opnieuw() {
    const { staat } = this;
    Object.assign(staat, { geld: 0, voertuigen: [], vastgoed: [], verbouwd: {}, missies: {}, wagens: {} });
    for (const id of Object.keys(this.stand)) this.stand[id] = 0;
    this.afstand = 0;
    staat.bezorger = leesBezorger(null);
    staat.vierklank = leesKrant(null);
    staat.beurs = leesBeurs(null);
    this.bank.schoon();
    this.bewaarNu();
  }
  /** Wat er in de collectezak zou gaan. Bezit wordt nooit verkocht: is er te weinig geld, dan is het wat je hebt. */
  get collectegeld() {
    return this.sandbox ? 0 : Math.max(0, Math.min(this.geld, Math.floor(this.vermogen * COLLECTE)));
  }
  gaf(dag) {
    return !this.sandbox && this.staat.collecte === dag;
  }
  /** Geef het bedrag dat vooraf in beeld stond, hooguit een keer per zondag. Geld en dag gaan in een keer de opslag in. */
  collecte(dag, bedrag) {
    if (this.sandbox) return 0;
    if (!Number.isSafeInteger(dag) || dag < 1 || this.gaf(dag)) return null;
    if (!Number.isSafeInteger(bedrag) || bedrag <= 0 || !this.geld) return null;
    const n = Math.min(bedrag, this.geld);
    this.staat.geld -= n;
    this.staat.collecte = dag;
    this.bewaarNu();
    return n;
  }
  /** geeft of het gelukt is */
  verbouw(id, wat, keus) {
    if (!this.bezitVastgoed(id) || !keuzes(id)[wat]?.includes(keus)) return false;
    const prijs = this.verbouwprijs(id, wat);
    if (this.geld < prijs) return false;
    this.staat.geld -= prijs;
    (this.staat.verbouwd[id] ||= {})[wat] = keus;
    this.bewaarNu();
    return true;
  }
  /** alles wat van jou is, met wat je eraan verbouwde */
  get panden() {
    return Object.fromEntries(this.staat.vastgoed.map((id) => [id, { ...this.staat.verbouwd[id] }]));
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
  /** een koop ongedaan maken: alles wat je betaalde komt terug en de hypotheek vervalt */
  draaiTerug(id) {
    if (!this.bezitVastgoed(id)) return false;
    const { lening } = this.staat.bank,
      q = this.bank.hypotheek(id);
    if (!this.sandbox) this.staat.geld += this.kostte(id) - (q?.rest || 0);
    if (q) lening.splice(lening.indexOf(q), 1);
    this.staat.vastgoed.splice(this.staat.vastgoed.indexOf(id), 1);
    delete this.staat.verbouwd[id];
    this.bewaarNu();
    return true;
  }
  /** een deel zelf betalen en de rest lenen, met het pand als onderpand; n = in hoeveel speldagen */
  koopMetHypotheek(id, n) {
    if (typeof id !== 'string' || !Object.hasOwn(VASTGOED, id) || this.bezitVastgoed(id)) return false;
    if (!this.bank.magHypotheek || !LOOPTIJD.hypotheek.includes(n)) return false;
    const { inleg, som } = this.bank.aanbod(VASTGOED[id].prijs, n);
    if (this.geld < inleg) return false;
    this.staat.geld -= inleg;
    this.staat.vastgoed.push(id);
    this.bank.erbij('hypotheek', som, n, { pand: id });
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
  /** het dividend sinds de vorige keer; geeft hoeveel euro erbij kwam */
  dividend(tik = tikNu()) {
    const { beurs } = this.staat,
      was = beurs.tot,
      euro = verreken(beurs, tik),
      bij = this.sandbox || !Number.isSafeInteger(this.geld + euro) ? 0 : euro;
    this.staat.geld += bij;
    // Zonder aandelen valt er niets te bewaren.
    if (beurs.tot !== was && Object.keys(beurs.bezit).length) this.bewaarNu();
    return bij;
  }
  /** Aandelen kopen, of verkopen met n onder nul; geeft wat er bij je geld komt, of niets als het niet kan. */
  handel(id, n, tik = tikNu()) {
    // eerst het dividend over wat je had, zodat kopen vlak erna niets extra's oplevert
    this.dividend(tik);
    const euro = handel(this.staat.beurs, id, n, this.sandbox ? Infinity : this.geld, tik);
    if (euro === null) return null;
    if (!this.sandbox) this.staat.geld += euro;
    this.bewaarNu();
    return this.sandbox ? 0 : euro;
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
    const geld = (missie ? MISSIE.geld : 0) + bij * BAAL;
    this.werkte('loonwerk');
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
  /** je ingehuurde chauffeur bracht zoveel vrachten: jij krijgt de opbrengst, hij zijn loon. Geeft wat jij overhoudt */
  ingehuurd(vrachten) {
    if (this.sandbox || !Number.isSafeInteger(vrachten) || vrachten <= 0) return 0;
    const over = vrachten * (MISSIES.gelekipper.loon - CHAUFFEUR);
    this.werkte('loonwerk');
    this.verdien(over);
    return over;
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
    if (bij) this.werkte('loonwerk');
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
  /** een bosbrand geblust met de Chinook */
  bosbrand(sterren) {
    return this.beloon(sterren * BOSBRAND, 'bosbrand');
  }
  /** drones neergehaald met de F-35 */
  drones(sterren) {
    return this.beloon(sterren * DRONES, 'drones');
  }
  /** een wagen klaar in de wagenbouw */
  wagen(sterren, soort) {
    return this.beloon(sterren * WAGEN[soort], 'wagen');
  }
  /** een klant geholpen in de bakkerij; ster 3 = alles was goudbruin */
  brood(stuks, vlug, ster) {
    return this.beloon(stuks * BAKKER.stuk + (vlug ? BAKKER.vlug : 0) + (ster > 2 ? BAKKER.goud : 0), 'bakker');
  }
  /** een boeket gebonden en verkocht in de bloemenwinkel */
  boeket(stuks, vlug) {
    return this.beloon(stuks * BOEKET.stuk + (vlug ? BOEKET.vlug : 0), 'bloemist');
  }
  /** een klant van het tankstation geholpen; ster 3 = zonder vergissing */
  tankstation(vlug, ster) {
    return this.beloon(TANKSTATION.klant + (vlug && TANKSTATION.vlug) + (ster > 2 && TANKSTATION.goed), 'tankstation');
  }
  /** een boek uitgeleend of teruggezet; ster 3 = meteen de goede kast en de goede letter */
  bibliotheek(vlug, ster) {
    return this.beloon(BIBLIOTHEEK.boek + (vlug && BIBLIOTHEEK.vlug) + (ster > 2 && BIBLIOTHEEK.goed), 'bibliotheek');
  }
  /** een fiets gemaakt; ster 3 = het lek op tijd gezien, het goede onderdeel en precies hard genoeg gepompt */
  fietsenmaker(vlug, ster) {
    return this.beloon(
      FIETSENMAKER.fiets + (vlug && FIETSENMAKER.vlug) + (ster > 2 && FIETSENMAKER.goed),
      'fietsenmaker',
    );
  }
  /** een dier beter gemaakt; ster 3 = goed geteld, het goede middel en het goede lekkers */
  dierenarts(vlug, ster) {
    return this.beloon(DIERENARTS.dier + (vlug && DIERENARTS.vlug) + (ster > 2 && DIERENARTS.goed), 'dierenarts');
  }
  /** een klant geholpen in de ijssalon; ster 3 = precies wat hij vroeg, koud = gegeven voor het smolt */
  ijssalon(vlug, ster, koud) {
    return this.beloon(
      IJSSALON.klant + (vlug && IJSSALON.vlug) + (ster > 2 && IJSSALON.lekker) + (koud && IJSSALON.koud),
      'ijssalon',
    );
  }
  /** een gast geholpen in het pannenkoekenhuis; ster 3 = goudbruin, gevangen en met het goede erop */
  pannenkoek(vlug, ster, schoon) {
    return this.beloon(
      PANNENKOEK.gast + (vlug && PANNENKOEK.vlug) + (ster > 2 && PANNENKOEK.lekker) + (schoon && PANNENKOEK.schoon),
      'pannenkoek',
    );
  }
  /** een klant geholpen bij de drogist; ster 3 = precies goed gemengd, cadeau = ook ingepakt */
  drogist(vlug, ster, cadeau) {
    return this.beloon(
      DROGIST.klant + (vlug && DROGIST.vlug) + (ster > 2 && DROGIST.lekker) + (cadeau && DROGIST.cadeau),
      'drogist',
    );
  }
  /** een klant geholpen in de kledingwinkel; ster 3 = alles goed, naad = ook de zoom genaaid */
  kledingwinkel(vlug, ster, naad) {
    return this.beloon(
      KLEREN.klant + (vlug && KLEREN.vlug) + (ster > 2 && KLEREN.tevreden) + (naad && KLEREN.naad),
      'kledingwinkel',
    );
  }
  /** een gast geholpen in het eethuis; ster 3 = goed belegd en goed gebakken, schoon = geen vuile borden */
  eethuis(vlug, ster, schoon) {
    return this.beloon(EET.gast + (vlug && EET.vlug) + (ster > 2 && EET.lekker) + (schoon && EET.schoon), 'eethuis');
  }
  /** een klant geholpen in de slagerswinkel; stuks = hoeveel soorten vlees */
  slager(stuks, vlug, precies, schoon) {
    return this.beloon(
      SLAGER.klant +
        stuks * SLAGER.stuk +
        (vlug && SLAGER.vlug) +
        (precies && SLAGER.precies) +
        (schoon && SLAGER.schoon),
      'slagerswinkel',
    );
  }
  /** een klant geholpen in de boekwinkel; ster 3 = in een keer het goede boek */
  boek(cadeau, vlug, ster) {
    return this.beloon(
      BOEK.klant + (cadeau && BOEK.cadeau) + (vlug && BOEK.vlug) + (ster > 2 && BOEK.raak),
      'boekwinkel',
    );
  }
  /** een klant geholpen bij de kapper; ster 3 = precies wat hij wilde, schoon = de vloer was geveegd */
  knip(verf, vlug, ster, schoon) {
    const { klant, mooi } = KNIP;
    return this.beloon(
      klant + (verf && KNIP.verf) + (vlug && KNIP.vlug) + (ster > 2 && mooi) + (schoon && KNIP.schoon),
      'kapper',
    );
  }
  /** een klant geholpen in de snackbar; ster 3 = alles was goudbruin */
  snack(stuks, vlug, ster) {
    return this.beloon(stuks * SNACK.stuk + (vlug ? SNACK.vlug : 0) + (ster > 2 ? SNACK.goud : 0), 'snackbar');
  }
  /** boodschappen gedaan en betaald in de supermarkt */
  boodschappen(stuks, vlug) {
    return this.beloon(stuks * BOODSCHAP.stuk + (vlug ? BOODSCHAP.vlug : 0), 'boodschappen');
  }
  /** een taxirit of rondvlucht is klaar; geeft wat je krijgt */
  taxi(euro, bedrijf = 'taxi') {
    if (this.sandbox) return 0;
    this.werkte(bedrijf);
    this.verdien(euro);
    return euro;
  }
  /** Eén betaling voor de hele fietsronde, samen met de bijgewerkte lijst van brievenbussen. */
  krant(speler) {
    if (!this.mag('fiets')) return null;
    const wat = bezorg(this.staat.vierklank, speler);
    if (!wat) return null;
    if (wat === 'klaar' && !this.sandbox) this.verdien(KRANTLOON);
    else this.bewaarNu();
    return wat;
  }
  /** een pakje is afgegeven: het loon en welke pakjes al weg zijn gaan in een keer de opslag in */
  pakje() {
    if (this.sandbox) this.bewaarNu();
    else this.verdien(PAKJE);
    return this.sandbox ? 0 : PAKJE;
  }
  /** de koeien zijn gevoerd */
  voer(sterren) {
    return this.beloon(sterren * STER, 'voeren');
  }
  /** er is gewerkt bij dit bedrijf van de dorpsbeurs; dat steunt de koers, zie beursnieuws.js */
  werkte(bedrijf) {
    if (bedrijf && !this.sandbox) this.meldBeurs(bedrijf, WERK);
  }
  meldBeurs(bedrijf, soort, keer = 1, tik = tikNu()) {
    const { nieuws } = this.staat.beurs;
    nieuws.bron ||= nieuweBron();
    if (!NIEUWS.meld(nieuws.bron, bedrijf, soort, tik, keer)) return false;
    NIEUWS.veeg(tik);
    nieuws.regels = NIEUWS.eigen(nieuws.bron);
    this.bewaarNu();
    return true;
  }
  /** zorgen voor de koeien: id = de opdracht */
  vee(id, sterren) {
    return this.beloon(sterren * VEE, id);
  }
  /** een klus voor een andere boer; vanaf trede 2 (zie TREDEN in loonwerk.js) krijg je de vierwielgestuurde trekker erbij */
  loonwerk(geld, trede = 0) {
    if (trede >= 2 && !this.voltooid('vakman')) this.staat.missies.vakman = { beloning: 0, op: Date.now() };
    return this.beloon(geld, 'loonwerk');
  }
  beloon(geld, eerste) {
    if (geld > 0) this.werkte(WERKT[eerste]);
    if (eerste && !this.voltooid(eerste)) {
      this.staat.missies[eerste] = { beloning: EERSTE, op: Date.now() };
      geld += EERSTE;
    }
    if (geld) this.verdien(geld);
    return geld;
  }
}
