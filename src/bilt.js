// Land en straatnamen bij de kaart of op weg naar het zuiden. Panden en bomen
// alleen rond de speler. Geen extra download bij de start op de Dorpsweg.
import * as T from 'three';
import { BiltGrond, WATER, GRAS, BOS, ASFALT, KLINKER, STOEP, MAAT } from './biltgrond.js';
import { dichtbij, panden } from './buiten.js';
import { Wegennet } from './wegennet.js';

const BREED = 1536;
const afstand = (q, x, z) =>
  Math.hypot(Math.max(0, q.links - x, x - q.links - q.w), Math.max(0, q.boven - z, z - q.boven - q.h));

// Eén schuivend vlak rond de speler. Rood is water/land/weg, groen de
// verharding, blauw het groen, nul in de laatste component is buiten de grens.
const kleuren = Uint32Array.from({ length: 256 }, (_, n) => {
  const r = n === WATER ? 0 : n >= ASFALT ? 255 : 128,
    g = n === KLINKER ? 128 : n === STOEP ? 255 : 0,
    b = n === BOS ? 255 : n === GRAS ? 128 : 0;
  return n ? r | (g << 8) | (b << 16) | 0xff000000 : 0;
});
export class Bilt {
  constructor(M) {
    this.M = M;
    this.g = new T.Group();
    M.sc.add(this.g);
  }
  laad() {
    return (this.bezig ||= this.haal().catch(() => {
      this.bezig = null;
      return false;
    }));
  }
  async haal() {
    const { M } = this,
      data = await M.L.json('bilt/land.json');
    const net = new Wegennet(data, M.I.rand);
    const grond = new BiltGrond(
      data.vakken,
      await Promise.all(data.vakken.map(([x, y]) => M.L.bin('bilt/' + x + '_' + y + '.bin'))),
    );
    this.net = net;
    this.grond = grond;
    grond.kaart = (...a) => this.kaart(...a);
    M.buiten.vlakten.push(grond);
    return true;
  }
  async rondom(x, z) {
    if (!(await this.laad())) return false;
    const bij = this.grond.vakken.filter((q) => afstand(q, x, z) < 750);
    return (await Promise.all(bij.map((q) => this.vul(q)))).every(Boolean);
  }
  vul(q) {
    return (q.bezig ||= this.vak(q).catch(() => {
      q.bezig = null;
      q.opnieuw = performance.now() + 15000;
      return false;
    }));
  }
  async vak(q) {
    const { M } = this;
    if (q.n) {
      const buf = await M.L.bin('bilt/' + q.x + '_' + q.y + '_huizen.bin');
      panden(buf, M.U, this.g, q.x - MAAT / 2, q.y + MAAT / 2, 0, !!q.extra);
    }
    if (q.bomen.byteLength) M.G.omgeving(q.bomen, 4);
    if (q.extra) {
      for (const soort of ['auto', 'lamp']) M.D.erbij(soort, q.extra[soort]);
      M.zetBuiten({ heg: q.extra.heg });
    }
    q.bomen = null;
    return true;
  }
  tik(oog, ver) {
    const { x, z } = oog;
    if (!this.grond) {
      if (!this.bezig && (z > 1600 || (x > 1120 && z > -1730)) && !(performance.now() < this.opnieuw)) {
        this.opnieuw = performance.now() + 15000;
        this.laad();
      }
      return;
    }
    let nabij = false;
    for (const q of this.grond.vakken)
      if (afstand(q, x, z) < 750) {
        nabij = true;
        if (!q.bezig && !(performance.now() < q.opnieuw)) this.vul(q);
      }
    if (nabij) this.schuif(x, z);
    else this.M.U.uBilt.value.z = 0;
    dichtbij(this.g, oog, Math.min(ver, 600));
  }
  schuif(x, z) {
    const { U } = this.M,
      hoek = U.uBilt.value;
    if (!this.pixels) {
      this.pixels = new Uint32Array(BREED ** 2);
      const t = new T.DataTexture(new Uint8Array(this.pixels.buffer), BREED, BREED);
      t.minFilter = t.magFilter = T.LinearFilter;
      U.tBilt.value = t;
    }
    if (hoek.z && Math.max(Math.abs(x - hoek.x - BREED / 2), Math.abs(z - hoek.y - BREED / 2)) < 256) return;
    const a = Math.round(x) - BREED / 2,
      b = Math.round(z) - BREED / 2;
    this.pixels.fill(0);
    for (const q of this.grond.vakken) {
      const l = q.links - a,
        t = q.boven - b,
        begin = Math.max(0, l),
        eind = Math.min(BREED, l + q.w);
      if (begin >= eind) continue;
      for (let j = Math.max(0, t); j < Math.min(BREED, t + q.h); j++) {
        let k = (j - t) * q.w + begin - l;
        for (let i = begin; i < eind; i++) this.pixels[j * BREED + i] = kleuren[q.grond[k++]];
      }
    }
    hoek.set(a, b, 1 / BREED);
    U.tBilt.value.needsUpdate = true;
  }
  kaart(c, x, z, s, half) {
    if (!this.plaat) {
      this.plaat = new Image();
      this.plaat.src = this.M.L.url('bilt/kaart.webp');
    }
    if (this.plaat.naturalWidth)
      c.drawImage(this.plaat, half - (MAAT + x) * s, half - (MAAT + z) * s, 3 * MAAT * s, 5 * MAAT * s);
  }
}
