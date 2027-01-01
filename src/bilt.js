// Land en straatnamen bij de kaart of op weg naar het zuiden. Panden en bomen
// alleen rond de speler. Geen extra download bij de start op de Dorpsweg.
import * as T from 'three';
import { BiltGrond, WATER, GRAS, BOS, ASFALT, GRIJS, KLINKER, PAD, STOEP, MAAT } from './biltgrond.js';
import { dichtbij, pakUit, panden } from './buiten.js';
import { Tunnelbeeld } from './tunnelbeeld.js';
import { Tunnels } from './tunnels.js';
import { Wegennet } from './wegennet.js';

const BREED = 1536,
  NABIJ = 750, // meter; uit de lucht halen we alles op
  GROF = 4, // meter per beeldpunt van het plaatje voor verder weg
  TEGELIJK = 3; // zoveel vakken tegelijk ophalen uit de lucht
const afstand = (q, x, z) =>
  Math.hypot(Math.max(0, q.links - x, x - q.links - q.w), Math.max(0, q.boven - z, z - q.boven - q.h));

// Eén schuivend vlak rond de speler. Rood is water/land/weg, groen de
// verharding, blauw het groen of een zandpad, nul in de laatste component is buiten de grens.
const kleuren = Uint32Array.from({ length: 256 }, (_, k) => {
  const n = k >= ASFALT ? k & ~1 : k,
    r = n === WATER ? 0 : n >= ASFALT ? 255 : 128,
    g = { [GRIJS]: 85, [STOEP]: 170, [KLINKER]: 255 }[n] || 0,
    b = n === BOS || n === PAD ? 255 : n === GRAS ? 128 : 0;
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
    // zonder dit bestand blijft de grond dicht
    const bakken = await M.L.json('tunnels.json').catch(() => null);
    this.net = net;
    this.grond = grond;
    if (M.vooruit.lucht) this.haalVakken();
    grond.kaart = (...a) => this.kaart(...a);
    await this.overzicht();
    if (bakken) {
      this.tunnels = new Tunnels(bakken);
      this.tunnelbeeld = new Tunnelbeeld(M, this.tunnels);
      M.O.open(bakken.flatMap((t) => t.gat));
      M.kernland?.opnieuwPlaten();
    }
    M.buiten.vlakten.push(grond);
    // lukt dit niet, dan is het alleen stil op straat
    this.wegen = await M.L.json('bilt/net.json').catch(() => null);
    return true;
  }
  /** verkeer en strepen; het wegennet van het hele land kan later komen dan dit land */
  verkeer() {
    const { M, grond } = this,
      W = M.wegennet,
      n = W.wegen.length;
    W.erbij(this.wegen);
    this.wegen = null;
    M.strepen?.erbij(W, W.wegen.slice(n), (x, z) => (grond.cel(x, z) & ~1) === ASFALT);
    M.wegErbij?.(W);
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
      panden(pakUit(buf), M.U, this.g, q.x - MAAT / 2, q.y + MAAT / 2, 0, !!q.extra, true);
    }
    if (q.bomen.byteLength) await M.G.omgevingRustig(q.bomen, 4);
    if (q.extra) {
      for (const soort of ['auto', 'lamp']) M.D.erbij(soort, q.extra[soort]);
      M.zetBuiten({ heg: q.extra.heg });
    }
    q.bomen = null;
    q.staat = true;
    return true;
  }
  /** hoeveel van elk vakje bestraat is, zie randen() in bouw/biltstraat.py; alleen dichtbij, want het is twee keer zo groot als de grond */
  async randen(q) {
    q.randBezig = true;
    const b = await this.M.L.bin('bilt/' + q.x + '_' + q.y + '_rand.bin').catch(() => null);
    // zonder zijn de randen wat hoekig
    q.randBezig = false;
    if (!b) return void (q.randOpnieuw = performance.now() + 15000);
    q.rand = new Uint8Array(b);
    this.M.U.uBilt.value.z = 0;
  }
  /** heggen en schuttingen, zie bouw/bilttuin.py; zonder dit bestand is het gras gewoon open */
  async tuin(q) {
    q.tuin = true;
    const { M } = this,
      naam = 'bilt/' + q.x + '_' + q.y;
    try {
      const [vorm, lijst] = await Promise.all([M.L.bin(naam + '_tuin.bin'), M.L.bin(naam + '_heg.bin')]);
      panden(pakUit(vorm), M.U, this.g, q.x - MAAT / 2, q.y + MAAT / 2);
      const H = new Int16Array(lijst);
      for (let i = 0; i < H.length; i += 6) {
        const p = [0, 1, 2, 3].map((k) => H[i + k] / 10 + (k & 1 ? q.y : q.x));
        M.G.heg(...p, H[i + 4] / 100, H[i + 5] / 100, [0.95, 1, 0.9]);
      }
      M.laatst[0] = 1e9;
    } catch {
      q.tuin = false;
      q.tuinOpnieuw = performance.now() + 15000;
    }
  }
  /** Wat op de route ligt gaat voor. Vul een vrije plek meteen weer, ook als het volgende beeld even op zich laat wachten. */
  haalVakken() {
    const { vooruit } = this.M,
      { vakken } = this.grond,
      nu = performance.now();
    for (const q of vakken) q.nog = vooruit.ver((x, z) => afstand(q, x, z));
    let ruimte = TEGELIJK - vakken.filter((q) => q.bezig && !q.staat).length;
    for (const q of vakken.filter((q) => !q.bezig && !(nu < q.opnieuw)).sort((a, b) => a.nog - b.nog)) {
      if (q.nog >= NABIJ && (!vooruit.lucht || ruimte <= 0)) break;
      ruimte--;
      this.vul(q).then(() => {
        if (vooruit.lucht) this.haalVakken();
      });
    }
  }
  tik(oog, ver) {
    const { x, z } = oog,
      { vooruit } = this.M;
    if (!this.grond) {
      if (
        !this.bezig &&
        (vooruit.lucht || z > 1600 || (x > 1120 && z > -1730)) &&
        !(performance.now() < this.opnieuw)
      ) {
        this.opnieuw = performance.now() + 15000;
        this.laad();
      }
      return;
    }
    this.tunnelbeeld?.bij(oog);
    if (this.wegen && this.M.wegennet) this.verkeer();
    const nu = performance.now(),
      { vakken } = this.grond;
    this.haalVakken();
    for (const q of vakken) {
      const d = afstand(q, x, z);
      if (d > 2 * NABIJ) q.rand = null;
      // Ook straatranden en tuinen alvast ophalen op de vliegroute, binnen het bestaande geheugenvenster.
      else if (d < NABIJ || (vooruit.lucht && q.nog < NABIJ)) {
        if (!q.rand && !q.randBezig && !(nu < q.randOpnieuw)) this.randen(q);
        if (!q.tuin && !(nu < q.tuinOpnieuw)) this.tuin(q);
      }
    }
    if (vakken.some((q) => afstand(q, x, z) < NABIJ)) this.schuif(x, z);
    else this.M.U.uBilt.value.z = 0;
    dichtbij(this.g, oog, Math.min(ver, Math.max(600, oog.y * 14)), this.M.G.krap);
  }
  /** heel De Bilt en Bilthoven in een grover plaatje: zo ligt het land er ook al als je het van ver ziet */
  async overzicht() {
    const { U } = this.M,
      [west, zuid, oost, noord] = this.grond.rand,
      n = GROF * (this.M.klein ? 2 : 1),
      b = Math.ceil((oost - west) / n),
      h = Math.ceil((noord - zuid) / n),
      som = new Uint16Array(b * h * 4),
      uit = new Uint8Array(b * h * 4);
    for (const q of this.grond.vakken) {
      const x0 = q.links - west,
        z0 = q.boven + noord;
      for (let j = 0, k = 0; j < q.h; j++)
        for (let i = 0; i < q.w; i++) {
          const c = kleuren[q.grond[k++]];
          if (!c) continue;
          const o = (Math.floor((z0 + j) / n) * b + Math.floor((x0 + i) / n)) * 4;
          som[o] += c & 255;
          som[o + 1] += (c >> 8) & 255;
          som[o + 2] += (c >> 16) & 255;
          som[o + 3]++;
        }
      // in stukjes, anders hapert het beeld
      await new Promise((r) => setTimeout(r, 8));
    }
    for (let o = 0; o < som.length; o += 4) {
      const m = som[o + 3];
      if (!m) continue;
      for (let i = 0; i < 3; i++) uit[o + i] = som[o + i] / m;
      uit[o + 3] = (255 * m) / (n * n);
    }
    const t = new T.DataTexture(uit, b, h);
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    U.tBiltV.value = t;
    U.uBiltV.value.set(west, -noord, 1 / (b * n), 1 / (h * n));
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
        for (let i = begin; i < eind; i++, k++) {
          const c = kleuren[q.grond[k]],
            n = q.rand?.[k],
            s = q.rand?.[k + q.w * q.h];
          this.pixels[j * BREED + i] = c && n !== undefined ? (c & 0xffff0000) | (s << 8) | n : c;
        }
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
