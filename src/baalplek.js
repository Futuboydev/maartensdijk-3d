// Balen inleveren bij de boerderijen: op elk erf ligt een betonvloer met blokken erachter en een bord met een baal erop. Hier staat
// waar die liggen, welke baal er is afgeleverd en wat dat opbrengt. Alleen rekenen; het beeld staat in baalplekbeeld.js.

/** x en z van het midden van de vloer; kijk = de open kant op, dus zo staat je trekker als je er achteruit in rijdt */
export const PLEKKEN = [
  { id: 'dorpsweg1', naam: 'de witte boerderij', x: -211.6, z: -50.5, kijk: -0.315 },
  { id: 'dorpsweg2', naam: 'de boerderij met de zwarte luiken', x: -541.6, z: -48.2, kijk: -0.369 },
  { id: 'dorpsweg3', naam: 'de hoge oude boerderij', x: -595.3, z: -102.9, kijk: -0.347 },
  { id: 'dorpsweg4', naam: 'de boerderij met de blauwe deuren', x: -885.7, z: -31.4, kijk: -0.315 },
  { id: 'a27', naam: 'de boerderij achter de snelweg', x: -1147, z: 235.4, kijk: 2.804 },
  { id: 'zuid', naam: 'de boerderij aan de zuidrand', x: -712.8, z: 874.9, kijk: 1.224 },
  { id: 'oost1', naam: 'de boerderij bij de stallen', x: 146.9, z: 42.9, kijk: -0.325 },
  { id: 'oost2', naam: 'de lange stal', x: 177.5, z: 20.2, kijk: 2.817 },
  { id: 'oost3', naam: 'de grootste stal', x: 138.5, z: 99.8, kijk: -0.325 },
  { id: 'oost4', naam: 'de stal in het weiland', x: 276.2, z: 185.2, kijk: -1.877 },
  { id: 'oost5', naam: 'de boerderij in het oosten', x: 397.7, z: -20.9, kijk: 2.848 },
  { id: 'noord', naam: 'de kleine oude boerderij', x: 176.6, z: -102.4, kijk: -0.347 },
];
/** halve breedte van de vloer, en hoe ver hij van het midden naar voren en naar achteren loopt */
export const VLOER = { half: 4, voor: 4, achter: 3.4 };
/** de betonblokken achterop: plek van hun midden, halve dikte, hoogte en lengte van een blok */
export const BLOK = { v: -3.9, half: 0.4, hoog: 0.8, lang: 1.6, aantal: 5 };
/** het bord staat rechts achter de vloer als je erop af rijdt */
export const BORD = { v: -3.9, l: 4.75 };
const RAND = 1.1, // een baal die half van de vloer ligt telt ook
  BAAL = { geleend: 25, eigen: 40 }, // net zoveel als in de groene schuur
  HOOILAND = [-45, 110], // daar liggen de meeste balen
  WACHT = 1.4, // even wachten tot alles stil ligt
  LANGST = 15; // maar nooit langer dan dit, een baal kan tegen je wagen blijven leunen

/** van het dorp naar plek i: v = de open kant op, l = naar links */
export function naar({ x, z, kijk }, X, Z) {
  const s = Math.sin(kijk),
    c = Math.cos(kijk),
    a = X - x,
    b = Z - z;
  return [-a * s - b * c, -a * c + b * s];
}
/** en terug */
export function uit({ x, z, kijk }, v, l) {
  const s = Math.sin(kijk),
    c = Math.cos(kijk);
  return [x - v * s - l * c, z - v * c + l * s];
}
/** op welke vloer ligt dit? -1 = op geen een; ruim = zoveel meter erbij */
export function opVloer(x, z, ruim = 0) {
  return PLEKKEN.findIndex((p) => {
    if (Math.abs(x - p.x) > 12 || Math.abs(z - p.z) > 12) return false;
    const [v, l] = naar(p, x, z);
    return Math.abs(l) < VLOER.half + ruim && v < VLOER.voor + ruim && v > -VLOER.achter;
  });
}
/** verder rijden levert meer op, met stappen van vijf euro */
export function loon(i, eigen) {
  const { x, z } = PLEKKEN[i],
    ver = Math.hypot(x - HOOILAND[0], z - HOOILAND[1]);
  return (eigen ? BAAL.eigen : BAAL.geleend) + 5 * Math.min(8, Math.floor(ver / 100));
}
/** de blokken staan vast: ze houden de balen en je trekker tegen */
export function blokkenVast({ bots, I }) {
  const [x0, y0, w, , r] = I.h,
    rij = Math.ceil(w / 8),
    breed = (BLOK.lang * BLOK.aantal) / 2;
  for (const p of PLEKKEN)
    for (let l = -breed; l <= breed; l += r / 2)
      for (let v = -BLOK.half; v <= BLOK.half; v += r / 2) {
        const [x, z] = uit(p, BLOK.v + v, l),
          i = Math.floor((x - x0) / r),
          j = Math.floor((-z - y0) / r);
        bots[j * rij + (i >> 3)] |= 1 << (i & 7);
      }
}

export class Baalplekken {
  /** B = Balen; op.klaar(i, n) = zoveel balen van jou liggen er nieuw op plek i */
  constructor(B, op = {}) {
    this.B = B;
    this.op = op;
    this.nieuw = PLEKKEN.map(() => 0);
    this.wacht = this.duur = 0;
    this.verdiend = []; // [plek, aantal], nog uit te betalen
  }
  /** de dichtstbijzijnde plek: { i, ver } */
  dichtst(x, z) {
    let i = 0,
      ver = 1e9;
    for (const [n, p] of PLEKKEN.entries()) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < ver) [i, ver] = [n, d];
    }
    return { i, ver };
  }
  /** voor de balenwagen, met goed = nu kiepen, dan komt het op de vloer */
  bij(w) {
    const { i, ver } = this.dichtst(w.x, w.z),
      p = PLEKKEN[i],
      [v, l] = naar(p, ...w.uit(-3.2, 0));
    return { i, ver, goed: Math.abs(l) < 2.6 && v > 2 && v < 6.4 && Math.cos(w.kijk - p.kijk) > 0.86 };
  }
  tik(dt) {
    const { B } = this;
    for (const b of B.L) {
      // alleen wat je zelf hebt opgetild levert geld op, niet wat een ander brengt
      if (b.waar === 'kar' || b.waar === 'klauw' || b.waar === 'lader' || b.waar === 'vloer') b.gedragen = true;
      else if (b.waar === 'ver') b.gedragen = false;
      else if (b.waar === 'ligt' && !b.geleverd && b.n) {
        const i = opVloer(b.p.x, b.p.z, RAND);
        if (i < 0) continue;
        b.geleverd = true;
        if (!b.gedragen) continue;
        this.nieuw[i]++;
        this.wacht = WACHT;
      }
    }
    if (this.wacht <= 0) return;
    this.duur += dt;
    // valt of rolt er nog een van jou, dan komt alles straks in een keer
    const nog = (b) => (b.waar === 'vloer' || b.waar === 'rolt') && b.gedragen && opVloer(b.p.x, b.p.z, 4) >= 0;
    if (this.duur < LANGST && B.L.some(nog)) this.wacht = WACHT;
    if ((this.wacht -= dt) > 0 && this.duur < LANGST) return;
    this.wacht = this.duur = 0;
    for (const [i, n] of this.nieuw.entries())
      if (n) {
        this.verdiend.push([i, n]);
        this.nieuw[i] = 0;
      }
  }
}
