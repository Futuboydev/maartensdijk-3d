// Samen hakselen: knoopt de hakselaar, de akker en de kippers van de anderen aan de lijn van samen spelen. Wie de baas is over de
// hakselaar en wat er in wiens kipper ging staat in samenhaksel.js.
import { MAAT, Medespeler } from './medespeler.js';
import { TREKKERS } from './trekkerkeuze.js';
import { BUIS, Samenhaksel, VLAG } from './samenhaksel.js';
import { KLEUREN, PLEK, maakStand } from './samen.js';
import { t } from './taal.js';
import { Schaduwen } from './verkeer.js';

const LOS = 19, // voor bewegende dingen zonder eigen bewegingsmatrix
  LAK = [0.02, 0.09, 0.03],
  ZICHT = 900, // verder weg tekenen we de trekkers niet
  VER = 350, // tot hier telt een ander met een kipper als je maat
  BEURT = 1 / 20;

export class Hakselploeg {
  /** GK = Maisklus, SM = Samenspel, W = Gastwerktuigen, verstopt() = nu geen andere spelers in beeld */
  constructor(GK, SM, W, verstopt) {
    Object.assign(this, { GK, SM, W, verstopt });
    this.slepers = new Map(); // de trekker van een ander, als zijn personeelslid die rijdt
    this.T = 0;
    const { M } = GK;
    this.schaduw = new Schaduwen(M, PLEK - 1);
    M.voertuigen.add(this.schaduw.o);
    M.leven.push(this);
    GK.samenwerk = this;
    GK.mais.meer = () => this.kippers;
    GK.mais.geef = (W, deel) => this.X?.geef(W.van, deel);
  }
  bijKamer(aan, nu) {
    this.X = aan ? new Samenhaksel(this.SM.id, this.GK.mais.veld, nu) : null;
    this.GK.mais.leider = null;
    this.GK.mais.opzij = this.GK.hulpje.wijk = false;
    for (const s of this.slepers.values()) s.weg();
    this.slepers.clear();
  }
  hoor(id, d, nu) {
    this.X?.hoor(id, d, nu);
  }
  weg(id) {
    this.X?.weg(id);
    this.sleper(id)?.weg();
    this.slepers.delete(id);
  }
  /** wie hij is voor zijn werktuig: hijzelf, of het personeelslid op zijn trekker */
  sleper(id) {
    const s = this.slepers.get(id);
    return s?.v ? s : null;
  }
  /** de VGM-kippers en opraapwagens van de anderen in beeld */
  get kippers() {
    if (!this.X) return [];
    return [...this.W.G.keys()].flatMap((id) => {
      const W = this.W.werktuig(id);
      if (!['gelekipper', 'opraapwagen'].includes(W?.soort)) return [];
      W.van = id;
      return [W];
    });
  }
  /** naam van de ander die op de hakselaar zit, of niets */
  get bezet() {
    const id = this.X?.bestuurder(performance.now()) ?? null;
    return id === null || id === this.SM.id ? null : t(KLEUREN[id][0]);
  }
  tik(dt, nu) {
    const { X, GK } = this;
    if (!X) return;
    const { mais, hulpje, H } = GK;
    X.klaar = true;
    X.rijdt = GK.zelf;
    const baas = X.baas(nu);
    // twee tegelijk ingestapt: de ander was eerst
    if (GK.zelf && baas !== this.SM.id) {
      GK.terug(t('{0} rijdt de hakselaar al.', t(KLEUREN[baas][0])));
      X.rijdt = false;
    }
    this.ikBaas = baas === this.SM.id;
    const p = X.wie.get(baas);
    mais.leider = this.ikBaas ? null : { q: p?.volger.op(nu) || null, vlag: p?.d.f || 0, bak: this.bak(p?.d.b ?? -1) };
    mais.wagen.krijg(X.neem(), X.soort);
    // rijdt er iemand anders met een kipper, dan gaat je personeelslid opzij
    mais.opzij = hulpje.wijk = GK.zelf && this.kippers.some((K) => K.mee && Math.hypot(K.x - H.x, K.z - H.z) < VER);
    this.trekkers(dt, nu);
    this.T += dt;
    if (this.T < BEURT) return;
    this.T %= BEURT;
    this.stuur(nu);
  }
  /** nummer van een speler naar zijn kipper */
  bak(id) {
    return id === this.SM.id ? this.GK.mais.wagen : this.kippers.find((K) => K.van === id) || null;
  }
  trekkers(dt, nu) {
    const { X } = this,
      dicht = this.verstopt();
    for (const [id, p] of X.wie) {
      const rijdt = !!p.d.j && X.leeft(id, nu);
      let s = this.slepers.get(id);
      if (!rijdt || dicht) {
        s?.weg();
        continue;
      }
      if (!s) {
        this.slepers.set(id, (s = new Medespeler(this.GK.M, id, LOS, LAK)));
        s.volger = p.sleper;
      }
      s.volger = p.sleper;
      const q = p.sleper.op(nu);
      if (q) s.stand(q.s, dt, q.sprong);
    }
  }
  /** voor motor.js, vlak voor het tekenen */
  bij(oog, f) {
    const L = [];
    for (const s of this.slepers.values()) {
      if (!s.v) continue;
      const ver = Math.hypot(s.x - oog.x, s.z - oog.z, oog.y);
      s.detail(ver < ZICHT * f, ver);
      if (s.v.g.visible) L.push({ x: s.x, z: s.z, kijk: s.kijk, v: 0, maat: s.v.maten || MAAT.trekker });
    }
    this.schaduw.zet(L, oog);
  }
  dingen() {
    return [];
  }
  /** je personeelslid op jouw trekker, voor de anderen */
  get mijnSleper() {
    const { mais, zelf } = this.GK,
      v = mais.mijn?.trekker;
    if (!zelf || !v) return null;
    return maakStand('trekker', performance.now(), {
      x: v.x,
      y: v.h || 0,
      z: v.z,
      kijk: v.kijk,
      vaart: v.v,
      extra: [v.stuur, 0, 0, Math.max(0, TREKKERS.indexOf(v.vorm))],
    });
  }
  get stand() {
    const { H, mais } = this.GK;
    let f = 0;
    for (const n in VLAG) if (mais[n]) f |= VLAG[n];
    if (H.wil.buis) f |= BUIS;
    return {
      h: maakStand('hakselaar', performance.now(), {
        x: H.x,
        y: H.h || 0,
        z: H.z,
        kijk: H.kijk,
        vaart: H.v,
        extra: [H.stuur, H.laag, H.toeren, H.pijp, H.klep],
      }),
      f,
      b: mais.vanMij(mais.bak) ? this.SM.id : (mais.bak?.van ?? -1),
    };
  }
  stuur(nu = performance.now()) {
    if (!this.X) return;
    const b = this.X.bericht(nu, { stand: this.ikBaas ? this.stand : undefined, sleper: this.mijnSleper });
    if (b) this.SM.lijn.stuurHaksel(b);
  }
}
