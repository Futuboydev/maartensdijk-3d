// De pakjes van de dorpsbezorger in beeld: de stapel bij de winkel, wat je in je armen hebt, wat je hebt neergezet, en de groene
// ringen waar je moet zijn. Welke pakjes waar horen weet bezorger.js.
import * as T from 'three';
import { alsModel } from './valscherm.js';
import { stofNr, Voertuig } from './voertuig.js';
import { net } from './wegmodellen.js';

const NR = 19, // nummer voor wat snel verandert, zie beeld.js
  VER = 260,
  ARM = 0.72, // zo ver voor je
  ONDER = 0.33, // zo ver onder je oog zit de bovenkant
  // halve maten van de drie dozen: breed, hoog, lang
  MAAT = [
    [0.42, 0.26, 0.32],
    [0.34, 0.2, 0.27],
    [0.27, 0.17, 0.22],
  ],
  KLEUR = {
    bruin: [0.36, 0.235, 0.125, 0.85],
    dons: [0.5, 0.36, 0.2, 0.45],
    veer: [0.72, 0.71, 0.67, 0.7],
    kop: [0.02, 0.02, 0.022, 0.8],
  };
const OP = new T.Vector3(0, 1, 0),
  A = new T.Vector3(),
  Q = new T.Quaternion();

/** een kartonnen doos met een strook plakband, een wit etiket zonder tekst en een pijl omhoog op de zijkant */
function doos([b, h, l]) {
  const n = net();
  n.doos('bruin', 0, h / 2, 0, b, h, l);
  n.doos('dons', 0, h + 0.001, 0, b * 0.14, 0.003, l + 0.003);
  for (const s of [-1, 1]) n.doos('dons', 0, h * 0.86, s * (l / 2 + 0.001), b * 0.14, h * 0.28, 0.003);
  n.doos('veer', b * 0.27, h + 0.001, l * 0.16, b * 0.3, 0.003, l * 0.32);
  for (let i = 0; i < 3; i++) n.doos('kop', b * 0.27, h + 0.003, l * (0.08 + i * 0.07), b * 0.2, 0.002, l * 0.025);
  for (const s of [-1, 1]) n.doos('kop', s * (b / 2 + 0.001), h * 0.55, 0, 0.002, h * 0.3, 0.012);
  return n.klaar();
}
/** een ring op de grond met een pijl erboven; ze staan stil, dan blijven ze scherp */
export const ring = () => ({
  ring: alsModel(new T.TorusGeometry(0.95, 0.03, 6, 48).rotateX(Math.PI / 2).translate(0, 0.07, 0), 'groen'),
  punt: alsModel(new T.ConeGeometry(0.17, 0.26, 24).rotateX(Math.PI).translate(0, 2.23, 0), 'groen'),
  steel: alsModel(new T.CylinderGeometry(0.065, 0.065, 0.24, 16).translate(0, 2.48, 0), 'groen'),
});

export class Bezorgbeeld {
  constructor(M) {
    this.M = M;
    const dozen = Object.fromEntries(MAAT.map((m, i) => ['doos' + i, doos(m)])),
      kleur = (V) => {
        for (const [n, k] of Object.entries(KLEUR)) V.U.uMa.value[stofNr(n)].set(...k);
      },
      ringen = ring(),
      zonder = { schaduw: false };
    // wat ligt: de stapel bij de winkel en de pakjes bij de deuren
    this.L = [0, 1, 2, 0, 1, 2].map((i) => {
      const V = new Voertuig(M, { delen: dozen }, 0);
      kleur(V);
      V.deel('doos' + i);
      V.toon(false);
      M.voertuigen.add(V.g);
      M.sch?.add(V.sch);
      return V;
    });
    this.R = MAAT.map(() => {
      const V = new Voertuig(M, { delen: ringen }, 0);
      for (const n in ringen) V.deel(n, null, zonder).frustumCulled = false;
      V.toon(false);
      M.voertuigen.add(V.g);
      return V;
    });
    // de pakjes in je armen
    const H = (this.H = new Voertuig(M, { delen: dozen }, NR));
    kleur(H);
    this.arm = MAAT.map((_, i) => H.deel('doos' + i, null, zonder));
    H.toon(false);
    M.voertuigen.add(H.g);
    this.tijd = 0;
    this.sleutel = '';
  }
  grond(x, z) {
    return this.M.ophoging?.(x, z) || 0;
  }
  /** ligt = twee keer drie pakjes, eerst die bij de deuren en dan de stapel: [x, z, hoek, hoogte] of niets; ringen = plekken */
  zet(ligt, ringen) {
    const sleutel = JSON.stringify([ligt, ringen.map((p) => p.x)]);
    if (sleutel === this.sleutel) return;
    this.sleutel = sleutel;
    this.ringen = ringen;
    this.L.forEach((V, i) => {
      V.toon(!!ligt[i]);
      if (!ligt[i]) return;
      const [x, z, hoek, hoog] = ligt[i];
      V.sprong = true;
      V.zet(A.set(x, this.grond(x, z) + hoog, z), Q.setFromAxisAngle(OP, hoek));
    });
    this.M.schp = null; // de vaste schaduwkaart opnieuw
  }
  /** mee = de nummers die je draagt, of niets */
  tik(dt, S, mee) {
    this.tijd += dt;
    const { L, R, H, ringen = [] } = this;
    for (const V of L) if (V.g.visible) V.zet(A.copy(V.g.position), Q.copy(V.g.quaternion));
    R.forEach((V, i) => {
      const p = ringen[i],
        ziet = !!p && Math.hypot(p.x - S.x, p.z - S.z) < VER;
      if (V.g.visible !== ziet) V.toon(ziet);
      if (!ziet) return;
      V.zet(A.set(p.x, this.grond(p.x, p.z), p.z), Q.identity());
    });
    if (H.g.visible !== !!mee) H.toon(!!mee);
    if (!mee) return;
    let y = 0;
    this.arm.forEach((m, i) => {
      m.visible = mee.includes(i);
      if (!m.visible) return;
      m.position.y = y;
      m.rotation.y = [0.03, -0.09, 0.14][i];
      y += MAAT[i][1];
    });
    // een volle stapel houd je lager, anders zie je de weg niet
    const s = Math.sin(S.kijk),
      c = Math.cos(S.kijk),
      wieg = 0.012 * Math.sin(this.tijd * 7) * Math.min(1, (S.snelheid || 0) / 2);
    H.zet(A.set(S.x - s * ARM, S.oog + (S.h || 0) - ONDER - y + wieg, S.z - c * ARM), Q.setFromAxisAngle(OP, S.kijk));
  }
  weg() {
    this.zet([], []);
    for (const V of [...this.R, this.H]) if (V.g.visible) V.toon(false);
  }
}
/** zo hoog ligt pakje i als alles gestapeld is */
export const stapelhoogte = (i, lijst) => lijst.filter((k) => k < i).reduce((h, k) => h + MAAT[k][1], 0);
