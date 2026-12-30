// Het land van Westbroek, Groenekan en Egelshoek: waar je kunt komen, waar je tegenaan loopt en wat er ligt. Zonder beeld.
// Zie bouw/kernland.py voor de indeling van de bestanden. x is oost, z is zuid.
import { GRAS, HUIS } from './buiten.js';

const GROF = 4, // meter per vakje van de grens en de hoogte
  KOP = 20; // bytes

/** waar je op de kaart heen kunt; Hollandsche Rading ligt al in het land van buiten.js en noord.js */
export const PLAATSEN = [
  { naam: 'Westbroek · Kerkdijk', x: -4100.8, y: -762.5, k: 95 },
  { naam: 'Westbroek · Molen De Kraai', x: -4062.3, y: -1110.6, k: 219 },
  { naam: 'Groenekan · Groenekanseweg', x: -2258.8, y: -3876.4, k: 130 },
  { naam: 'Groenekan · Fort Ruigenhoek', x: -3846, y: -3318.7, k: 40 },
  { naam: 'Groenekan · Molen Geesina', x: -3079.2, y: -3522.2, k: 92 },
  { naam: 'Hollandsche Rading · Oosterspoorlaan', x: -301.5, y: 2041.5, k: 112 },
];

/** een vak uit elkaar halen; de stukken delen het geheugen van buf */
export function leesVak(buf, maat) {
  const [pm, net, bomen] = new Uint32Array(buf, 0, 3);
  let o = KOP;
  const stuk = (n) => new Uint8Array(buf, (o += n) - n, n),
    muur = stuk((maat * maat) / 2),
    soorten = stuk((maat * maat) / 4),
    hoog = stuk((maat / GROF) ** 2),
    stof = stuk((maat * pm) ** 2);
  return { pm, muur, soorten, hoog, stof, net: buf.slice(o, o + net), bomen: buf.slice(o + net, o + net + bomen) };
}

export class KernGrond {
  /** hoek = [west, noord, maat, breed, hoog] uit land.json, lijst = [i, j] van elk vak, grens = grens.bin */
  constructor([west, noord, maat, breed, hoog], lijst, grens) {
    Object.assign(this, { west, noord, maat, breed, hoog, grens });
    /** elk vak: links, boven, en als het geladen is d = wat leesVak geeft */
    this.vakken = lijst.map(([i, j]) => ({ i, j, links: west + i * maat, boven: j * maat - noord, d: null }));
    this.rooster = new Array(breed * hoog);
    for (const q of this.vakken) this.rooster[q.j * breed + q.i] = q;
    this.rand = [west, noord - hoog * maat, west + breed * maat, noord];
    this.rij = (breed * maat) / GROF; // vakjes van de grens naast elkaar
    this.smal = true; // de weilanden zijn hier 25 tot 40 meter breed
  }
  /** het vak waar deze plek in valt */
  vak(x, z) {
    const i = Math.floor((x - this.west) / this.maat),
      j = Math.floor((z + this.noord) / this.maat);
    return i < 0 || j < 0 || i >= this.breed || j >= this.hoog ? undefined : this.rooster[j * this.breed + i];
  }
  /** hoort deze plek bij dit land */
  heeft(x, z) {
    const i = Math.floor((x - this.west) / GROF),
      j = Math.floor((z + this.noord) / GROF);
    if (i < 0 || j < 0 || i >= this.rij || j >= (this.hoog * this.maat) / GROF) return false;
    return !!((this.grens[(j * this.rij) / 8 + (i >> 3)] >> (i & 7)) & 1);
  }
  /** is het vak hier al binnen */
  klaar(x, z) {
    return !!this.vak(x, z)?.d;
  }
  /** staat hier iets vast; zolang een vak nog onderweg is, weten we het niet en mag je door */
  vast(x, z) {
    if (!this.heeft(x, z)) return true;
    const q = this.vak(x, z);
    if (!q?.d) return false;
    const i = Math.floor((x - q.links) * 2),
      j = Math.floor((z - q.boven) * 2);
    return !!((q.d.muur[(j * this.maat) / 4 + (i >> 3)] >> (i & 7)) & 1);
  }
  soort(x, z) {
    const q = this.vak(x, z);
    if (!q?.d) return GRAS;
    const i = Math.floor(x - q.links),
      j = Math.floor(z - q.boven);
    return (q.d.soorten[(j * this.maat) / 4 + (i >> 2)] >> ((i & 3) * 2)) & 3;
  }
  stof(x, z) {
    const q = this.heeft(x, z) && this.vak(x, z);
    if (!q?.d) return 0;
    const { pm, stof } = q.d;
    return stof[Math.floor((z - q.boven) * pm) * this.maat * pm + Math.floor((x - q.links) * pm)];
  }
  hoogte(x, z) {
    if (this.soort(x, z) !== HUIS) return 0;
    const q = this.vak(x, z);
    return q.d.hoog[Math.floor((z - q.boven) / GROF) * (this.maat / GROF) + Math.floor((x - q.links) / GROF)] / 4;
  }
  /** meters tot het vak, 0 als je erin staat */
  ver(q, x, z) {
    return Math.hypot(
      Math.max(0, q.links - x, x - q.links - this.maat),
      Math.max(0, q.boven - z, z - q.boven - this.maat),
    );
  }
  /** de dichtstbijzijnde plek die ruim binnen het land ligt: eerst grof, dan op vier meter */
  klem(x, z, ruim) {
    let beste = null,
      d = Infinity;
    const zoek = (x0, z0, b, h, stap) => {
      for (let v = z0; v <= z0 + h; v += stap)
        for (let u = x0; u <= x0 + b; u += stap) {
          const e = (u - x) ** 2 + (v - z) ** 2;
          if (e >= d || !this.heeft(u, v)) continue;
          if (![ruim, -ruim].every((r) => this.heeft(u + r, v) && this.heeft(u, v + r))) continue;
          d = e;
          beste = [u, v];
        }
    };
    const [x0, y0, x1, y1] = this.rand;
    zoek(x0, -y1, x1 - x0, y1 - y0, 64);
    if (beste) zoek(beste[0] - 64, beste[1] - 64, 128, 128, GROF);
    return beste;
  }
}
