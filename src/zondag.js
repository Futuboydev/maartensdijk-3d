// De week in het spel en de kerkdienst op zondag: welke dag het is, hoe ver de dienst is en waar de man met de collectezak loopt.
// Weet niets van beeld, geluid of geld. Elke speler heeft zijn eigen week, ook als je samen speelt.
import { DAGDUUR } from './daglicht.js';
import { BANKEN } from './kerk.js';

export const DAGEN = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
const BEWAREN = 5, // zoveel seconden spel tussen twee keer bewaren
  OPEN = [7, 22]; // tussen deze uren zit de kerk vol

export class Week {
  /** stand = wat er bewaard is; dag 1 is een maandag, elke zevende dag is zondag */
  constructor(stand, bewaar = () => {}) {
    this.dag = Number.isSafeInteger(stand?.dag) && stand.dag > 0 ? stand.dag : 1;
    this.gespeeld = stand?.gespeeld >= 0 && Number.isFinite(stand.gespeeld) ? stand.gespeeld : 0;
    this.bewaar = bewaar;
    this.sinds = 0;
  }
  get naam() {
    return DAGEN[(this.dag - 1) % 7];
  }
  get zondag() {
    return this.dag % 7 === 0;
  }
  /** nachten slapen tot het zondag is */
  get nog() {
    return (7 - (this.dag % 7)) % 7;
  }
  /** geeft of er een nieuwe dag begint; klok = Dagklok */
  tik(dt, klok) {
    if (!(dt > 0) || !Number.isFinite(dt)) return false;
    this.gespeeld += dt;
    this.sinds += dt;
    const auto = klok.keuze === 'auto',
      nacht = auto && this.tijd > klok.tijd;
    this.tijd = auto ? klok.tijd : undefined;
    // Met een stilstaande klok telt de speeltijd. Korte beurten halen middernacht nooit, dus ook die tellen op; de halve minuut
    // extra voorkomt dat dezelfde middernacht twee keer telt.
    const nieuw = nacht || this.gespeeld >= DAGDUUR + (auto ? 30 : 0);
    if (nieuw) {
      this.dag++;
      this.gespeeld = 0;
    }
    if (nieuw || this.sinds >= BEWAREN) this.schrijf();
    return nieuw;
  }
  schrijf() {
    this.sinds = 0;
    this.bewaar({ dag: this.dag, gespeeld: Math.round(this.gespeeld) });
  }
  /** zit de kerk vol? Wie de klok stilzet, kan op zondag altijd */
  open(klok) {
    return this.zondag && (klok.keuze !== 'auto' || (klok.uur >= OPEN[0] && klok.uur < OPEN[1]));
  }
}

export const RIJEN = Math.round((BANKEN.tot - BANKEN.van) / BANKEN.stap) + 1,
  /** de vrije plek voor jou: de rij, rechts langs het gangpad */
  JOUWRIJ = 5,
  PLAATS = { l: BANKEN.van + JOUWRIJ * BANKEN.stap + 0.24, r: BANKEN.r0 + 0.32 };

const RIJTIJD = 2.4, // seconden per rij
  LOOPT = 0.6, // en daarvan loopt hij zo lang
  WACHT = 45, // zo lang houdt hij de zak voor je op
  AANTAL = 10; // geboden

/** Waar de man met de collectezak is na t seconden: { rij, l, loopt 0..1, kant -1 of 1, uit 0..1 }. Hij begint voorin. */
export function collectant(t) {
  const n = Math.min(RIJEN - 1, Math.floor(t / RIJTIJD)),
    s = Math.min(RIJTIJD, t - n * RIJTIJD),
    k = Math.min(1, s / LOOPT),
    rij = RIJEN - 1 - n,
    q = Math.max(0, (s - LOOPT) / (RIJTIJD - LOOPT)); // eerst links, dan rechts
  return {
    rij,
    l: BANKEN.van + (rij + 1 - k) * BANKEN.stap + 0.62,
    loopt: k < 1 ? Math.sin(k * Math.PI) : 0,
    kant: q < 0.5 ? -1 : 1,
    uit: Math.abs(Math.sin(q * 2 * Math.PI)),
  };
}
/** dan staat de zak voor jouw neus */
export const BIJJOU = (RIJEN - 1 - JOUWRIJ) * RIJTIJD + LOOPT + (RIJTIJD - LOOPT) * 0.535;

export class Dienst {
  constructor() {
    this.stop();
  }
  /** leeg, wacht (de kerk zit vol en wacht op jou), welkom, gebod, collecte, vraag, rond, slot en na */
  stop() {
    Object.assign(this, { fase: 'leeg', t: 0, nr: 0, zit: false, gezegd: false });
  }
  begin() {
    this.stop();
    this.fase = 'wacht';
  }
  get bezig() {
    return !['leeg', 'wacht', 'na'].includes(this.fase);
  }
  /** waar de collectant is, of niets als hij niet rondgaat */
  get zak() {
    return ['collecte', 'vraag', 'rond'].includes(this.fase) ? collectant(this.t) : null;
  }
  mag(l, r) {
    return this.fase !== 'leeg' && !this.zit && Math.abs(l - PLAATS.l) < 1.1 && Math.abs(r) < BANKEN.r0 + 0.1;
  }
  zitten() {
    this.zit = true;
    if (this.fase === 'wacht') this.ga('welkom');
  }
  /** sta je op, dan wacht de dienst op je; de collecte begint daarna van voren af aan */
  opstaan() {
    this.zit = this.gezegd = false;
    if (this.fase === 'vraag') this.fase = 'collecte';
    if (this.fase === 'collecte') this.t = 0;
  }
  ga(fase) {
    Object.assign(this, { fase, t: 0, gezegd: false });
  }
  /** je gaf iets, of niets: de zak gaat verder */
  antwoord() {
    if (this.fase !== 'vraag') return false;
    this.fase = 'rond';
    this.t = BIJJOU;
    return true;
  }
  /** stil = de dominee is uitgesproken. Geeft wat er nu gebeurt: de naam van een fase, of niets */
  tik(dt, stil) {
    if (!this.zit) return null;
    const { fase } = this;
    if (['welkom', 'gebod', 'slot'].includes(fase)) {
      if (!this.gezegd) {
        this.gezegd = true;
        return fase;
      }
      if (!stil) return null;
      if (fase === 'welkom') this.nr = 0;
      else if (fase === 'gebod' && ++this.nr < AANTAL) {
        this.gezegd = false;
        return null;
      }
      this.ga({ welkom: 'gebod', gebod: 'collecte', slot: 'na' }[fase]);
      return this.fase === 'gebod' ? null : this.fase;
    }
    if (fase === 'vraag') {
      this.over -= dt;
      return this.over < 0 && this.antwoord() ? 'verder' : null;
    }
    if (fase === 'collecte') {
      this.t = Math.min(BIJJOU, this.t + dt);
      if (this.t < BIJJOU) return null;
      this.fase = 'vraag';
      this.over = WACHT;
      return 'vraag';
    }
    if (fase === 'rond' && (this.t += dt) > RIJEN * RIJTIJD) this.ga('slot');
    return null;
  }
}
