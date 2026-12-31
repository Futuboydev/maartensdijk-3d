// De vrachtwagen en de motorfiets: ze rijden als de auto, met een eigen model, rijgedrag en plek voor de camera. De modellen
// komen uit bouw/vrachtwagen.py en bouw/motorfiets.py. Lokaal is -z vooruit. Hier staan ook de modellen van de andere wagens,
// zie eigenwagens.js.
import * as T from "three";
import { laadModel, stofNr } from "./voertuig.js";

export const WEGMODELLEN = ["auto", "motorfiets", "vrachtwagen"];
/** alles waar de auto in kan veranderen; de laatste twee kies je niet in het menu, die staan bij de kazerne en de wagenbouw */
export const AUTOS = [...WEGMODELLEN, "brandwagen", "bakwagen"];
const EIGEN = {
  motorfiets: {
    oog: [-0.1, 0, 1.45],
    beeld: {
      ver: 4.4,
      op: 0.5,
      kijk: 0.14,
      buig: -0.22,
      kap: [0, 1.2, -0.62],
      wiel: [-0.8, 0.5, 0.3],
    },
    wat: {
      voet: [0.425, 1.08],
      basis: 1.52,
      breedte: 1.45,
      hoog: 0.82,
      top: 50,
      uitslag: 0.46,
      // licht en vlot weg, maar minder rubber op de weg dan een auto
      versn: [14, 21, 28, 36, 44, 54],
      trek: [10.5, 8.8, 7, 5.2, 3.6, 2.4],
      greep: { weg: 12.5, los: 5.5, gras: 4.8 },
      toeren: { stil: 1050, gas: 2400, top: 8200, weg: 800 },
      handrem: 4.6,
    },
  },
  vrachtwagen: {
    oog: [1.76, 0.54, 2.16],
    beeld: {
      ver: 11,
      op: 1.32,
      kijk: -0.32,
      buig: -0.16,
      neer: -0.36,
      kap: [0, 1.85, -3.2],
      wiel: [-1.75, 0.75, 0.85],
    },
    wat: {
      voet: [1.1, 3.13],
      basis: 3.91,
      breedte: 3.26,
      hoog: 1.5,
      top: 27,
      achteruit: 5,
      uitslag: 0.62,
      // acht ton diesel: rustig weg, vaak schakelen en lang uitrollen
      versn: [4.5, 8, 12, 17, 22.5, 30],
      trek: [4.5, 3.6, 2.7, 2, 1.55, 1.25],
      greep: { weg: 9, los: 5, gras: 4.4 },
      stroef: { weg: 0.1, los: 0.8, gras: 1.4 },
      toeren: { stil: 620, gas: 900, top: 2500, weg: 260 },
      handrem: 3.8,
      turbo: false,
    },
  },
};
const modellen = new Map(),
  bezig = new Map();
/** een model uit public/data erbij, zie brandwagen.js */
export const legModel = (soort, model) => modellen.set(soort, model);
/** de auto zelf is er altijd al */
export const heeftModel = (soort) => soort === "auto" || modellen.has(soort);
export const wegmodel = (soort) => modellen.get(soort);

/** het model van de motorfiets of de vrachtwagen ophalen en klaarzetten voor Auto.wisselAuto */
export function laadWegmodel(M, soort) {
  if (heeftModel(soort)) return Promise.resolve();
  if (!bezig.has(soort))
    bezig.set(
      soort,
      laadModel(M.L, soort)
        .then(
          (m) =>
            void legModel(soort, {
              ...m,
              ...EIGEN[soort],
              bouw: soort === "motorfiets" && bouwMotor,
            }),
        )
        .finally(() => bezig.delete(soort)),
    );
  return bezig.get(soort);
}
/** de motor hangt met wielen en al in de bocht, en voorvork, koplamp en voorwiel draaien samen om het balhoofd */
function bouwMotor(v) {
  const { balhoofd, straal, assen } = v.model;
  v.deel("romp", v.kast);
  for (const voor of [true, false]) {
    const n = new T.Group(),
      w = v.deel("wiel", n);
    n.position.set(0, voor ? 0 : straal, voor ? -balhoofd : -assen[1][0]);
    if (voor) {
      w.position.set(0, straal, balhoofd - assen[0][0]);
      v.deel("vork", n);
    }
    v.kast.add(n);
    v.wielen.push({ n, w, s: -1, voor, straal });
  }
  v.rijder = v.deel("rijder", v.kast);
  v.helm = v.deel("helm", v.rijder);
}
/** wie afstapt, zit er niet meer op */
export function bemand(v, zit) {
  if (!v.rijder) return;
  for (const m of [v.rijder, v.helm]) {
    m.visible = zit;
    if (m.userData.schaduw) m.userData.schaduw.visible = zit;
  }
}

/** bouwt een model van losse blokken, buizen en bollen; ook voor wat er in brand staat (blusding.js) */
export function net() {
  const P = [],
    N = [],
    M = [],
    U = [],
    I = [];
  function voeg(g, stof, x, y, z) {
    const { position: p, normal: n } = g.attributes,
      basis = P.length / 4,
      m = stofNr(stof);
    for (let i = 0; i < p.count; i++) {
      P.push(
        (x + p.getX(i)) * 4000,
        (y + p.getY(i)) * 4000,
        (z + p.getZ(i)) * 4000,
        0,
      );
      N.push(n.getX(i), n.getY(i), n.getZ(i), 0.92);
      M.push(m, m, 0, 255);
      U.push(0.5, 0.5);
    }
    for (const i of g.index.array) I.push(i + basis);
  }
  return {
    doos: (k, x, y, z, b, h, l, hoek = 0) =>
      voeg(new T.BoxGeometry(b, h, l).rotateX(hoek), k, x, y, z),
    bol: (k, x, y, z, b, h, l) =>
      voeg(new T.SphereGeometry(1, 16, 10).scale(b, h, l), k, x, y, z),
    as: (k, x, y, z, r, b) =>
      voeg(
        new T.CylinderGeometry(r, r, b, 24).rotateZ(Math.PI / 2),
        k,
        x,
        y,
        z,
      ),
    stang(k, a, b, r) {
      const van = new T.Vector3(...a),
        tot = new T.Vector3(...b),
        lijn = tot.clone().sub(van);
      const vorm = new T.CylinderGeometry(r, r, lijn.length(), 10);
      vorm.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          lijn.normalize(),
        ),
      );
      voeg(vorm, k, ...van.lerp(tot, 0.5).toArray());
    },
    /** een schuin dakvlak: s = kant, van de nok naar b opzij, van hoogte y omhoog met h, en l lang naar beide kanten */
    vlak(k, s, b, y, h, l) {
      const lang = Math.hypot(b, h),
        g = new T.BoxGeometry(lang, 0.04, 2 * l).rotateZ(-s * Math.atan2(h, b));
      voeg(g, k, (s * b) / 2, y + h / 2, 0);
    },
    klaar() {
      const g = new T.BufferGeometry();
      for (const [naam, waarden, n] of [
        ["a_p", P, 4],
        ["a_n", N, 4],
        ["a_m", M, 4],
        ["a_u", U, 2],
      ])
        g.setAttribute(naam, new T.Float32BufferAttribute(waarden, n));
      g.setIndex(I);
      g.boundingSphere = new T.Sphere(new T.Vector3(), 5);
      return g;
    },
  };
}
