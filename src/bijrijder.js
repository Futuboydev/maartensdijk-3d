// Een personeelslid op de trekker met de kipper, als jij zelf de hakselaar rijdt: hij rijdt naast je mee, brengt een volle vracht
// naar de kuilplaat, lost daar en komt terug. Hij geeft alleen gas en stuurt, zoals jij; het rijden en botsen doet boer.js.
import { bijAkker, UITRIT } from './akkerplek.js';
import { wegen } from './dubins.js';
import { uit } from './erf.js';
import { GRASKUIL, KUIL, MAIS, naKuil, NOORD, PERCEEL, inPerceel, uitPerceel } from './maisplek.js';

const { sin, cos, hypot, atan2, abs, min, max } = Math,
  hoek = (a) => atan2(sin(a), cos(a)),
  klem = (v, a, b) => max(a, min(b, v)),
  NAAST = 5.1, // meter opzij van de hakselaar
  VOOR = 5.6, // de trekker rijdt zover vooruit dat het midden van de bak naast de cabine komt
  DRAAI = 5.6, // draaicirkel
  STROOK = 2.8, // hier rijdt hij langs de maïs, gemeten vanaf de oostkant van het perceel
  HARD = 11.5, // m/s over het land en het erf
  WACHT = 35, // zo ver van de kuilplaat wacht hij als een ander de kipper rijdt
  VAST = 5, // zo lang komt hij niet vooruit voor we hem een stukje verder zetten
  WEG = 3, // zoveel seconden staat hij bij de inrit voor hij wegrijdt
  ACHTER = 19, // zo ver achter de hakselaar wacht de tweede trekker op zijn beurt
  GEDULD = 8, // en zo lang wacht jij op hem voor de maïs
  // van het maïsland de boerderij op, tussen de kuil en de lange stal door en van het noorden af over de kuil
  HEEN = [[191, 206], [184, 190], [176.5, 174], [170.5, 160], uit(80, 17.5), uit(72, 17.5), uit(62, 17)],
  // noordelijk van de kuilplaat om, en dan tussen de wanden door: maïs en gras hebben elk hun eigen vak
  VAK = {
    mais: {
      kuil: KUIL,
      punten: [uit(52, 16.5), uit(44, 14.5), uit(39.5, 8.5), uit(40.5, 2.5), uit(45.5, -0.8), uit(51, -1), uit(57, -1)],
    },
    gras: {
      kuil: GRASKUIL,
      punten: [
        uit(52, 17.7),
        uit(45, 17.6),
        uit(41, 15.9),
        uit(39.2, 11.9),
        uit(41, 7.9),
        uit(45, 6.3),
        uit(51, 6.3),
        uit(57, 6.3),
      ],
    },
  },
  over = ({ kuil }) => {
    const e = naKuil(13.5, kuil);
    return [e.x, e.z];
  },
  // van het hooiland over het gras langs de kop van de andere landen naar de boerderij
  KOP = [
    [222, 198],
    [208, 193.5],
    [194, 188],
    [183, 180.5],
    [175.5, 171],
  ],
  // hier draait hij van het hooiland die kant op
  KOPPEN = [
    [230, 200.5],
    [238, 203],
    [246, 205.5],
    [226, 208],
    [236, 211],
  ],
  NAAR_KOP = (72.5 * Math.PI) / 180,
  RAND = 14, // zo ver buiten het hooiland rijdt hij nog mee
  // van de kuil af rechtdoor het land op
  TERUG = [uit(85, 0.5), uit(96, 0), [183, 185], [190.5, 200]],
  // van je eigen akker achter de stal langs, en de weg tussen de lange stal en het land
  PAD = [
    [140, 160.5],
    [152, 162],
    [161, 162],
    [167.5, 158],
  ];

/** een vloeiende lijn door de punten, met een punt per meter */
export function vloeiend(P) {
  const uit = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b, c, d] = [P[i - 1] || P[i], P[i], P[i + 1], P[i + 2] || P[i + 1]],
      n = Math.ceil(hypot(c[0] - b[0], c[1] - b[1]));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      uit.push(
        [0, 1].map(
          (e) =>
            b[e] +
            0.5 *
              t *
              (c[e] - a[e] + t * (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e] + t * (3 * (b[e] - c[e]) + d[e] - a[e]))),
        ),
      );
    }
  }
  uit.push(P.at(-1));
  return uit;
}

/** is hij aan het kiepen, of schuift de opraapwagen leeg? */
const leegt = (W) => (W.zetLos ? W.lost || W.klep > 0 : W.wil || W.kiep > 0),
  /** is deze vracht eraf? */
  isLeeg = (W) => !leegt(W) && (W.zetLos ? !W.vol : !W.volGeladen);

export class Bijrijder {
  /** W = de kipper of de opraapwagen, H = de hakselaar, A = het werk op de akker (maiswerk.js) */
  constructor(M, W, H, A) {
    Object.assign(this, { M, W, H, A });
    this.achter = false; // laadt er een ander? Dan wacht hij achter de hakselaar, zie hakselteam.js
    this.wijk = false; // rijdt er in de kamer al iemand met een kipper? Dan wacht hij bij het erf
    this.stop();
  }
  /** jij rijdt weer zelf, of je bent uitgestapt */
  stop() {
    this.lijn = null;
    this.wat = 'mee'; // mee, heen, weg, lost of terug
    this.i = this.stil = this.wacht = this.klem = this.traag = 0;
    this.zij = 0; // aan welke kant van de hakselaar: 1 = links, -1 = rechts
    const t = this.W.trekker;
    if (t) Object.assign(t.in, { gas: 0, rem: 0, stuur: 0, hand: 0, tempo: null });
  }
  /** het vak van de kuilplaat voor wat er in de bak zit */
  get vak() {
    return VAK[this.W.inhoud] || VAK.mais;
  }
  volg(lijn, wat = this.wat) {
    this.lijn = lijn;
    this.wat = wat;
    this.i = this.stil = 0;
  }
  /** het stuur naar een punt, en deze vaart aanhouden */
  stuur(x, z, doel) {
    const t = this.W.trekker,
      dx = x - t.x,
      dz = z - t.z,
      mis = hoek(atan2(-dx, -dz) - t.kijk),
      wil = Math.atan((2 * t.wat.basis * sin(mis)) / max(2, hypot(dx, dz)));
    // ligt het punt achter hem, dan helemaal om
    t.in.stuur = abs(mis) > 1.6 ? -Math.sign(mis) : klem(-wil / t.wat.uitslag, -1, 1);
    t.in.tempo = { doel: max(0, doel), op: 1.8, af: 3.5 };
  }
  sta() {
    this.W.trekker.in.tempo = { doel: 0, op: 1.8, af: 3.5 };
  }
  /** langs de lijn; geeft of hij aan het eind is */
  langs(dt, hard = HARD) {
    const t = this.W.trekker,
      L = this.lijn,
      ver = (i) => hypot(L[i][0] - t.x, L[i][1] - t.z);
    while (this.i + 1 < L.length && ver(this.i + 1) <= ver(this.i) + 0.02) this.i++;
    const kijkt = 3 + abs(t.v) * 0.45,
      j = min(L.length - 1, this.i + Math.round(kijkt)),
      over = L.length - 1 - this.i;
    if (over < 1.5) return true;
    // langzamer voor een bocht, en op tijd voor het eind
    let bocht = 0;
    for (let k = this.i; k + 6 < L.length && k < this.i + 5 + abs(t.v) * 2; k += 2) {
      const r = (a, b) => atan2(L[b][0] - L[a][0], L[b][1] - L[a][1]);
      bocht = max(bocht, abs(hoek(r(k + 3, k + 6) - r(k, k + 3))) / 3);
    }
    const eind = this.wat === 'mee' ? 3 : 1.2;
    this.stuur(...L[j], min(hard, Math.sqrt(2.6 / max(bocht, 0.01)), eind + over * 0.45));
    // staat er iets in de weg, dan wacht hij; duurt het te lang, dan staat hij ineens een stukje verder
    this.stil = this.i === this.waar && hard > 1 ? this.stil + dt : 0;
    this.waar = this.i;
    if (this.stil > VAST) this.verder(j);
    return false;
  }
  /** er is geen doorkomen aan: een stukje verder op de lijn neerzetten, waar plek is */
  verder(j) {
    const t = this.W.trekker,
      L = this.lijn;
    this.stil = 0;
    for (let k = j + 4; k < L.length - 1; k += 2) {
      const kijk = atan2(L[k][0] - L[k + 1][0], L[k][1] - L[k + 1][1]);
      if (!t.past(...L[k], kijk)) continue;
      t.neerzetten(...L[k], kijk);
      this.i = k;
      return;
    }
  }
  // ---- naast de hakselaar ----
  /** aan deze kant naast de hakselaar, zoveel meter voor de vooras */
  plek(zij, v) {
    const [x, z] = this.H.uit(v, zij * NAAST);
    return { x, z, kijk: this.H.kijk };
  }
  /** aan welke kant is het land kaal en vrij? Bij twijfel blijft hij waar hij was */
  kiesZij() {
    const { A, M } = this,
      vol = (zij) => {
        let n = 0;
        for (const v of [-2, 1, 4, 7, 10])
          for (const l of [-1, 0, 1]) {
            const [x, z] = this.H.uit(v, zij * NAAST + l * 1.3);
            if (M.vast(x, z, 0)) n += 3;
            if (A.staat(x, z)) n++;
          }
        return n - (zij === this.zij ? 2 : 0);
      };
    return vol(1) <= vol(-1) ? 1 : -1;
  }
  /** rijdt hij er al goed naast of vlak achter? geeft [vooruit, opzij] vanaf de plek waar hij hoort, of niets */
  bijna(zij) {
    const { H } = this,
      t = this.W.trekker,
      p = this.plek(zij, VOOR),
      dx = t.x - p.x,
      dz = t.z - p.z,
      s = sin(H.kijk),
      c = cos(H.kijk),
      v = -s * dx - c * dz,
      l = -c * dx + s * dz;
    return abs(hoek(t.kijk - H.kijk)) < 0.6 && abs(l) < 2.4 && v > -22 && v < 7 ? [v, l] : null;
  }
  vrij(punten) {
    const { M, H } = this;
    let straf = 0;
    for (let i = 4; i < punten.length; i += 4)
      for (const [v, l] of [
        [3, 1.5],
        [3, -1.5],
        [0, 1.6],
        [0, -1.6],
      ]) {
        const { x, z, kijk } = punten[i],
          X = x - sin(kijk) * v - cos(kijk) * l,
          Z = z - cos(kijk) * v + sin(kijk) * l;
        if (M.vast(X, Z, 0) || H.raak(X, Z, 0)) return -1;
        if (!this.A.gras && this.A.staat(X, Z)) straf++;
      }
    return straf;
  }
  /** een weg naar vlak achter zijn plek naast de hakselaar; zonder weg geeft dit niets */
  aansluiten(zij) {
    const t = this.W.trekker;
    let beste = null;
    for (const v of this.achter ? [-ACHTER, -ACHTER - 6] : [VOOR - 2, VOOR - 7, VOOR - 13])
      for (const w of wegen({ x: t.x, z: t.z, kijk: t.kijk }, this.plek(this.achter ? 0 : zij, v), DRAAI)) {
        if (w.lang > 130) continue;
        const straf = this.vrij(w.punten);
        if (straf >= 0 && (!beste || w.lang + straf < beste.kost)) beste = { kost: w.lang + straf, punten: w.punten };
      }
    return beste?.punten.filter((_, i) => i % 2 === 0).map((p) => [p.x, p.z]);
  }
  /** achter de hakselaar aan, tot hij aan de beurt is */
  rijAchter(dt) {
    const { H } = this,
      t = this.W.trekker,
      ver = hypot(t.x - H.x, t.z - H.z);
    this.verdwaald = !this.opLand();
    if (this.lijn) {
      if (this.langs(dt, 5) || ver < ACHTER - 6) this.lijn = null;
      return;
    }
    this.sta();
    // de hakselaar wil er langs en hij staat ervoor: dan staat hij er ineens achter
    this.traag = this.A.inDeWeg && ver < ACHTER ? this.traag + dt : 0;
    if (this.traag > GEDULD) return this.zetNeer();
    this.wacht -= dt;
    if (this.wacht > 0 || ver < ACHTER + 14 || this.verdwaald || abs(H.stuur) > 0.16) return;
    this.wacht = 2.5;
    const L = this.aansluiten(this.zij || 1);
    if (L) this.volg(L);
    this.doel = null; // is hij aan de beurt, dan zoekt hij een nieuwe weg
  }
  mee(dt) {
    if (this.achter) return this.rijAchter(dt);
    const { H } = this,
      rijdt = abs(H.v) > 0.3,
      draait = abs(H.stuur) > 0.16 && rijdt;
    if (!draait || !this.zij) this.zij = this.kiesZij();
    // jij staat voor de maïs te wachten en hij komt er niet goed naast: dan staat hij er ineens recht
    const wacht = !!this.A.zelf?.stop && !this.A.naastJe && abs(this.W.trekker.v) < 0.5 && this.opLand();
    this.traag = wacht ? this.traag + dt : 0;
    if (this.traag > GEDULD) {
      this.traag = 0;
      return this.zetNeer();
    }
    const er = this.bijna(this.zij);
    if (er) {
      this.lijn = null;
      this.stil = 0;
      const p = this.plek(this.zij, VOOR + max(er[0], -4) + 6.5),
        // vlak langs de hakselaar, dus alleen naast elkaar als ze even hard gaan
        doel = max(0, H.v) - er[0] * 0.7;
      if (er[0] > 1.2 && H.v < 0.1) return this.sta();
      return this.stuur(p.x, p.z, klem(doel, 0, 5));
    }
    // buiten de akker of tijdens het keren wacht hij af waar jij heen gaat
    const ver = !this.opLand();
    this.verdwaald = ver;
    // jij ging naar je eigen akker: hij komt over het erf achter je aan
    if (this.A.opEigen && !this.opAkker(30))
      return this.A.buur ? this.bijInrit() : this.volg(this.naarAkker(), 'terug');
    if (ver || draait) {
      if (this.lijn && !ver) this.langs(dt, 3);
      else this.sta();
      return;
    }
    this.wacht -= dt;
    const doel = this.plek(this.zij, VOOR);
    if (this.wacht < 0 && (!this.lijn || !this.doel || hypot(doel.x - this.doel.x, doel.z - this.doel.z) > 4)) {
      this.wacht = 1.5;
      this.doel = doel;
      const L = this.aansluiten(this.zij);
      if (L) this.volg(L);
      this.klem = L ? 0 : this.klem + 1;
      // geen weg te vinden: na een paar keer kijken staat hij ineens achter je
      if (this.klem > 5) return this.zetNeer();
    }
    if (!this.lijn) return this.sta();
    if (this.langs(dt, 5)) this.lijn = null;
  }
  /** is de hakselaar op of vlak bij het land waar hij iets te doen heeft? */
  opLand() {
    const { H, A } = this;
    if (A.gras) {
      const [p, q] = A.hooi.naar(H.x, H.z);
      return p > -RAND && q > -RAND && p < A.hooi.breed + RAND && q < A.hooi.lang + RAND;
    }
    if (A.opEigen) return true;
    const [p, q] = inPerceel(H.x, H.z);
    return p >= -25 && q >= -12 && p <= PERCEEL.breed + 12 && q <= PERCEEL.lang + 12;
  }
  /** staat de trekker op het hooiland? Dan gaat hij langs de kop van de andere landen */
  get opHooiland() {
    const t = this.W.trekker,
      [p, q] = this.A.hooi.naar(t.x, t.z);
    return p > -3 && p < this.A.hooi.breed + 5 && q > -5 && q < this.A.hooi.lang + 5;
  }
  /** van het hooiland naar de kuilplaat */
  langsDeKop() {
    const t = this.W.trekker,
      begin = { x: t.x, z: t.z, kijk: t.kijk };
    let punten = null;
    // eerst draaien, met wat ruimte om te keren
    for (const [x, z] of KOPPEN) {
      punten = wegen(begin, { x, z, kijk: NAAR_KOP }, DRAAI).find((e) => e.lang < 260 && this.vrij(e.punten) === 0);
      if (punten) break;
    }
    const start = (punten?.punten || [begin]).filter((_, i) => i % 2 === 0).map((e) => [e.x, e.z]);
    return [...start, ...vloeiend([start.at(-1), ...KOP, ...HEEN.slice(3), ...this.vak.punten, over(this.vak)])];
  }
  /** en terug, tot een stukje bij de hakselaar vandaan */
  naarHooiland() {
    const { H } = this,
      t = this.W.trekker,
      eind = [236, 202.5],
      ver = hypot(H.x - eind[0], H.z - eind[1]),
      deel = max(0, ver - 30) / max(1, ver),
      tot = [eind[0] + (H.x - eind[0]) * deel, eind[1] + (H.z - eind[1]) * deel];
    return vloeiend([
      [t.x, t.z],
      [t.x - sin(t.kijk) * 6, t.z - cos(t.kijk) * 6],
      ...TERUG.slice(0, 2),
      ...KOP.slice(0, 4).reverse(),
      eind,
      ...(deel ? [tot] : []),
    ]);
  }
  /** hij kan er nergens langs: dan staat hij ineens achter de hakselaar; geeft of daar plek was */
  zetNeer() {
    const t = this.W.trekker,
      kant = this.zij || 1;
    for (const v of this.achter ? [-ACHTER, -ACHTER - 7, -ACHTER - 14] : [VOOR, VOOR - 6, VOOR - 14, VOOR - 22])
      for (const zij of this.achter ? [0, kant, -kant] : [kant, -kant]) {
        const p = this.plek(zij, v);
        if (!t.past(p.x, p.z, p.kijk)) continue;
        t.neerzetten(p.x, p.z, p.kijk);
        if (zij) this.zij = zij;
        this.klem = 0;
        this.lijn = null;
        this.traag = 0;
        return true;
      }
    return false;
  }
  // ---- heen en weer naar de kuilplaat ----
  /** van waar hij staat over de oostkant van de akker naar de boerderij */
  naarKuil() {
    if (this.opHooiland) return this.langsDeKop();
    if (this.A.buur && this.opAkker(30))
      return this.vanAkker({ ...this.A.buur, kijk: this.A.buur.kijk + Math.PI }, null);
    if (this.opAkker()) return this.vanAkker();
    return this.vanPerceel([...HEEN, ...this.vak.punten, over(this.vak)]);
  }
  /** is de trekker op je eigen akker? */
  opAkker(rand) {
    const t = this.W.trekker;
    return !!this.A.eigen && bijAkker(this.A.eigen, t.x, t.z, rand);
  }
  /** van je eigen akker achter de stallen langs naar de kuilplaat; liefst niet door de maïs */
  vanAkker(eind = null, verder = [...UITRIT.slice(1), ...PAD, ...HEEN.slice(4), ...this.vak.punten, over(this.vak)]) {
    const t = this.W.trekker,
      { eigen } = this.A,
      begin = { x: t.x, z: t.z, kijk: t.kijk },
      noord = atan2(-eigen.langs[0], -eigen.langs[1]),
      om = (q, kijk) => {
        const [p] = eigen.naar(t.x, t.z),
          [a, b] = eigen.uit(p, q);
        return { x: a, z: b, kijk };
      };
    eind ||= { x: UITRIT[0][0], z: UITRIT[0][1], kijk: noord };
    let beste = null;
    for (const tussen of [[], [om(eigen.lang + 3, noord)], [om(-3, noord + Math.PI)]]) {
      let punten = [begin],
        kost = 0;
      for (const doel of [...tussen, eind]) {
        let w = null;
        for (const e of wegen(punten.at(-1), doel, DRAAI)) {
          const straf = e.lang < 190 ? this.vrij(e.punten) : -1;
          if (straf >= 0 && (!w || e.lang + straf * 3 < w.kost)) w = { kost: e.lang + straf * 3, punten: e.punten };
        }
        kost += w ? w.kost : Infinity;
        if (w) punten = [...punten, ...w.punten.slice(1)];
      }
      if (kost < (beste?.kost ?? Infinity)) beste = { kost, punten };
    }
    const start = (beste?.punten || [begin]).filter((_, i) => i % 2 === 0).map((e) => [e.x, e.z]);
    return verder ? [...start, ...vloeiend([start.at(-1), ...verder])] : start;
  }
  /** op de akker van een ander: de weg naar de kuilplaat zie je niet, hij komt bij de inrit weer aanrijden */
  bijInrit() {
    const { x, z, kijk } = this.A.buur,
      t = this.W.trekker,
      vrij = [0, 5, 10, -5].find(
        (n) => t.past(x - cos(kijk) * n, z + sin(kijk) * n, kijk) && hypot(x - this.H.x, z - this.H.z) > 9,
      );
    if (vrij === undefined) return this.zetNeer();
    t.neerzetten(x - cos(kijk) * vrij, z + sin(kijk) * vrij, kijk);
    this.volg(null, 'mee');
  }
  /** en erheen: van het maïsland, of van de kuilplaat en het erf */
  naarAkker() {
    const t = this.W.trekker,
      [p, q] = inPerceel(t.x, t.z),
      in_ = [...UITRIT].reverse();
    if (p > -25 && q > -5 && p < PERCEEL.breed + 12)
      return this.vanPerceel([...HEEN.slice(0, 2), [174, 170], [165, 163.5], ...PAD.slice(0, 2).reverse(), ...in_]);
    return vloeiend([
      [t.x, t.z],
      [t.x - sin(t.kijk) * 6, t.z - cos(t.kijk) * 6],
      uit(86, 2),
      uit(90.5, 9),
      uit(89.5, 20),
      ...PAD.slice(0, 2).reverse(),
      ...in_,
    ]);
  }
  /** van het maïsland over de oostkant naar de boerderij, en dan langs deze punten */
  vanPerceel(verder) {
    const t = this.W.trekker,
      [p, q] = inPerceel(t.x, t.z),
      op = (pp, qq, kijk) => {
        const [x, z] = uitPerceel(pp, qq);
        return { x, z, kijk };
      },
      zuid = NOORD + Math.PI,
      kop = MAIS.q + MAIS.lang,
      begin = { x: t.x, z: t.z, kijk: t.kijk },
      /** de kortste vrije weg, ook langs een tussenpunt */
      kies = (tussen, eind) => {
        let punten = [begin];
        for (const doel of [...tussen, eind]) {
          const w = wegen(punten.at(-1), doel, DRAAI).find((e) => e.lang < 190 && this.vrij(e.punten) === 0);
          if (!w) return null;
          punten = [...punten, ...w.punten.slice(1)];
        }
        return punten;
      };
    let punten = null,
      van = q;
    // keren waar het kan: hier, of anders eerst rechtdoor tot voorbij de maïs
    for (const [tussen, qq] of [
      [[], q - 12],
      [[], q - 24],
      [[], q],
      [[op(p, kop + 1, NOORD)], kop - 2],
      [[op(p, kop + 4, NOORD)], kop],
      [[op(p, kop - 4, NOORD)], kop - 10],
      [[], kop - 5],
    ]) {
      van = max(6, qq);
      punten = kies(tussen, op(STROOK, van, zuid));
      if (punten) break;
    }
    const strook = [];
    for (let k = van - 8; k > 6; k -= 10) strook.push(uitPerceel(STROOK, k));
    const start = (punten || [begin]).filter((_, i) => i % 2 === 0).map((e) => [e.x, e.z]);
    return [...start, ...vloeiend([start.at(-1), ...strook, ...verder])];
  }
  naarVeld() {
    if (this.A.gras) return this.naarHooiland();
    if (this.A.opEigen) return this.naarAkker();
    const { H } = this,
      [, q] = inPerceel(H.x, H.z),
      noord = abs(hoek(H.kijk - NOORD)) < Math.PI / 2,
      tot = klem(noord ? q - 14 : q + 16, 4, MAIS.q + MAIS.lang + 6),
      strook = [];
    for (let k = 4; k < tot; k += 10) strook.push(uitPerceel(STROOK, k));
    strook.push(uitPerceel(STROOK, tot + 1));
    const t = this.W.trekker;
    return vloeiend([[t.x, t.z], [t.x - sin(t.kijk) * 6, t.z - cos(t.kijk) * 6], ...TERUG, ...strook]);
  }
  /** elk beeld, voor de trekker zelf rijdt */
  tik(dt) {
    const { W } = this,
      t = W.trekker;
    if (!t) return;
    t.motor = true;
    Object.assign(t.in, { gas: 0, rem: 0, hand: 0, turbo: 0 });
    if (this.wat === 'mee' && (W.volGeladen || this.wijk)) this.volg(this.naarKuil(), 'heen');
    if (this.wat === 'mee') return this.mee(dt);
    if (this.wat === 'heen') {
      if (this.A.buur && this.opAkker(30)) {
        if (!this.langs(dt)) return;
        this.weg = WEG;
        return this.volg(null, 'weg');
      }
      // boven de kuilplaat: stoppen zodra de achterkant er goed voor staat
      const [x, z] = W.uit(W.los, 0);
      if (hypot(x - this.vak.kuil.x, z - this.vak.kuil.z) < 1.2 || this.langs(dt)) {
        this.sta();
        this.wat = 'lost';
        this.stil = 0;
      }
      return;
    }
    if (this.wat === 'weg') {
      this.sta();
      if ((this.weg -= dt) > 0) return;
      this.opKuil();
      return (this.wat = 'lost');
    }
    if (this.wat === 'lost') {
      this.sta();
      if (isLeeg(W) && this.A.buur && this.A.opEigen) return this.bijInrit();
      if (isLeeg(W)) return this.volg(this.naarVeld(), 'terug');
      if (!leegt(W) && W.vol && abs(t.v) < 0.1 && !W.waarom()) {
        if (W.zetLos) W.zetLos(true);
        else W.wil = true;
      }
      // staat hij toch verkeerd, dan opnieuw precies op de plaat
      this.stil = leegt(W) ? 0 : this.stil + dt;
      if (this.stil > 3) this.opKuil();
      return;
    }
    if (this.wijk && this.i > WACHT) return this.sta();
    if (this.langs(dt)) {
      this.wat = 'mee';
      this.lijn = null;
    }
  }
  opKuil() {
    const { W } = this,
      t = W.trekker,
      { kuil } = this.vak;
    this.stil = 0;
    t.neerzetten(...over(this.vak), kuil.kijk);
    const [x, z] = W.uit(W.los, 0);
    t.neerzetten(t.x + kuil.x - x, t.z + kuil.z - z, kuil.kijk);
  }
}
