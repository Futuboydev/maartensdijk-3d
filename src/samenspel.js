// Samen spelen: verbindt de lijn met de andere spelers met de poppetjes in beeld, en stuurt door waar jij bent. Een andere
// speler is een mens via internet of een robot, zie robots.js; hier is dat hetzelfde.
import { tikNu } from './beurs.js';
import { NIEUWS } from './beursnieuws.js';
import { Verbinding } from './verbinding.js';
import { Gasten, eigenStand } from './gasten.js';
import { KLEUREN } from './samen.js';
import { SamenRace } from './samenrace.js';

const BEURT = 1 / 20; // zo vaak gaat jouw plek de lijn op

export class Samenspel {
  /**
   * vak = element voor de naambordjes, lees() = { M, S, R, weg } van dit moment
   * seintjes: erbij(id), eraf(id), eind(reden), anders() als er iets aan de kamer verandert, race = die van samenrace.js,
   * bal(id, b) = een bericht over de voetbalwedstrijd, balen(id, b) = over het balen halen, hart() = elke tel
   */
  constructor(M, vak, lees, seintjes, server) {
    Object.assign(this, { lees, seintjes });
    this.gasten = new Gasten(M, vak);
    this.race = new SamenRace(seintjes.race || {}, (id) => this.gasten.G.get(id)?.volger.doel);
    this.T = 0;
    this.naam = '';
    this.saldi = new Map();
    this.lijn = new Verbinding(
      {
        stand: (id, s) => {
          const nieuw = !this.gasten.G.has(id);
          this.gasten.stand(id, s, performance.now());
          if (nieuw) {
            this.gasten.G.get(id).roepnaam = this.saldi.get(id)?.naam;
            this.seintjes.erbij?.(id);
            this.seintjes.anders?.();
          }
        },
        brief: (id, b) => this.race.hoor(id, b),
        bal: (id, b) => this.seintjes.bal?.(id, b),
        balen: (id, b) => this.seintjes.balen?.(id, b),
        land: (id, b) => this.seintjes.land?.(id, b),
        haksel: (id, b) => this.seintjes.haksel?.(id, b),
        sporen: (L) => this.seintjes.sporen?.(L),
        treffer: (id, b) => this.seintjes.treffer?.(id, b),
        schade: (id, b) => this.seintjes.schade?.(id, b),
        vuur: (id, b) => this.seintjes.vuur?.(id, b),
        akker: (id, b) => this.seintjes.akker?.(id, b),
        bos: (id, b) => this.seintjes.bos?.(id, b),
        drones: (id, b) => this.seintjes.drones?.(id, b),
        chat: (id, b) => this.seintjes.chat?.(id, b),
        saldo: (id, b) => {
          const oud = this.saldi.get(id);
          const anders = oud?.naam !== b.naam || oud?.tikt !== b.tikt;
          this.saldi.set(id, b);
          // ook zonder robots en in je eentje weet je zo wat er op de beurs gebeurt; sandbox en gewoon spel blijven los
          if (b.nieuws && b.sandbox === this.lees().saldo.sandbox) NIEUWS.hoor(b.nieuws, tikNu());
          const g = this.gasten.G.get(id);
          if (g) {
            g.roepnaam = b.naam;
            g.hp = b.hp;
          }
          if (anders) this.seintjes.anders?.();
          this.gasten.robot(id, b.robot);
          this.gasten.draagt(id, b.kleren);
        },
        plaats: () => this.seintjes.plaats?.(),
        weg: (id) => {
          this.saldi.delete(id);
          this.race.eraf(id);
          this.gasten.weg(id);
          this.seintjes.eraf?.(id);
          this.seintjes.anders?.();
        },
        // staat het tabblad op de achtergrond, dan blijf je zo toch op je plek staan bij de anderen
        hart: () => {
          this.stuur();
          this.post();
          this.lijn.stuurSaldo(this.lees().saldo);
          this.seintjes.hart?.();
          this.seintjes.anders?.();
        },
        eind: (reden) => {
          this.race.leeg();
          this.wisTik?.();
          this.saldi.clear();
          this.gasten.leeg();
          this.seintjes.eind?.(reden);
          this.seintjes.anders?.();
        },
      },
      server,
    );
  }
  roepnaam(id) {
    return id === this.id ? this.naam : this.saldi.get(id)?.naam;
  }
  get aan() {
    return this.lijn.open;
  }
  get code() {
    return this.lijn.code;
  }
  get id() {
    return this.lijn.id;
  }
  /** alleen met robots, zonder internet */
  alleen() {
    this.wis();
    this.lijn.lokaal();
  }
  /** zoekt is waar zolang je een kamer maakt of zoekt */
  async zoekend(wat) {
    this.zoekt = true;
    try {
      return await wat();
    } finally {
      this.zoekt = false;
    }
  }
  maak() {
    // robots die al meespelen blijven in beeld
    if (!this.aan) this.wis();
    return this.zoekend(() => this.lijn.maak());
  }
  kom(code) {
    this.wis();
    return this.zoekend(() => this.lijn.kom(code));
  }
  wis() {
    this.wisTik?.();
    this.saldi.clear();
    this.gasten.leeg();
    this.race.leeg();
  }
  stop() {
    if (this.zoekt && this.aan) return this.lijn.stopZoeken();
    this.lijn.sluit();
    this.race.leeg();
    this.wisTik?.();
    this.saldi.clear();
    this.gasten.leeg();
    this.seintjes.anders?.();
  }
  /** iedereen in de kamer, jij eerst */
  get spelers() {
    if (!this.aan) return [];
    const maak = (id, g) => ({
      id,
      naam: KLEUREN[id][0],
      roepnaam: this.roepnaam(id),
      kleur: KLEUREN[id][1],
      x: g?.x,
      z: g?.z,
      soort: g?.soort,
      saldo: id === this.id ? this.lees().saldo : this.saldi.get(id),
      robot: this.isRobot(id),
    });
    return [maak(this.id), ...[...this.gasten.G].sort((a, b) => a[0] - b[0]).map(([id, g]) => maak(id, g))];
  }
  isRobot(id) {
    return !!this.saldi.get(id)?.robot;
  }
  /** zijn er andere mensen in de kamer, dus niet alleen robots? */
  get metMensen() {
    return this.aan && [...this.gasten.G.keys()].some((id) => !this.isRobot(id));
  }
  stuur() {
    this.lijn.stuur(eigenStand(performance.now(), this.lees()));
  }
  /** het briefje over de race, als dat weer de lijn op moet */
  post() {
    const b = this.race.tik(performance.now(), [...this.gasten.G.keys()]);
    if (b) this.lijn.stuurBrief(b);
  }
  tik(dt) {
    if (!this.aan) return;
    this.post();
    this.gasten.tik(dt, performance.now(), this.lees().weg);
    this.T += dt;
    if (this.T < BEURT) return;
    this.T %= BEURT;
    this.stuur();
  }
}
