// De robots die meespelen: hoeveel het er zijn, wat ze van het dorp weten, en hun plek in de kamer. Ze draaien in de browser van
// wie de kamer maakte. Speel je alleen, dan is er een kamer zonder internet, zie Verbinding.lokaal. Wat een robot doet staat in
// robotspeler.js, hoe hij racet in robotrace.js.
import { afstand2Batch } from './afstandwasm.js';
import { Robotspeler, leeg } from './robotspeler.js';
import { GANG, Robotwegen } from './robotweg.js';
import { Robotrace } from './robotrace.js';
import { BANEN } from './racebaan.js';
import { RINGEN } from './samenrace.js';
import { PLEK, SOORTEN } from './samen.js';
import { FABRIEK, ingangen } from './ingangen.js';
import { VASTGOED, VOERTUIGEN } from './progressie.js';
import { MAAT } from './medespeler.js';
import { t } from './taal.js';

const GEWOON = 2, // zoveel robots doen er mee als je niets kiest
  GROND = ['loop', 'fiets', 'auto', 'trekker'].map((s) => SOORTEN.indexOf(s)),
  STAP = 0.1, // langer dan dit is een beeld nooit in een keer
  UITDAGEN = 540000, // hooguit eens in de zoveel ms daagt een robot je uit
  RONDOM = [-1500, 780, -640, 960], // buiten het dorp komen ze niet verder dan dit: van en tot x, van en tot z
  VANDAAR = 60; // meters vanaf de weg: verder weg komen robots niet bij je langs

/** de lijn van een robot naar de spil van de kamer; doet zich voor als die van een ander via internet */
class Lijntje {
  constructor(robot) {
    Object.assign(this, { robot, open: false, H: {} });
  }
  on(wat, f) {
    (this.H[wat] ||= []).push(f);
  }
  seint(wat, d) {
    for (const f of this.H[wat] || []) f(d);
  }
  send(d) {
    this.robot.hoor(d);
  }
  close() {
    if (!this.open) return;
    this.open = false;
    this.robot.id = null;
    this.seint('close');
  }
}

export class Robots {
  /**
   * M = Motor, V = Leven, SM = Samenspel, bewaar = opslag, sandbox, plekken en wegen van het dorp
   * op = { banen: parcoursen die al uitgerekend zijn, vrij(): heb je je handen vrij, jij(): { geld, voertuigen, x, z } }
   */
  constructor({ M, V, SM, bewaar, sandbox, plekken, wegen, op, toeval = Math.random, klok = () => performance.now() }) {
    Object.assign(this, { M, V, SM, bewaar, sandbox, op, toeval, klok });
    const oud = bewaar.lees('robots', null);
    this.aantal = Number.isInteger(oud?.n) ? Math.max(0, Math.min(PLEK - 1, oud.n)) : GEWOON;
    this.staten = Array.isArray(oud?.R) ? oud.R.slice(0, PLEK - 1) : [];
    this.R = []; // de robots die nu meedoen
    this.races = new Map();
    this.daagt = klok() + UITDAGEN / 2;
    this.laatst = klok();
    const vast = (x, z) => M.vast(x, z),
      W = (this.W = {
        sandbox,
        vast,
        hoogte: (x, z) => M.ophoging?.(x, z, 0) || 0,
        werk: { naam: FABRIEK.naam, x: FABRIEK.x, z: -FABRIEK.y },
        streep: (x, z, kijk) => this.streep(x, z, kijk),
        anderen: (r) => this.anderen(r),
        race: (sleutel, n) => this.race(sleutel, n),
        klok: (id) => (this.is(id) || !id ? 0 : SM.gasten.G.get(id)?.volger.doel || 0),
        // ringen vliegen en voetballen kunnen ze niet
        kanRacen: (n) => n < RINGEN && (!BANEN[n]?.a27 || !!M.dek),
        vrij: (id, r) => ![...r.mensen.values()].some((p) => p.bezit?.includes(id)),
        opGrond: (p) => GROND.includes(p.soort) && (p.y || 0) < 2.5 && W.wegen.bij(p.x, p.z).d < VANDAAR,
        magLangs: (r) => !this.R.some((q) => q !== r && q.bijJou) && op.vrij(),
        groet: (r, p) => this.groet(r, p),
        gehoord: (r, n, tekst) => this.gehoord(r, n, tekst),
      });
    this.kaart = () => {
      const buiten = !!M.buiten && M.wegennet,
        rondom = (w) => w.P.every(([x, z]) => x > RONDOM[0] && x < RONDOM[1] && z > RONDOM[2] && z < RONDOM[3]);
      this.buiten = !!buiten;
      W.wegen = new Robotwegen([...wegen, ...(buiten ? buiten.wegen.filter(rondom) : [])], vast);
      // waar robots zoal komen: plekken aan een straat, en de deuren van het dorp
      W.plekken = [...plekken, ...ingangen()]
        .map((p) => ({ naam: p.naam, x: p.x, z: -p.y }))
        .filter((p) => W.wegen.bij(p.x, p.z).d < 45);
      W.plekX = Float64Array.from(W.plekken, (p) => p.x);
      W.plekZ = Float64Array.from(W.plekken, (p) => p.z);
      // 1906 staat net buiten het dorp: daar kan een robot pas heen als dat land geladen is
      W.kanWerken = this.buiten;
    };
    this.kaart();
  }
  is(id) {
    return this.R.some((r) => r.id === id);
  }
  bewaarNu() {
    this.bewaar.zet('robots', { n: this.aantal, R: this.staten });
  }
  /** kies hoeveel robots er meedoen */
  zet(n) {
    this.aantal = Math.max(0, Math.min(PLEK - 1, n));
    this.bewaarNu();
    this.schik();
  }
  /** nieuwe robots beginnen ongeveer waar jij bent, anders is er geen wedstrijd */
  start(i) {
    if (this.staten[i]) return this.staten[i];
    const { geld, voertuigen } = this.op.jij(),
      s = leeg();
    if (this.bewaar.nul) return (this.staten[i] = s);
    s.geld = Math.round((geld * (0.65 + this.toeval() * 0.5)) / 5) * 5;
    s.voertuigen = voertuigen.filter((k) => VOERTUIGEN[k]?.prijs < 400 && this.toeval() < 0.75);
    return (this.staten[i] = s);
  }
  erbij() {
    const i = this.R.length,
      { SM, W } = this,
      jij = this.op.jij();
    let lijn;
    const r = new Robotspeler(W, {
      staat: this.start(i),
      zet: (s) => {
        this.staten[i] = s;
        this.bewaarNu();
      },
      lijn: (d) => lijn.open && lijn.seint('data', d),
      toeval: this.toeval,
      klok: this.klok,
    });
    lijn = r.lijntje = new Lijntje(r);
    // de eerste begint bij jou in de straat en komt gedag zeggen
    const waar = this.straatplek(i ? this.ergens(jij) : jij, i ? 0 : 55);
    r.zet(waar.x, waar.z, waar.kijk);
    r.moet = !i;
    SM.lijn.binnen(lijn);
    lijn.open = true;
    lijn.seint('open');
    if (r.id === null) return false;
    this.R.push(r);
    return true;
  }
  ergens(jij) {
    const plekken = this.W.plekken;
    const afstanden = afstand2Batch(this.W.plekX, this.W.plekZ, jij.x, jij.z);
    let aantal = 0;
    for (let i = 0; i < plekken.length; i++) if (afstanden[i] > 150 * 150) aantal++;
    let keuze = Math.floor(this.toeval() * aantal);
    for (let i = 0; i < plekken.length; i++) {
      if (afstanden[i] > 150 * 150 && keuze-- === 0) return plekken[i];
    }
    return plekken[0];
  }
  /** aan de kant van de straat, zoveel meter verderop */
  straatplek(p, meter) {
    const { wegen, plekken } = this.W;
    for (const naar of [...plekken].sort(() => this.toeval() - 0.5)) {
      if (Math.hypot(naar.x - p.x, naar.z - p.z) < meter + 60) continue;
      const route = wegen.route(p, naar, GANG.loop);
      if (!route || route.lang < meter + 5) continue;
      while (!route.reken(500));
      const q = route.op(meter);
      return { x: q.x, z: q.z, kijk: q.kijk };
    }
    return { x: p.x, z: p.z, kijk: 0 };
  }
  eraf() {
    const r = this.R.pop();
    r?.lijntje.close();
    return !!r;
  }
  /** een vriend wil erin en de kamer is vol: een robot maakt plaats */
  plaats() {
    return this.eraf();
  }
  /** is iedereen er, en niemand te veel? */
  schik() {
    const { SM } = this;
    this.R = this.R.filter((r) => r.lijntje.open && r.id !== null);
    if (!SM.aan && !SM.zoekt && this.aantal) SM.alleen();
    if (!SM.aan || SM.id !== 0) return;
    while (this.R.length > this.aantal) this.eraf();
    while (this.R.length < this.aantal && SM.lijn.ruimte) if (!this.erbij()) break;
    if (!this.aantal && !SM.code && !SM.zoekt) SM.stop();
  }
  /** je roept een robot: hij laat vallen waar hij mee bezig is */
  roep(id) {
    const r = this.R.find((q) => q.id === id);
    if (!r || r.los) return false;
    r.moet = true;
    r.begin(r.dag());
    r.zeg(t('Ik kom eraan.'), true);
    return true;
  }
  // ---- wat een robot van het dorp ziet ----
  streep(x, z, kijk) {
    for (const w of this.V?.trein?.overwegen || []) {
      if (!w.rood) continue;
      const d = w.streep(x, z, kijk);
      if (d !== null && d > -2 && d < 60) return d;
    }
    return null;
  }
  /** iedereen op straat, behalve hijzelf */
  anderen(r) {
    if (this.lijstT !== this.beurt) {
      this.lijstT = this.beurt;
      const { V } = this,
        vaart = (a) => ({ vx: -Math.sin(a.kijk) * a.v, vz: -Math.cos(a.kijk) * a.v }),
        L = [];
      if (V?.klaar && V.aan)
        for (const a of [...(V.verkeer.aan ? V.verkeer.L : []), ...(V.buiten?.stukken || [])])
          if (a.x !== undefined) L.push({ x: a.x, z: a.z, maat: a.maat, ...vaart(a) });
      for (const q of this.R)
        if (!q.los && q.soort !== 'weg') L.push({ r: q, x: q.x, z: q.z, maat: this.maat(q.soort), ...vaart(q) });
      for (const [id, p] of this.R[0]?.mensen || [])
        if (!this.is(id) && p.x !== undefined && GROND.includes(p.soort))
          L.push({ x: p.x, z: p.z, maat: MAAT[SOORTEN[p.soort]], ...vaart({ kijk: p.kijk, v: p.v || 0 }) });
      this.lijst = L;
    }
    return this.lijst.filter((q) => q.r !== r);
  }
  maat(soort) {
    const g = GANG[soort] || GANG.loop;
    return [g.lang, g.breed];
  }
  race(sleutel, n) {
    if (!this.races.has(sleutel)) {
      const { M, V, op } = this;
      this.races.set(
        sleutel,
        new Robotrace(n, {
          wegen: op.wegen(),
          vast: this.W.vast,
          hoogte: (x, z) => M.hoogte(x, z),
          banen: op.banen(),
          dek: () => M.dek,
          verkeer: () => (V?.klaar && V.aan ? V.snelweg.A.filter((a) => a.b === 1 && a.x !== undefined) : []),
        }),
      );
    }
    return this.races.get(sleutel);
  }
  // ---- praten ----
  groet(r, p) {
    const jij = p.geld ?? 0,
      ik = r.PR.geld,
      [doe, id, sinds] = r.nieuw || [],
      L = r.PR.sandbox
        ? [t('Hoi! Zin in een race?'), t('Hoi! Mooi weer om te vliegen.')]
        : doe && this.klok() - sinds < 400000
          ? doe === 'koop'
            ? [t('Kijk, dit is nieuw: {0}.', t(VOERTUIGEN[id].naam))]
            : [t('Ik heb nu een pand: {0}. Jij ook al?', t(VASTGOED[id].naam))]
          : ik > jij * 1.2 + 20
            ? [t('Hoi! Ik heb al €{0}. En jij?', ik), t('Ik sta voor. Bij 1906 kun je goed verdienen.')]
            : jij > ik * 1.2 + 20
              ? [t('Hoi! Jij staat voor. Niet lang meer.'), t('Hoe kom jij aan zoveel geld?')]
              : [t('Hoi! We staan bijna gelijk.'), t('Het is spannend. Wie koopt het eerste huis?')],
      zin = L[Math.floor(this.toeval() * L.length)];
    r.zeg(zin, true);
    const nu = this.klok();
    if (nu < this.daagt || !this.op.vrij()) return;
    this.daagt = nu + UITDAGEN;
    this.straks = { nu: nu + 5000, r };
  }
  /** iemand typt iets: de dichtstbijzijnde robot reageert */
  gehoord(r, n, tekst) {
    if (this.vraag?.tekst === tekst && this.vraag.n === n) return;
    this.vraag = { n, tekst, nu: this.klok() + 900 + this.toeval() * 900 };
  }
  reageer({ n, tekst }) {
    const p = this.R[0]?.mensen.get(n),
      vrij = this.R.filter((r) => !r.los),
      r = p?.x === undefined ? vrij[0] : vrij.sort((a, b) => a.ver(p) - b.ver(p))[0];
    if (!r) return;
    if (/\brac(e|en)\b/i.test(tekst)) this.daag(r);
    else if (/\b(kom|kom je|hier|come)\b/i.test(tekst)) this.roep(r.id);
    else if (/\b(hoi|hallo|hey|hé|hi|hello|yo|dag)\b/i.test(tekst)) r.zeg(t('Hoi!'), true);
    else if (/\b(geld|saldo|money|rijk)\b/i.test(tekst) && !r.PR.sandbox) r.zeg(t('Ik heb €{0}.', r.PR.geld), true);
  }
  /** een robot daagt je uit voor een korte race over de weg */
  daag(r) {
    const L = BANEN.map((b, i) => i).filter((i) => !BANEN[i].soort && !BANEN[i].a27);
    if (!r.los && !r.R.bezig) r.daagUit(L[Math.floor(this.toeval() * L.length)]);
  }
  /** elk beeld, en op de achtergrond elke tel */
  tik(dt) {
    const nu = this.klok();
    this.laatst = nu;
    this.schik();
    const { R, M } = this;
    if (!R.length) return;
    if (!this.buiten && M.buiten && M.wegennet) this.kaart();
    if (this.vraag && nu > this.vraag.nu) {
      const v = this.vraag;
      this.vraag = null;
      this.reageer(v);
    }
    if (this.straks && nu > this.straks.nu) {
      const { r } = this.straks;
      this.straks = null;
      if (R.includes(r) && this.op.vrij()) this.daag(r);
    }
    for (let over = Math.min(dt, 1.5); over > 1e-4; over -= STAP) {
      const h = Math.min(over, STAP);
      this.beurt = {};
      for (const [k, q] of this.races) this.tikRace(k, q, h, nu);
      for (const r of R) r.tik(h, nu);
    }
  }
  tikRace(sleutel, race, dt, nu) {
    const er = this.R.filter((r) => race.L.has(r.id));
    if (!er.length) return this.races.delete(sleutel);
    const [r] = er,
      tel = r.R.tel(nu),
      mensen = r.R.anderen
        .filter((a) => !this.is(a.id) && a.fase <= 4)
        .flatMap((a) => {
          const p = r.mensen.get(a.id);
          return p?.x === undefined ? [] : [{ ver: a.ver, x: p.x, z: p.z, v: p.v }];
        });
    race.tik(dt, tel === null ? null : -tel, mensen);
  }
  /** staat het tabblad op de achtergrond, of kijk je op de kaart, dan spelen ze door in stappen van een tel */
  hart() {
    const stil = (this.klok() - this.laatst) / 1000;
    if (stil > 0.6) this.tik(stil);
  }
}
