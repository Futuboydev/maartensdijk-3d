// Meerijden als reiziger: op het perron instappen, bij het raam zitten en aan het eind van het spoor met de andere trein terug.
// Doet zich voor als een gebouw waar je in zit, zie HZ in app.js.
import { Coupe, stoel, ZITTING } from './coupe.js';
import { schuif } from './reizigers.js';
import { t } from './taal.js';
import { BAK } from './trein.js';

const $ = (s) => document.querySelector(s),
  WAGEN = 1, // het tweede rijtuig van voren
  SCHUIN = 1.05, // zo ver kijk je naar opzij als je gaat zitten
  KEER = 260; // zoveel meter voor het eind van het spoor stap je over

export class Reisbezoek {
  /** op = zie huizenAan in app.js */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op, naam: '', trein: true });
    this.K = { opStoel: () => this.oog };
    this.oog = { x: 0, y: 0, z: 0 };
    this.t = null;
    $('#rs_kant').onclick = () => this.kant();
    $('#rs_stop').onclick = () => this.naarBuiten();
  }
  get binnen() {
    return !!this.t;
  }
  get zit() {
    return this.binnen;
  }
  /** de trein die hier met open deuren staat, als je er op het perron naast staat */
  bij() {
    const { S, op } = this,
      T = op.lijn();
    if (this.binnen || !T?.aan || !op.vrij() || !op.rustig()) return null;
    const q = T.perron.op(S.x, S.z),
      trein = q && T.stellen[q[0].b];
    if (!trein || trein.rijd || trein.v > 0 || !(trein.deur > 0.6)) return null;
    return q[1] < trein.s && q[1] > trein.s - trein.n * BAK ? trein : null;
  }
  doe() {
    const trein = this.bij();
    if (!trein) return false;
    this.in(trein);
    this.op.melding(
      this.duim
        ? t('Goede reis! Veeg om rond te kijken. Met Andere kant ga je bij het andere raam zitten.')
        : t('Goede reis! Met C ga je bij het andere raam zitten, met Q stap je uit.'),
      6000,
    );
    return true;
  }
  get duim() {
    return matchMedia('(pointer: coarse)').matches;
  }
  in(trein) {
    const { M, S, op } = this;
    try {
      this.coupe ||= new Coupe(M);
    } catch (e) {
      console.error(e);
      return op.melding(t('De trein wil nu niet mee. Probeer het later nog eens.'), 3000);
    }
    if (!this.binnen) this.terug = { x: S.x, z: S.z, kijk: S.kijk };
    this.los();
    this.t = trein;
    this.T = this.T && this.T.stellen.includes(trein) ? this.T : op.lijn(); // de spoorlijn van deze trein
    trein.binnen = true;
    trein.zitBak = WAGEN;
    this.gezien = trein.deur > 0;
    // aan de kant van het dorp
    this.opzij = trein.b ? -1 : 1;
    const k = trein.bak[WAGEN];
    op.deur({ x: k.x, z: k.z, kijk: k.kijk - this.opzij * SCHUIN }, false);
    this.kijk = k.kijk;
    S.hoogte = -0.06;
    document.body.classList.add('treint');
    $('#reisstand').hidden = false;
    this.coupe.g.visible = true;
    this.T.halte.reizigers.weg = false;
    op.knop.hidden = true;
    this.plaats();
  }
  los() {
    if (this.t) Object.assign(this.t, { binnen: false, zitBak: 0 });
    this.t = null;
  }
  /** aan het andere raam gaan zitten */
  kant() {
    if (!this.binnen) return;
    this.opzij *= -1;
    this.S.kijk = this.kijk - this.opzij * SCHUIN;
    this.S.hoogte = -0.06;
    this.M.belVers = true;
    this.plaats();
  }
  /** toetsen die nu alleen voor de trein zijn; geeft of het er een was */
  toets(code) {
    if (!this.binnen) return false;
    if (code === 'KeyC') this.kant();
    else if (code === 'KeyQ' || (code === 'KeyE' && this.perron)) this.naarBuiten();
    else return ['KeyR', 'KeyX', 'KeyH', 'KeyJ', 'KeyK', 'KeyF', 'KeyE', 'KeyZ', 'KeyI', 'KeyV', 'KeyB'].includes(code);
    return true;
  }
  /** staat de trein met open deuren bij het perron? */
  get perron() {
    return this.binnen && this.t.v === 0 && this.t.deur > 0.6;
  }
  uit() {
    if (!this.binnen) return;
    this.los();
    this.coupe.g.visible = false;
    this.T.halte.reizigers.weg = true;
    document.body.classList.remove('treint');
    $('#reisstand').hidden = true;
    this.M.belVers = true;
  }
  /** bij het perron stap je daar uit, anders sta je weer waar je instapte */
  naarBuiten() {
    if (!this.binnen) return;
    const { t: trein, perron } = this,
      T = this.T,
      p = T.perron.L[trein.b],
      kant = p.kant || 1, // links of rechts van het spoor
      // de deur achter in het rijtuig, waar je het dichtst bij zit
      u = perron && p.l.op(trein.s - (WAGEN + 0.5) * BAK + 5.7, 2.6 * kant, {});
    this.uit();
    this.op.melding('', 1);
    this.op.deur(perron ? { x: u.x, z: u.z, kijk: Math.atan2(kant * u.dz, -kant * u.dx) } : this.terug, false);
  }
  tik(dt) {
    const { op, S } = this;
    if (!this.binnen) {
      const mag = !!this.bij();
      if (op.knop.hidden === mag) op.knop.hidden = !mag;
      return;
    }
    const { T } = this;
    if (!T.aan) return this.naarBuiten();
    if (this.t.s > this.t.l.lang - KEER) this.overstappen(T);
    if (S.pad?.rx || S.pad?.ry) {
      S.kijk -= S.pad.rx * dt * 2;
      S.hoogte = Math.max(-1.2, Math.min(1.2, S.hoogte - S.pad.ry * dt * 1.5));
    }
    this.plaats();
    if (this.perron && !this.gezien) {
      this.gezien = true;
      op.melding(
        this.duim
          ? t('Station {0}. Druk op Uitstappen, of blijf zitten.', T.perron.naam)
          : t('Station {0}. Druk op E om uit te stappen, of blijf zitten.', T.perron.naam),
        9000,
      );
    }
    const snel = t('{0} km/u', Math.round(this.t.v * 3.6)),
      q = $('#rs_snel');
    if (q.textContent !== snel) q.textContent = snel;
  }
  /** hier houdt het spoor op: verder met de trein terug, die bij het station weer stopt */
  overstappen(T) {
    const t2 = T.stellen[1 - this.t.b];
    t2.vorige = 0; // na soort 0 komt soort 1: de stoptrein
    T.begin(t2);
    t2.s = KEER;
    T.tik(0);
    this.in(t2);
    this.op.melding(t('Eindpunt. Je zit nu in de trein terug naar {0}.', T.perron.naam), 6000);
  }
  /** jij en het rijtuig schuiven mee met de bak */
  plaats() {
    const { S, oog } = this,
      k = this.t.bak[WAGEN],
      [a, y, o] = stoel(this.opzij),
      vx = -Math.sin(k.kijk),
      vz = -Math.cos(k.kijk);
    oog.x = k.x + vx * a - vz * o;
    oog.z = k.z + vz * a + vx * o;
    oog.y = y;
    S.kijk += Math.atan2(Math.sin(k.kijk - this.kijk), Math.cos(k.kijk - this.kijk));
    this.kijk = k.kijk;
    S.x = oog.x;
    S.z = oog.z;
    S.h = 0;
    this.coupe.zet(k, this.t.nr, this.t.deur || 0, this.T.perron.L[this.t.b].kant);
    schuif(this.T.halte.reizigers, k, this.t.nr, ZITTING, performance.now() / 1000);
  }
}
