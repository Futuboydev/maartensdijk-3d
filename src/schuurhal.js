// De groene schuur in het dorp zelf: waar je naar binnen rijdt, waar je tegenaan stoot en hoe hoog het dak is. Weet niets van beeld,
// dat doet schuurhalbeeld.js. Loop je naar binnen, dan neemt schuurbezoek.js het over.
import { DEUR, HEK, MAAT, naarDorp, naarSchuur, vastIn } from './schuur.js';

const { diep: D, half: H, goot: G, nok: N, deur: B, deurhoog: DH } = MAAT,
  MUUR = 0.35, // zo dik telt een muur voor de camera
  LUCHT = 0.4, // zo ver blijft de camera onder het dak
  ERF = 1.8; // zo ver eromheen telt de grove hoogtekaart van alle daken niet, want die loopt over de muren heen

/** staat er op deze plek iets vast voor wie naar binnen rijdt? */
export function vastVoorWielen(l, r) {
  if (l < 0.3) return Math.abs(r) > B;
  // achter het voerhek staan de koeien
  return r < HEK.r + 0.1 || l > D - 0.3 || vastIn(l, r, 0.05);
}

export class Schuurhal {
  constructor() {
    this.midden = naarDorp(D / 2, 0);
  }
  binnen(x, z, ruim = 0) {
    const [l, r] = naarSchuur(x, z);
    return l > ruim && l < D - ruim && Math.abs(r) < H - ruim;
  }
  nok(r) {
    return N - ((N - G) * Math.min(H, Math.abs(r))) / H;
  }
  /** plek buiten, voor wie op het dak staat: voor de deur */
  naast(x, z) {
    return this.binnen(x, z, -1.5) ? naarDorp(-3, 0) : [x, z];
  }
  /** hoogte van een muur of dak waar de camera niet in mag, 0 als hij hier vrij is; niets als dit niet de schuur is */
  dak(x, z, y) {
    const [l, r] = naarSchuur(x, z),
      naast = Math.max(-l, l - D, Math.abs(r) - H);
    // alleen aan de voorkant is het eromheen vrij: opzij en achter staan andere gebouwen en bomen
    if (naast > MUUR) return l < 0 && l > -ERF && Math.abs(r) < H ? 0 : undefined;
    const top = this.nok(r);
    if (Math.abs(r) > H - MUUR || l > D - MUUR) return top;
    if (l < MUUR) return Math.abs(r) < B - 0.2 && y < DH - 0.2 ? 0 : top;
    return y > top - LUCHT ? top : 0;
  }
  /** hoogte van de balk als de deur tussen jou en de camera (cx, cz) zit, of op minder dan ver meter; anders niets */
  balk(x, z, cx, cz, ver) {
    const [l, r] = naarSchuur(x, z),
      [cl] = naarSchuur(cx, cz);
    if (Math.abs(r) < B && l > -12 && l < D && (Math.abs(l) < ver || cl * Math.sign(l) < 2 * MUUR)) return DH;
  }
  /** zo hoog mag de camera hier hooguit hangen. Niets als hij buiten is */
  plafond(x, z) {
    const [l, r] = naarSchuur(x, z);
    if (Math.abs(r) > H || l < -MUUR || l > D) return undefined;
    if (l < MUUR) return Math.abs(r) < B ? DH - 0.3 : undefined;
    return this.nok(r) - LUCHT;
  }
  /** maakt in het terrein de vloer vrij waar je kunt rijden */
  maakOpen({ bots, grond, I, KW }) {
    const [x0, y0, w, , s] = I.h,
      rij = Math.ceil(w / 8);
    this.vakjes(x0, y0, s, (i, j, l, r) => {
      if (l < -0.7 || (l < -0.1 && Math.abs(r) > B) || l > D || Math.abs(r) > H) return;
      const k = j * rij + (i >> 3),
        bit = 1 << (i & 7);
      bots[k] = vastVoorWielen(l, r) ? bots[k] | bit : bots[k] & ~bit;
    });
    this.vakjes(I.rand[0], I.rand[1], 0.5, (i, j, l, r) => {
      if (l > 0 && l < D && Math.abs(r) < H) grond[j * KW + i] = 1;
    });
  }
  /** alle vakjes van een kaart die op de schuur liggen, met hun plek erin; s = maat van een vakje */
  vakjes(x0, y0, s, doe) {
    const P = [-1, D + 1].flatMap((l) => [-H, H].map((r) => naarDorp(l, r))),
      grens = (k, f) => Math.floor(f(...P.map((p) => (k ? -p[1] - y0 : p[0] - x0))) / s);
    for (let j = grens(1, Math.min); j <= grens(1, Math.max); j++)
      for (let i = grens(0, Math.min); i <= grens(0, Math.max); i++)
        doe(i, j, ...naarSchuur(x0 + (i + 0.5) * s, -(y0 + (j + 0.5) * s)));
  }
  /** voor de deur en niet erachter: van hier kun je naar binnen kijken */
  kijkIn(x, z) {
    const [l] = naarSchuur(x, z);
    return l < 0.5 || this.binnen(x, z);
  }
  ver(x, z) {
    return Math.hypot(x - DEUR.x, z - DEUR.z);
  }
}

/** meer gebouwen waar je in rijdt, met dezelfde vragen als een enkel gebouw */
export class Hallen {
  constructor(lijst) {
    this.lijst = lijst;
  }
  eerste(vraag, ...a) {
    for (const h of this.lijst) {
      const uit = h[vraag](...a);
      if (uit !== undefined) return uit;
    }
  }
  binnen(...a) {
    return this.lijst.some((h) => h.binnen(...a));
  }
  naast(x, z) {
    for (const h of this.lijst) {
      const p = h.naast(x, z);
      if (p[0] !== x || p[1] !== z) return p;
    }
    return [x, z];
  }
  dak(...a) {
    return this.eerste('dak', ...a);
  }
  balk(...a) {
    return this.eerste('balk', ...a);
  }
  plafond(...a) {
    return this.eerste('plafond', ...a);
  }
}
/** een gebouw erbij waar je in kunt rijden, zie terrein.js en camera.js */
export function erbijHal(terrein, hal) {
  const was = terrein.hal;
  terrein.hal = was ? new Hallen([...(was.lijst || [was]), hal]) : hal;
}
