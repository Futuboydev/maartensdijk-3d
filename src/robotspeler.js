// Een robot die meespeelt zoals een andere speler: hij loopt, fietst en rijdt door het dorp, werkt voor zijn geld, koopt er
// voertuigen en panden van, komt bij je langs en racet mee. Voor de anderen in de kamer is hij een gewone speler: hij stuurt
// dezelfde berichten, zie verbinding.js. Weet niets van beeld, internet of de pagina.
import { Kadaster } from './eigenaar.js';
import { maakStand } from './samen.js';
import { FASE, SamenRace } from './samenrace.js';
import { Progressie, VASTGOED, VOERTUIGEN } from './progressie.js';
import { WEGMODELLEN } from './wegmodellen.js';
import { GANG, pad } from './robotweg.js';
import { volg } from './weg.js';
import { t } from './taal.js';

const klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  hoekje = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  STAND = 50, // zoveel ms tussen twee standen, net als een speler
  TEL = 1000, // en tussen twee keer zijn saldo
  STIL = 45000, // zo lang zegt een robot daarna niets meer
  DICHTBIJ = 90, // zo dicht bij jou begint hij aan een bezoek te voet
  KIJKT = 45, // meters vooruit letten op wie er voor hem rijdt
  // wat hij per keer verdient, hetzelfde als jij: zie dorp.js en progressie.js
  LOON = { fabriek: [80, 100, 120, 140], vracht: { Tolakkerweg: 55, Maertensplein: 200 }, gras: 120 };

/** wat een robot onthoudt tot je weer speelt */
export const leeg = () => ({ geld: 0, voertuigen: [], vastgoed: [], missies: {}, stand: {} });

export class Robotspeler {
  /**
   * W = de wereld zoals een robot die kent, zie robots.js: { wegen, vast(x, z), hoogte(x, z), streep(x, z, kijk), anderen(),
   * plekken, werk, race(id, van, keer, n), vrij(id), sandbox, praat(robot) }
   * staat = wat er bewaard is, zet(staat) = bewaren, lijn(d) = een bericht naar de kamer
   */
  constructor(W, { staat, zet, lijn, toeval = Math.random, klok = () => performance.now() }) {
    Object.assign(this, { W, lijn, toeval, klok });
    this.PR = new Progressie({
      sandbox: W.sandbox,
      bewaar: { lees: () => staat, zet: (_, s) => zet(s) },
    });
    this.KD = new Kadaster((id) => this.PR.draaiTerug(id));
    this.id = null;
    this.x = this.z = this.y = 0;
    this.kijk = this.v = this.rem = this.wacht = 0;
    this.soort = 'loop';
    this.stuur = 0;
    this.kamer = []; // nummers van de anderen
    this.mensen = new Map(); // nummer -> { x, z, soort, geld }
    this.R = new SamenRace(
      { nodig: (id, n) => (this.nodigt = id === null ? null : [id, n, 0.7 + toeval() * 1.4]) },
      () => this.W.klok(this.R.ik?.[0]),
    );
    this.standT = this.telT = this.stilT = -Infinity;
    this.langs = klok() + 20000 + toeval() * 60000; // wanneer hij weer eens bij je langs mag
    this.begin(this.dag());
  }
  /** een ander script: vanaf hier doet hij iets anders */
  begin(script) {
    this.script?.return();
    this.script = script;
    this.script.next();
  }
  /** hij staat ineens ergens anders */
  zet(x, z, kijk = 0) {
    Object.assign(this, { x, z, kijk, v: 0, soort: 'loop', y: this.W.hoogte(x, z) });
  }
  kans(k) {
    return this.toeval() < k;
  }
  kies(rij) {
    return rij[Math.floor(this.toeval() * rij.length)];
  }
  ver(p) {
    return Math.hypot(p.x - this.x, p.z - this.z);
  }
  // ---- wat er binnenkomt en wat hij zelf stuurt ----
  hoor(d) {
    if (Number.isInteger(d.jij)) this.id = d.jij;
    if (Array.isArray(d.wie)) {
      this.kamer = d.wie.filter((n) => n !== this.id);
      for (const n of this.mensen.keys()) if (!this.kamer.includes(n)) this.mensen.delete(n);
      for (const n of [...this.R.A.keys()]) if (!this.kamer.includes(n)) this.R.eraf(n);
    }
    for (const [n, s] of d.s || []) this.ken(n, { x: s[2], z: s[4], y: s[3], kijk: s[5], v: s[8], soort: s[0] });
    for (const [n, w] of d.saldi || [])
      this.ken(n, { geld: w.geld, robot: !!w.robot, bezit: w.sandbox ? [] : w.bezit || [] });
    if (d.saldi)
      this.KD.kijk(
        { id: this.id, robot: true },
        [...this.mensen].map(([id, { robot, bezit }]) => ({ id, robot, saldo: { bezit } })),
        this.klok(),
      );
    for (const [n, b] of d.races || []) this.R.hoor(n, b);
    for (const [n, tekst] of d.chats || []) if (!this.mensen.get(n)?.robot) this.W.gehoord(this, n, tekst);
  }
  ken(n, wat) {
    this.mensen.set(n, Object.assign(this.mensen.get(n) || {}, wat));
  }
  /** iets zeggen in de chat; een robot praat niet door */
  zeg(tekst, altijd = false) {
    const nu = this.klok();
    if (!altijd && nu - this.stilT < STIL) return;
    this.stilT = nu;
    this.lijn({ chat: tekst });
  }
  get vermogen() {
    return (
      this.PR.geld +
      this.PR.staat.voertuigen.reduce((s, k) => s + VOERTUIGEN[k].prijs, 0) +
      this.PR.staat.vastgoed.reduce((s, k) => s + VASTGOED[k].prijs, 0)
    );
  }
  bericht(nu) {
    const auto = WEGMODELLEN.includes(this.soort),
      { v } = this;
    if (this.los) return this.los(nu); // tijdens een race bepaalt het parcours waar hij is
    return maakStand(auto ? 'auto' : this.soort, nu, {
      x: this.x,
      y: this.y,
      z: this.z,
      kijk: this.kijk,
      vaart: v,
      extra: auto
        ? [this.stuur, this.rem, 0, WEGMODELLEN.indexOf(this.soort), 0]
        : this.soort === 'fiets'
          ? [v > 0.4 && !this.rem ? 1 : 0, 0, 0, 0, 0]
          : this.soort === 'trekker'
            ? [this.stuur, this.rem, 0, 1, 0]
            : [],
    });
  }
  tik(dt, nu = this.klok()) {
    if (this.nodigt) this.antwoord(dt, nu);
    try {
      if (this.script.next(dt).done) this.begin(this.dag());
    } catch (e) {
      console.warn('robot', e);
      this.los = null;
      this.begin(this.dag());
    }
    this.y = this.W.hoogte(this.x, this.z);
    if (this.id === null) return;
    const brief = this.R.tik(nu, this.kamer);
    if (brief) this.lijn({ race: brief });
    if (nu - this.standT >= STAND) {
      this.standT = nu;
      this.lijn({ ik: this.bericht(nu) });
    }
    if (nu - this.telT >= TEL) {
      this.telT = nu;
      this.lijn({ saldo: this.saldo });
    }
  }
  get saldo() {
    const { PR } = this;
    return {
      geld: PR.sandbox ? 0 : PR.geld,
      sandbox: PR.sandbox,
      stoel: 0,
      robot: true,
      hp: this.hp,
      bezit: [...PR.staat.vastgoed],
    };
  }
  // ---- racen ----
  antwoord(dt, nu) {
    if ((this.nodigt[2] -= dt) > 0) return;
    const [, n] = this.nodigt;
    this.nodigt = null;
    if (!this.R.vraag) return;
    if (!this.W.kanRacen(n)) return this.R.nee(this.id, nu);
    this.R.ja(this.id, nu);
    this.begin(this.race());
  }
  /** meedoen met de race waar hij ja op zei */
  *race() {
    const { R } = this,
      { ik } = R,
      [van, keer, n] = ik,
      B = this.W.race(van + '/' + keer, n),
      a = B.erbij(this.id);
    this.los = (nu) => B.stand(a, nu);
    try {
      yield* this.duur(0.4 + this.toeval() * 0.8);
      if (R.ik !== ik) return;
      R.staat();
      while (R.ik === ik && R.bezig) {
        yield;
        if (R.ik !== ik || R.begint === null) continue;
        R.ver(a.s);
        if (a.klaar) {
          const plaats = 1 + R.anderen.filter((q) => q.fase === FASE.binnen && q.tijd < a.klaar).length;
          R.binnen(a.klaar);
          this.PR.race(n, plaats);
          if (this.kans(0.6))
            this.zeg(t(plaats === 1 ? 'Eerste! Wil je een nieuwe kans?' : 'Goed gereden. De volgende win ik.'), true);
        }
      }
      // nog even uitrijden
      if (a.klaar) yield* this.duur(7);
    } finally {
      this.los = null;
      B.eraf(this.id);
      const p = B.lucht ? this.W.plekken.find((q) => q.naam === 'Weilanden') || this.W.plekken[0] : a;
      this.zet(p.x, p.z, a.kijk || 0);
    }
  }
  /** zelf iemand uitdagen */
  daagUit(n) {
    this.R.roep(this.id, n, this.klok());
    this.begin(this.race());
  }
  // ---- de dag van een robot ----
  *duur(s) {
    while (s > 0) s -= yield;
  }
  *sta(s, naar) {
    this.v = this.rem = 0;
    this.soort = 'loop';
    while (s > 0) {
      const dt = yield;
      s -= dt;
      if (!naar) continue;
      const p = naar();
      if (p) this.draai(Math.atan2(this.x - p.x, this.z - p.z), dt, 4);
    }
  }
  draai(wil, dt, hoe = 8) {
    this.kijk += hoekje(wil - this.kijk) * (1 - Math.exp(-dt * hoe));
  }
  *dag() {
    yield;
    for (;;) {
      this.PR.huurinkomsten();
      if (this.moet) {
        // je riep hem, of hij komt kennismaken
        this.moet = false;
        yield* this.bezoek();
        continue;
      }
      yield* this.koop();
      yield* this[this.klus()]();
      yield* this.sta(1.5 + this.toeval() * 3);
    }
  }
  /** wat gaat hij doen: wie achterop raakt werkt harder, wie ver voor ligt doet het rustig aan */
  klus() {
    if (this.jij && this.klok() > this.langs && this.W.magLangs(this)) return 'bezoek';
    const wij = this.vermogen + 60,
      jij = this.rijkste + 60,
      werkt = this.PR.sandbox ? 0 : klem(1.05 - 0.45 * (wij / jij), 0.2, 0.85);
    // net als bij jou: een vracht of gras rijden kan pas met een eigen wagen
    const werk = [
      ...(this.W.kanWerken ? ['fabriek', 'fabriek'] : []),
      ...(this.W.kanWerken && this.PR.mag('vrachtwagen') ? ['vracht'] : []),
      ...(this.PR.mag('trekker') ? ['gras'] : []),
    ];
    if (werk.length && this.kans(werkt)) return this.kies(werk);
    return this.kies(['wandel', 'ritje', 'wandel']);
  }
  /** wat de rijkste mens in de kamer heeft, met zijn panden erbij */
  get rijkste() {
    return Math.max(
      0,
      ...[...this.mensen.values()]
        .filter((p) => !p.robot)
        .map((p) => (p.geld || 0) + (p.bezit || []).reduce((s, id) => s + (VASTGOED[id]?.prijs || 0), 0)),
    );
  }
  /** de dichtstbijzijnde mens die buiten op de grond is */
  get jij() {
    let b = null;
    for (const [id, p] of this.mensen) {
      if (p.robot || p.x === undefined || !this.W.opGrond(p)) continue;
      const d = this.ver(p);
      if (!b || d < b.d) b = { ...p, id, d };
    }
    return b;
  }
  /** het snelste waar hij mee weg kan, voor zoveel meter */
  *koop() {
    const { PR } = this,
      wens = [];
    if (PR.sandbox) return;
    for (const [id, { prijs }] of Object.entries(VOERTUIGEN))
      if (!PR.eigen(id) && !['f35', 'chinook', 'heli'].includes(id)) wens.push(['koop', id, prijs]);
    for (const [id, { prijs }] of Object.entries(VASTGOED))
      if (!PR.bezitVastgoed(id) && this.W.vrij(id, this)) wens.push(['koopVastgoed', id, prijs]);
    wens.sort((a, b) => a[2] - b[2]);
    const [doe, id, prijs] = wens[0] || [];
    // hij houdt altijd wat over
    if (!doe || PR.geld < prijs * 1.15 + 10 || !PR[doe](id)) return;
    if (doe === 'koopVastgoed') this.KD.gekocht(id, this.mensen.keys(), this.klok());
    this.nieuw = [doe, id, this.klok()]; // daar vertelt hij nog over
    yield* this.sta(2.5);
    this.zeg(
      doe === 'koop'
        ? t('Gekocht: {0}!', t(VOERTUIGEN[id].naam))
        : t('Gekocht op Munda: {0}, {1}.', t(VASTGOED[id].naam), VASTGOED[id].buurt),
      true,
    );
  }
  vervoer(ver) {
    const { PR } = this,
      heeft = (k) => PR.eigen(k);
    if (ver < 160) return 'loop';
    const L = ['auto', 'motorfiets'].filter(heeft);
    if (ver > 350 && L.length) return this.kies(L);
    return heeft('fiets') ? 'fiets' : L.length && ver > 350 ? L[0] : 'loop';
  }
  /** ergens heen, met alles wat daarbij hoort: naar de straat lopen, rijden, en het laatste stuk weer te voet */
  *ga(naar, met = this.vervoer(this.ver(naar))) {
    const { wegen, vast } = this.W;
    if (this.ver(naar) < 45 && (met === 'loop' || this.ver(naar) < 25)) {
      const P = pad(vast, this, naar);
      if (P) return yield* this.volgPad(P);
    }
    const route = wegen.route(this, naar, GANG[met]);
    if (route) {
      while (!route.reken(70)) yield;
      const p = route.op(0);
      if (this.ver(p) > 0.4) yield* this.volgPad(pad(vast, this, p) || [p]);
      if (!(yield* this.rijd(route, met))) return false;
    }
    if (this.ver(naar) > 1.2) {
      const P = pad(vast, this, naar);
      if (P) yield* this.volgPad(P);
    }
    return this.ver(naar) < 4;
  }
  /** te voet van punt naar punt */
  *volgPad(P) {
    this.soort = 'loop';
    this.rem = 0;
    for (const p of P) {
      let geduld = 3;
      for (;;) {
        const d = this.ver(p);
        if (d < 0.25) break;
        const dt = yield,
          wil = Math.atan2(this.x - p.x, this.z - p.z);
        this.draai(wil, dt);
        // staat er iemand voor zijn neus, dan wacht hij even
        const voor =
            geduld > 0 &&
            this.W.anderen(this).some((q) => {
              const dx = q.x - this.x,
                dz = q.z - this.z,
                e = Math.hypot(dx, dz);
              return e < 0.5 + q.maat[0] / 2 && -(dx * Math.sin(wil) + dz * Math.cos(wil)) > 0.2;
            }),
          hard = voor ? 0 : GANG.loop.hard;
        if (voor) geduld -= dt;
        this.v += klem(hard - this.v, -4 * dt, 3 * dt);
        const s = Math.min(d, this.v * dt);
        this.x -= Math.sin(wil) * s;
        this.z -= Math.cos(wil) * s;
      }
    }
    this.v = 0;
  }
  /** wie rijdt of loopt er voor hem op zijn route: { gat, v, s, o, maat } of niets */
  voor(route, s, wijk, met) {
    let kop = null;
    for (const q of this.W.anderen(this)) {
      if (Math.abs(q.x - this.x) + Math.abs(q.z - this.z) > KIJKT * 1.3) continue;
      const b = route.bij(q.x, q.z, s, 0, KIJKT);
      if (!b || b[2] > 7 || b[0] <= s) continue;
      const gat = b[0] - s - (met.lang + q.maat[0]) / 2;
      if (kop && gat > kop.gat) continue;
      const hier = route.op(b[0], wijk, (this.p ||= {}));
      if (Math.abs(b[1] - hier.o) > (met.breed + q.maat[1]) / 2 + 0.35) continue;
      kop = { gat, v: Math.max(0, (q.vx || 0) * hier.dx + (q.vz || 0) * hier.dz), s: b[0], o: b[1], maat: q.maat };
    }
    return kop;
  }
  /** een route afrijden; onwaar = hij kwam er niet door */
  *rijd(route, soort) {
    const met = GANG[soort],
      q = {};
    let s = 0,
      wijk = 0,
      doel = 0, // zoveel meter opzij, om iemand heen
      voorbij = 0,
      kijk = null;
    this.soort = soort;
    this.v = this.wacht = 0;
    while (s < route.lang - 0.4) {
      const dt = yield;
      route.op(s, wijk, q);
      let kop = this.voor(route, s, doel || wijk, met);
      const streep = met === GANG.loop ? null : this.W.streep(this.x, this.z, q.kijk);
      if (streep !== null) {
        const gat = streep - met.lang / 2;
        // remt hij niet meer op tijd, dan rijdt hij door
        if (gat > -0.8 && (this.voorRood || gat > (this.v * this.v) / (2 * met.rem))) {
          this.voorRood = true;
          if (!kop || gat < kop.gat) kop = { gat, v: 0, rood: true };
        }
      } else this.voorRood = false;
      volg(this, kop, dt, Math.max(0.6, q.v), met.trek, met.rem);
      if (kop?.rood) this.wacht = 0; // voor de trein heeft hij alle tijd
      if (this.wacht > 3 && kop && !kop.rood && !doel) {
        // eromheen, aan de kant met de meeste ruimte
        const r = route.rand[klem(Math.round(kop.s / route.d), 0, route.n - 1)],
          opzij = (met.breed + kop.maat[1]) / 2 + 0.6,
          o = route.op(kop.s).o,
          L = [kop.o - opzij, kop.o + opzij].filter((k) => k > r.links - 0.2 && k < r.rechts + 0.2);
        if (L.length) {
          doel = L.sort((a, b) => Math.abs(a - o) - Math.abs(b - o))[0] - o;
          voorbij = kop.s + met.lang + 2;
        }
      }
      if (this.wacht > 16) return false;
      if (doel && s > voorbij) doel = 0;
      const was = wijk;
      wijk += klem(doel - wijk, -0.55 * this.v * dt, 0.55 * this.v * dt);
      s += this.v * dt;
      route.op(s, wijk, q);
      this.x = q.x;
      this.z = q.z;
      const schuin = this.v > 0.2 ? Math.atan2(wijk - was, this.v * dt) : 0,
        wil = q.kijk - schuin;
      kijk ??= wil;
      const oud = kijk;
      kijk += hoekje(wil - kijk) * (1 - Math.exp(-dt * 9));
      this.kijk = kijk;
      // de voorwielen staan zoals de bocht het vraagt
      const krom = this.v > 0.5 ? hoekje(kijk - oud) / (this.v * dt || 1) : 0;
      this.stuur += (klem(Math.atan(krom * 2.7), -0.6, 0.6) - this.stuur) * (1 - Math.exp(-dt * 8));
      if (soort === 'loop') this.PR.loop(this.v * dt);
    }
    this.v = this.stuur = 0;
    this.soort = 'loop';
    return true;
  }
  *wandel() {
    const L = this.W.plekken.filter((p) => this.ver(p) > 30 && this.ver(p) < (this.PR.eigen('fiets') ? 900 : 420));
    yield* this.ga(
      this.kies(L.length ? L : this.W.plekken),
      this.PR.eigen('fiets') && this.kans(0.6) ? 'fiets' : 'loop',
    );
    yield* this.sta(3 + this.toeval() * 6);
  }
  *ritje() {
    const L = this.W.plekken.filter((p) => this.ver(p) > 500);
    yield* this.ga(this.kies(L.length ? L : this.W.plekken));
    yield* this.sta(2 + this.toeval() * 5);
  }
  /** werken bij 1906 */
  *fabriek() {
    const { werk } = this.W;
    if (!(yield* this.ga(werk))) return;
    this.soort = 'weg';
    yield* this.duur(65 + this.toeval() * 30); // zo lang doet een mens er ook over
    this.soort = 'loop';
    this.verdien(this.kies(LOON.fabriek), 'slagerij');
  }
  /** een vracht van 1906 naar het dorp */
  *vracht() {
    const { werk, plekken } = this.W;
    if (!(yield* this.ga(werk))) return;
    yield* this.sta(3);
    const naam = this.kies(Object.keys(LOON.vracht)),
      doel = plekken.find((p) => p.naam === naam),
      route = doel && this.W.wegen.route(this, doel, GANG.vrachtwagen);
    if (!route) return;
    while (!route.reken(70)) yield;
    if (!(yield* this.rijd(route, 'vrachtwagen'))) return;
    this.soort = 'vrachtwagen';
    yield* this.duur(4);
    this.verdien(LOON.vracht[naam], 'slagerij');
  }
  /** met de trekker een vracht gras wegbrengen */
  *gras() {
    const van = this.W.plekken.find((p) => p.naam === 'Boerderij'),
      tot = this.kies(this.W.plekken.filter((p) => ['Tolakkerweg', 'Tuinlaan', 'Dorpskerk'].includes(p.naam)));
    if (!van || !tot || !(yield* this.ga(van))) return;
    const route = this.W.wegen.route(this, tot, GANG.trekker);
    if (!route) return;
    while (!route.reken(70)) yield;
    if (!(yield* this.rijd(route, 'trekker'))) return;
    this.soort = 'trekker';
    yield* this.duur(5);
    this.verdien(LOON.gras, 'loonwerk');
  }
  /** zijn werk telt op de dorpsbeurs net zo mee als het jouwe */
  verdien(som, bedrijf) {
    if (this.PR.sandbox) return;
    this.PR.werkte(bedrijf);
    this.PR.verdien(som);
  }
  /** bij jou langs: gedag zeggen, en soms uitdagen voor een race */
  *bezoek() {
    const wie = this.jij;
    this.langs = this.klok() + 260000 + this.toeval() * 240000;
    if (!wie) return;
    this.bijJou = true;
    try {
      yield* this.naarJou(wie);
    } finally {
      this.bijJou = false;
    }
  }
  *naarJou(wie) {
    const waar = () => {
      const p = this.mensen.get(wie.id);
      return p && this.W.opGrond(p) ? p : null;
    };
    // jij loopt intussen door: hij kiest een paar keer opnieuw waar hij heen moet
    for (let keer = 0; keer < 4; keer++) {
      const p = waar();
      if (!p) return;
      if (this.ver(p) < 5) break;
      yield* this.ga(this.naast(p), this.ver(p) < DICHTBIJ ? 'loop' : undefined);
    }
    const p = waar();
    if (!p || this.ver(p) > 12) return;
    this.W.groet(this, p);
    yield* this.sta(5 + this.toeval() * 5, waar);
  }
  /** een plek naast iemand, waar hij niet in de weg staat */
  naast(p) {
    const a = Math.atan2(this.x - p.x, this.z - p.z);
    for (const d of [0, 0.7, -0.7, 1.5, -1.5, 2.4, -2.4, Math.PI]) {
      const x = p.x + Math.sin(a + d) * 2.6,
        z = p.z + Math.cos(a + d) * 2.6;
      if (!this.W.vast(x, z)) return { x, z };
    }
    return p;
  }
}
