// De maaier, de hark, de balenpers, de kippers, de giertank, de voorlader, de opraapwagen en de werktuigen voor de akker van de andere spelers in beeld. Ze doen na wat hun
// eigenaar doet en staan net als de spelers zelf niet in de weg. Wat er met het gras gebeurt staat in samenland.js.
import { PLEK, Volger, maakStand } from './samen.js';
import { WERKTUIGEN } from './samenland.js';
import { Schaduwen } from './verkeer.js';

const VER = 160,
  LOS = 19, // nummer voor wat geen eigen bewegingsnummer heeft, zie beeld.js
  WERKT = 300, // zo lang na een streek vliegt er nog gras op, in ms
  // lengte, breedte en hoogte van de schaduw, en waar het midden zit
  MAAT = {
    maaier: [1.9, 2.6, 1],
    hark: [3.4, 2.6, 1.2],
    pers: [2.6, 2.4, 2.2],
    kipper: [4.7, 2.4, 1.9],
    gelekipper: [7.2, 2.7, 3.1],
    giertank: [6.8, 2.6, 2.7],
    voorlader: [2.4, 1.9, 1.6],
    opraapwagen: [6.9, 2.5, 3.6],
    ploeg: [4.2, 2.9, 1.5],
    kopeg: [1.5, 3, 1.2],
    zaaier: [1.6, 3, 1.5],
  },
  AKKER = ['ploeg', 'kopeg', 'zaaier']; // die hangen in de hef en hebben nooit een eigen bewegingsnummer

/** een werktuig als [soort, stand], zie samen.js */
export function werktuigStand(w, tijd) {
  return [
    WERKTUIGEN.indexOf(w.soort),
    maakStand('trekker', tijd, {
      x: w.x,
      y: w.h || 0,
      z: w.z,
      kijk: w.kijk,
      neig: w.soort === 'opraapwagen' ? w.klep : w.kiep || 0,
      vaart: w.opzij,
      extra: [
        w.soort === 'gelekipper' && w.inhoud === 'gras' ? 1 : w.laag,
        w.toeren,
        w.soort === 'pers' ? w.klep : (w.wentel ?? w.vol ?? 0),
        w.poot,
        // bij de opraapwagen: zit er maïs in?
        w.soort === 'opraapwagen' ? +(w.inhoud === 'mais') : w.gelost || 0,
      ],
    }),
  ];
}

/** W = het werktuig zelf, dat hier alleen maar meedoet */
class Gastwerktuig {
  constructor(W) {
    this.W = W;
    W.ver = VER;
    this.volger = new Volger();
    this.werkte = -WERKT;
  }
  volg(dt, nu, gast) {
    const { W } = this;
    // zelfde klok als zijn trekker, anders schuift de dissel heen en weer
    if (gast?.volger.klok != null) this.volger.klok = this.volger.doel = gast.volger.klok;
    const q = this.volger.op(nu);
    if (!q) return;
    const [, , x, h, z, kijk, kiep, , opzij, laag, toeren, a, poot, gelost] = q.s;
    if (q.sprong || !W.zichtbaar || Math.hypot(x - W.x, z - W.z) > 30) W.sprong = true;
    W.h = h;
    if (W.opzij !== opzij) W.zetOpzij(opzij);
    W.verzet({ x, z, kijk });
    W.h = h;
    Object.assign(W, { laag, toeren, poot });
    W.draai = (W.draai + toeren * dt * (W.soort === 'pers' ? 13 : 47)) % (Math.PI * 2);
    if (W.soort === 'pers') W.klep = a;
    if (W.soort === 'ploeg') W.wentel = a;
    if (W.soort === 'giertank') W.vol = a;
    if (W.soort === 'voorlader') W.hoog = kiep * 2;
    if (W.soort === 'opraapwagen') {
      // de hoop zelf groeit via samenmais.js; hier zie je alleen de klep opengaan en de wagen leeglopen
      if (kiep > 0 && !W.klep) W.stapel = a;
      W.inhoud = gelost > 0.5 ? 'mais' : 'gras';
      Object.assign(W, { klep: kiep, vol: a, glijdt: kiep > 0.9 && a < (this.vol ?? a) });
      this.vol = a;
    }
    if (W.soort === 'kipper' || W.soort === 'gelekipper') {
      // loopt hij leeg, dan komt er een hoop achter
      if (W.soort === 'kipper' && gelost > 0 && a < W.vol && (!W.hoop || !W.vlakbij())) W.leg();
      Object.assign(W, { kiep, vol: a, gelost });
      if (W.soort === 'gelekipper') W.inhoud = laag > 0.5 ? 'gras' : 'mais';
      W.glijdt = kiep > 0 && a < (this.vol ?? a);
      this.vol = a;
    }
    if (!W.zichtbaar) W.toon(true);
    const [ox, oz] = W.kar.oog(),
      vast = gast?.soort === 'trekker' && gast.v && Math.hypot(gast.x - ox, gast.z - oz) < 4;
    const raapt = nu - this.werkte < WERKT ? 1 : 0;
    W.mee = vast ? gast.v : false;
    W.v = vast ? gast.vaart : 0;
    if (AKKER.includes(W.soort)) {
      W.trilt = raapt;
      W.tijd = (W.tijd || 0) + dt * Math.abs(W.v);
    }
    W.plaats();
    W.W.U.uLamp.value.set(0, vast ? 0.35 : 0, vast && gast.v.in.rem ? 1 : 0, 0);
    // bij de opraapwagen vliegt het gras voorin op, en bij het lossen achterin
    W.sprieten?.tik(dt, raapt, W);
    W.snippers?.tik(dt, W.glijdt || (raapt && !W.sprieten) ? 1 : 0, W);
  }
  weg() {
    this.volger = new Volger();
    this.vol = undefined;
    const { W } = this;
    W.toon(false);
    W.H?.toon(false);
    W.hoop = undefined;
    for (const s of [W.snippers, W.snippersVoor, W.sprieten]) if (s) s.o.visible = false;
  }
}

export class Gastwerktuigen {
  /** maak(soort) = een nieuw werktuig, gast(id) = de speler zelf, vrij() = bewegingsnummers die nog over zijn */
  constructor(M, { maak, gast, vrij }) {
    Object.assign(this, { M, maak, gast, vrij });
    this.G = new Map(); // speler -> { soort, alle: soort -> Gastwerktuig }
    this.schaduw = new Schaduwen(M, PLEK - 1);
    M.voertuigen.add(this.schaduw.o);
    M.leven.push(this);
  }
  /** w = [soort, stand], of 0 als hij niets heeft */
  stand(id, w, nu) {
    const g = this.G.get(id) || { soort: null, alle: new Map() };
    this.G.set(id, g);
    const soort = w ? WERKTUIGEN[w[0]] : null;
    if (g.soort !== soort) {
      this.nu(id)?.weg();
      g.soort = soort;
    }
    if (!w) return;
    if (!g.alle.has(soort)) g.alle.set(soort, new Gastwerktuig(this.maak(soort)));
    g.alle.get(soort).volger.voeg(w[1], nu);
  }
  /** wat deze speler nu heeft */
  nu(id) {
    const g = this.G.get(id);
    return g?.soort ? g.alle.get(g.soort) : null;
  }
  werktuig(id) {
    const W = this.nu(id)?.W;
    return W?.zichtbaar ? W : null;
  }
  /** hij deed net iets met het gras */
  werkte(id, soort, nu) {
    const q = this.nu(id),
      heeft = q?.W.soort;
    // de pers en de opraapwagen rapen allebei
    if (heeft === soort || (soort === 'pers' && heeft === 'opraapwagen')) q.werkte = nu;
  }
  weg(id) {
    this.nu(id)?.weg();
    const g = this.G.get(id);
    if (g) g.soort = null;
  }
  leeg() {
    for (const id of this.G.keys()) this.weg(id);
  }
  get zichtbaar() {
    return [...this.G.keys()].map((id) => this.werktuig(id)).filter(Boolean);
  }
  /** verstop = tijdens een wedstrijd, een race en binnen in de kerk */
  tik(dt, nu, verstop) {
    const vrij = this.vrij();
    for (const id of this.G.keys()) {
      const q = this.nu(id);
      if (!q) continue;
      const nr = AKKER.includes(q.W.soort) ? LOS : (vrij.shift() ?? LOS);
      q.W.nr = q.W.W.nr = q.W.W.U.uNr.value = nr;
      q.volg(dt, nu, this.gast(id));
      if (!verstop || !q.W.zichtbaar) continue;
      q.W.toon(false);
      q.W.H?.toon(false);
    }
  }
  bij(oog, f) {
    const L = [];
    for (const W of this.zichtbaar) {
      W.bij(oog, f);
      const [x, z] = W.uit(W.midden[0], 0);
      if (W.W.g.visible) L.push({ x, z, kijk: W.kijk, v: 0, y: W.h, maat: MAAT[W.soort] });
    }
    this.schaduw.zet(L, oog);
  }
  dingen() {
    return this.zichtbaar.flatMap((W) => (W.W.g.visible && W.nr !== LOS ? W.dingen() : []));
  }
  hindernis() {
    return this.zichtbaar.flatMap((W) => W.hindernis());
  }
}
