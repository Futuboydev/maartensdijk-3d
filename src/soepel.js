// Rekenwerk achter de automatische beeldkwaliteit: wanneer weet je genoeg, hoeveel moet eraf, en wat lukte de vorige keer.
const GENOEG = 70, // zoveel beelden voor een rustig oordeel
  WEEK = 7 * 24 * 3600 * 1000,
  TRAAG = 24, // meer milliseconden per beeld dan dit is niet vloeiend
  KLEINST = 0.6, // kleiner dan dit deel van de beeldmaat wordt het te onscherp
  STANDEN = ['laag', 'midden', 'hoog', 'ultra'];

const midden = (t) => [...t].sort((a, b) => a - b)[t.length >> 1];
/** Genoeg beelden om te oordelen? Loopt het slecht, dan hoef je daar niet zeventig trage beelden op te wachten. */
function klaar(t, stand) {
  if (t.length >= GENOEG) return true;
  if (t.length < 6) return false;
  const som = t.reduce((a, b) => a + b, 0),
    m = midden(t);
  // van zeer hoog ga je in een keer terug, en dat onthoudt hij een week: dan wel zeker weten
  if (stand === 'ultra') return som > 2000 && m > 40;
  return som > (m > 40 ? 1500 : 800) && m > TRAAG;
}
/** de resolutie waarmee een beeld van m milliseconden er ongeveer 20 kost, in een of twee stappen */
const kleiner = (schaal, m, bodem) =>
  Math.max(bodem, schaal * Math.min(m > 34 ? 0.86 : 0.93, Math.max(0.6, Math.sqrt(20 / m))));
/** van zeer hoog terug: hoe trager, hoe verder */
const terug = (m) => (m > 150 ? 'laag' : m > 34 ? 'midden' : 'hoog');

/** Onthoudt een week wat deze computer aankon, zodat een volgend bezoek niet weer hapert. */
export const geheugen = (bewaar, nu = Date.now) => ({
  lees() {
    const q = bewaar.lees('soepel', null),
      oud = nu() - q?.op;
    return STANDEN.includes(q?.stand) && oud >= 0 && oud < WEEK ? q.stand : null;
  },
  /** met welke resolutie en beeldmaat hij op die stand eindigde */
  fijn(stand) {
    const q = this.lees() === stand ? bewaar.lees('soepel', null) : null,
      deel = (v) => (v >= 0.4 && v <= 1 ? v : null);
    return { schaal: deel(q?.schaal), krimp: deel(q?.krimp) ?? 1 };
  },
  zet(stand, schaal, krimp) {
    bewaar.zet('soepel', { stand, schaal, krimp, op: nu() });
  },
});

/**
 * Houdt het beeld vloeiend: eerst minder beeldpunten rekenen, pas daarna een lichtere stand. Wat te zwaar bleek onthoudt hij een
 * tijd. Anders probeert hij het telkens opnieuw, en hapert het spel om de paar tellen.
 */
export class Regelaar {
  constructor() {
    this.t = [];
    this.hoger = true; // mag er nog een zwaardere stand geprobeerd worden?
    this.wacht = 0;
    this.nieuw(0);
  }
  /** andere stand of iets anders waardoor de oude metingen niet meer gelden */
  nieuw(nu) {
    this.t.length = 0;
    this.wacht = nu + 1200;
    this.goed = this.slecht = 0;
    this.plafond = Infinity; // bij deze resolutie ging het mis
    this.tot = 0;
    this.rust = 60000;
    this.groot = Infinity; // bij deze beeldmaat ging het mis, tot een tijd
    this.grootTot = 0;
  }
  /** een beeld van dt milliseconden; geeft de middelste tijd zodra er genoeg zijn, anders 0 */
  voeg(dt, nu, stand) {
    if (nu < this.wacht) return 0;
    this.t.push(dt);
    if (!klaar(this.t, stand)) return 0;
    const s = this.t.sort((a, b) => a - b);
    this.m = s[s.length >> 1];
    this.piek = s[Math.floor(s.length * 0.86)];
    this.t = [];
    return this.m;
  }
  /** wat er moet gebeuren na een meting: { schaal }, { krimp } of { stand }, of niets */
  oordeel(nu, { stand, schaal, top, tik, krimp = 1 }) {
    const { m, piek } = this,
      i = STANDEN.indexOf(stand);
    if (m > TRAAG) {
      this.goed = 0;
      if (stand === 'ultra') {
        // zeer hoog is vooral zwaar in driehoeken, daar helpt een lagere resolutie niet: meteen terug
        this.hoger = false;
        return { stand: terug(m) };
      }
      this.wacht = nu + 500;
      // op de lichtste stand kan er alleen nog resolutie af
      const bodem = m > 34 || i === 0 ? 0.46 : 0.56;
      if (schaal > bodem) {
        this.plafond = schaal * 0.97;
        this.tot = nu + this.rust;
        this.rust *= 2;
        this.slecht = 0;
        return { schaal: kleiner(schaal, m, bodem) };
      }
      if (i > 0 && (m > 42 || (m > 28 && ++this.slecht >= 2))) {
        this.hoger = false;
        return { stand: STANDEN[i - 1] };
      }
      // gladmaken en gloed gaan over het hele beeld: op de lichtste stand helpt alleen nog een kleiner beeld
      if (i === 0 && krimp > KLEINST) {
        this.groot = krimp * 0.97;
        this.grootTot = nu + this.rust;
        this.rust *= 2;
        return { krimp: Math.max(KLEINST, krimp * 0.84) };
      }
      return null;
    }
    this.slecht = 0;
    if (m >= 17.6 || piek >= 21) this.goed = 0;
    else if (++this.goed >= 2) {
      this.goed = 0;
      this.wacht = nu + 500;
      if (nu > this.grootTot) this.groot = Infinity;
      if (krimp < 1 && krimp < this.groot) {
        const k = Math.min(1, krimp / 0.84);
        if (k <= this.groot) return { krimp: k > 0.97 ? 1 : k };
      }
      if (nu > this.tot) this.plafond = Infinity;
      const hoogst = Math.min(top, this.plafond);
      if (schaal < hoogst - 0.01) return { schaal: Math.min(hoogst, schaal * 1.07) };
      if (schaal > top - 0.02 && this.hoger && i < 2 && !(tik && i > 0)) return { stand: STANDEN[i + 1] };
    }
    return null;
  }
}
