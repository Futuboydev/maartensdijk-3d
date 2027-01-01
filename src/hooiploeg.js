// Samen op het hooiland: knoopt het gras en de werktuigen van de anderen aan de lijn van samen spelen.
import { MACHINES, plek } from './erf.js';
import { Gastwerktuigen, werktuigStand } from './gastwerktuig.js';
import { Hakselploeg } from './hakselploeg.js';
import { Samenland, WERKTUIGEN } from './samenland.js';
import { Samenmais } from './samenmais.js';

const BEURT = 1 / 20,
  heeft = (k, soort) => k.W?.soort === soort || !!k.tuigen?.some((w) => w.soort === soort);

export class Hooiploeg {
  /** BK = Balenklus met alles geladen, SM = Samenspel, verstopt() = nu geen andere spelers in beeld */
  constructor(BK, SM, { verstopt }) {
    Object.assign(this, { BK, SM, verstopt });
    const { M, B, ploeg } = BK,
      klus = (soort) => BK.klussen.find((k) => heeft(k, soort));
    this.W = new Gastwerktuigen(M, {
      maak(soort) {
        const k = klus(soort);
        if (k.tuigen) return k.maakGast(soort);
        const { wat, W, land } = k;
        return new wat.Soort(M, W.model, B.trekkermodel, land);
      },
      gast: (id) => this.X?.sleper(id) || SM.gasten.G.get(id),
      vrij: () => ploeg.W.vrij,
    });
    const werkte = (id, soort) => this.W.werkte(id, soort, performance.now());
    /** per hooiland een; het eerste is dat van de boerderij en neemt ook de werktuigen mee */
    this.landen = (M.weilanden?.lijst || [M.weiland]).map((land) => new Samenland(land, werkte));
    [this.L] = this.landen;
    // de maïs is er los van de rest
    if (BK.GK?.klaar) this.X = new Hakselploeg(BK.GK, SM, this.W, verstopt);
    this.T = 0;
    // het verkeer remt voor allebei
    B.gasten = { hindernis: () => [...ploeg.W.hindernis(), ...this.W.hindernis()] };
  }
  /** kwam je net in een kamer, of ging je eruit? */
  bijKamer(nu) {
    const { SM } = this,
      code = SM.aan ? SM.code + SM.id : null;
    if (code === this.code) return;
    this.code = code;
    this.W.leeg();
    for (const l of this.landen) l.eind();
    if (this.gras) this.BK.GK.M.kuilplaat.zet('gras', this.BK.GK.M.kuilplaat.eigen.gras);
    this.mais = this.gras = null;
    this.BK.GK?.W?.samenOpslag(null);
    this.X?.bijKamer(!!code, nu);
    if (code) for (const l of this.landen) l.begin(SM.id, nu);
  }
  hoor(id, d) {
    const nu = performance.now();
    this.bijKamer(nu);
    if (!this.L.aan) return;
    if (d.a) return this.landen[d.a]?.hoor(id, d, nu);
    // Een extra werktuig kan nog laden of ontbreken. Laat de rest van de kamer dan doorgaan.
    const soort = WERKTUIGEN[d.w?.[0]];
    const geladen = !d.w || this.BK.klussen.some((k) => k.klaar && heeft(k, soort));
    if (d.w !== null && geladen) this.W.stand(id, d.w, nu);
    this.maakMais();
    if (d.m !== undefined) this.mais?.hoor(id, d.m);
    if (d.k !== undefined) this.gras?.hoor(id, d.k);
    this.L.hoor(id, d, nu);
  }
  hoorHaksel(id, d) {
    const nu = performance.now();
    this.bijKamer(nu);
    this.X?.hoor(id, d, nu);
  }
  weg(id) {
    this.X?.weg(id);
    this.W.weg(id);
    for (const l of this.landen) l.weg(id);
    this.mais?.weg(id);
    this.gras?.weg(id);
  }
  /** het werktuig waar je mee bezig bent of dat je ergens hebt laten staan; op het erf heeft iedereen zijn eigen rij */
  get eigen() {
    const { BK } = this,
      nu = BK.klussen.find((k) => k.W.trekker);
    if (nu?.W.soort === 'mengwagen' || nu?.tuigen) {
      this.laatste = null;
      // wat los bij de akker staat heeft iedereen zelf ook staan
      return nu.tuigen ? werktuigStand(nu.W, performance.now()) : 0;
    }
    if (nu) this.laatste = nu.W;
    const w = this.laatste;
    if (!w?.zichtbaar) return 0;
    if (!w.trekker) {
      const { x, z } = plek(MACHINES.indexOf(w.soort));
      if (Math.hypot(w.x - x, w.z - z) < 2) return 0;
    }
    return werktuigStand(w, performance.now());
  }
  maakMais() {
    const { GK } = this.BK;
    if (this.mais || !this.L.aan || !GK?.klaar) return;
    this.mais = new Samenmais(this.SM.id, GK.W.opslag);
    // de graskuil werkt net zo
    this.gras = new Samenmais(this.SM.id, GK.M.kuilplaat.eigen.gras);
  }
  stuur() {
    const nu = performance.now();
    this.X?.stuur(nu);
    let b = this.L.bericht(nu, this.eigen);
    for (const [k, n] of [
      ['m', this.mais?.bericht(nu)],
      ['k', this.gras?.bericht(nu)],
    ])
      if (n !== undefined) {
        b ||= { t: Math.round(nu) };
        b[k] = n;
      }
    if (b) this.SM.lijn.stuurLand(b);
    this.landen.forEach((l, a) => {
      const d = a && l.bericht(nu, null);
      if (d) this.SM.lijn.stuurLand({ ...d, a });
    });
  }
  tik(dt) {
    const nu = performance.now();
    this.bijKamer(nu);
    if (!this.L.aan) return;
    this.maakMais();
    if (this.mais) {
      const W = this.BK.GK.W;
      this.mais.meet(W.opslag);
      W.samenOpslag(this.mais.opslag);
      const plaat = this.BK.GK.M.kuilplaat;
      this.gras.meet(plaat.eigen.gras);
      if (plaat.stand.gras.vrachten !== this.gras.opslag) plaat.zet('gras', this.gras.opslag);
    }
    for (const l of this.landen) l.nu = nu;
    this.W.tik(dt, nu, this.verstopt());
    this.X?.tik(dt, nu);
    this.T += dt;
    if (this.T < BEURT) return;
    this.T %= BEURT;
    this.stuur();
  }
}
