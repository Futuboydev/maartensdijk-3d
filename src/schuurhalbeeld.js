// De groene schuur open in het dorp: haalt de dichte deur uit de gevel en laat erachter dezelfde binnenkant zien als wanneer je naar
// binnen loopt. Waar je rijdt weet schuurhal.js, hoe het er binnen uitziet schuurbeeld.js.
import { DEUR, MAAT, naarSchuur } from './schuur.js';
import { Schuurbeeld } from './schuurbeeld.js';
import { knipGevel } from './schuurgevel.js';
import { Schuurhal, erbijHal } from './schuurhal.js';
import { K } from './schuurvorm.js';
import { Vorm } from './vorm.js';

const BINNEN = 110, // vanaf hier zie je wat er binnen staat
  GEVEL = 700,
  VLOER = 0.035, // net boven de tegels die er al liggen
  IN = 0.1; // en net achter de gevel

/** kozijn om de opening, en de kast van de roldeur erboven */
function kozijn() {
  const v = new Vorm(),
    { deur: B, deurhoog: H } = MAAT,
    d = 0.13;
  for (const s of [-1, 1]) {
    v.doos(-0.28, 0.12, 0, H + d, s * B - (s > 0 ? 0 : d), s * B + (s > 0 ? d : 0), K.BLIK);
    // rood-witte stootpalen, zodat je ziet hoe breed het is
    for (let i = 0; i < 5; i++)
      v.rol([-0.5, 0.11 + i * 0.22, s * (B + 0.3)], 1, 0.085, 0.11, i % 2 ? K.BLIK : K.ROOD, 14);
  }
  v.doos(-0.28, 0.12, H, H + d, -B, B, K.BLIK);
  return v;
}
/** van ver is de opening gewoon een donker vlak */
function dicht() {
  const v = new Vorm(),
    { deur: B, deurhoog: H } = MAAT;
  v.vlak(
    [
      [0.02, 0, -B],
      [0.02, 0, B],
      [0.02, H, B],
      [0.02, H, -B],
    ],
    [-1, 0, 0],
    K.ZWART,
  );
  return v;
}

export class Schuurhalbeeld {
  /** schuur = Schuur uit schuur.js, balen = Balen uit balen.js */
  static async laad(M, schuur, balen) {
    const { L, I } = M,
      half = I.blok / 2,
      [x, z] = new Schuurhal().midden,
      [naam, deel] = Object.entries(I.delen)
        .flatMap(([n, l]) => l.map((q) => [n, q]))
        .find(([, q]) => Math.abs(q[3] - x) <= half && Math.abs(q[4] + z) <= half),
      [blok] = await L.bin(naam + '.bin', [deel]);
    knipGevel(blok, I.lagen);
    if (!M.vervang(blok.cx, blok.cy, blok)) throw new Error('de groene schuur staat niet in de wereld');
    return new Schuurhalbeeld(M, schuur, balen);
  }
  constructor(M, schuur, balen) {
    this.M = M;
    this.hal = new Schuurhal();
    this.hal.maakOpen(M.terrein);
    erbijHal(M.terrein, this.hal);
    const beeld = (this.beeld = new Schuurbeeld(M, schuur, balen, true)),
      { g } = beeld,
      [a, b] = DEUR.u;
    // een paar centimeter omhoog en naar binnen, dan knippert er niets tegen de gevel en de tegels
    g.matrix.setPosition(DEUR.x + a * IN, VLOER, DEUR.z + b * IN);
    g.matrixWorldNeedsUpdate = true;
    beeld.terug.copy(g.matrix).invert();
    this.binnen = [...g.children];
    this.kozijn = beeld.erbij(kozijn().klaar(), beeld.vast);
    this.dicht = beeld.erbij(dicht().klaar(), beeld.vast);
    M.sc.add(g);
    M.U.uSchuur.value.set(DEUR.x, DEUR.z, a, b);
    M.U.uSchuurM.value.set(MAAT.diep, MAAT.half, MAAT.nok + 0.05, 0);
    M.leven.push(this);
    beeld.tik(0);
    for (const q of this.binnen) q.userData.aan = q.visible;
    M.schp = null;
    M.laatst[0] = 1e9;
  }
  /** voor motor.js, vlak voor het tekenen */
  bij(oog, ver = 1) {
    const { beeld, hal, M } = this,
      d = Math.hypot(hal.ver(oog.x, oog.z), oog.y),
      zie = hal.kijkIn(oog.x, oog.z) && d < GEVEL * Math.max(0.6, ver),
      dichtbij = zie && d < BINNEN;
    beeld.g.visible = zie;
    // droog en uit de zon, alleen zolang je het ziet
    M.U.uSchuurM.value.w = dichtbij ? (MAAT.nok - MAAT.goot) / MAAT.half : 0;
    if (!zie) return;
    this.dicht.visible = !dichtbij;
    for (const q of this.binnen) q.visible = dichtbij && q.userData.aan;
    if (dichtbij) {
      const nu = performance.now(),
        dt = Math.min(0.1, (nu - (this.was ?? nu)) / 1000);
      this.was = nu;
      beeld.tik(dt);
      for (const q of beeld.verborgen) q.visible = false;
    }
    beeld.zon.copy(M.U.uZon.value).transformDirection(beeld.terug);
    beeld.bij(oog);
  }
  raak() {
    return null;
  }
  /** staat er een trekker of wagen binnen? */
  bezet(lijst) {
    return lijst.some((v) => {
      const [l, r] = naarSchuur(v.x, v.z);
      return l > -3 && l < MAAT.diep && Math.abs(r) < MAAT.half;
    });
  }
}
