// De wagen die je in de wagenbouw maakt: een chassis met cabine en een van de drie opbouwen uit bouw/bakwagen.py. Je rijdt ermee als
// een uitvoering van de auto, net als de brandweerwagen.
import * as T from 'three';
import { kleedAan } from './trekker.js';
import { laadModel } from './voertuig.js';
import { heeftModel, legModel } from './wegmodellen.js';

export const OPBOUW = ['kast', 'kipper', 'laadbak'];
/** kleuren van de cabine (lineair) */
export const LAK = {
  wit: [0.62, 0.62, 0.6],
  rood: [0.4, 0.012, 0.01],
  blauw: [0.012, 0.055, 0.26],
  groen: [0.012, 0.13, 0.04],
  geel: [0.68, 0.36, 0.01],
  oranje: [0.62, 0.14, 0.008],
};
const BASIS = 4.1,
  WAT = {
    basis: BASIS,
    voet: [1.24, 3.75],
    hoeken: [
      [-1.24, -3.32],
      [1.24, -3.32],
      [1.24, 4.12],
      [-1.24, 4.12],
    ],
    breedte: 4.3,
    hoog: 1.5,
    top: 28,
    achteruit: 5,
    uitslag: 0.66,
    trek: [5.2, 4, 3, 2.2, 1.4, 0.8],
    versn: [6, 11, 16, 21, 26, 32],
    toeren: { stil: 700, gas: 900, top: 2700, weg: 260 },
    greep: { weg: 11, los: 7, gras: 6.5 },
    stroef: { weg: 0.16, los: 0.6, gras: 0.9 },
    turbo: false,
  },
  BEELD = { ver: 12, op: 1.7, kijk: -0.1, buig: -0.12, neer: -0.3, kap: [0, 2.1, -3.5], wiel: [-1.65, 0.75, 0.9] };

/** de delen op hun plek onder een groep; deel(naam, ouder, opties) maakt een stuk. Geeft wat er beweegt. */
export function zetDelen(model, deel, g, kast = g) {
  const [x, y, z] = model.stuur,
    kolom = new T.Group(),
    wielen = [],
    op = {};
  for (const naam of ['chassis', 'cabine', 'glas']) op[naam] = deel(naam, kast);
  kolom.position.set(-y, z, -x);
  kolom.rotation.x = model.stuurhoek;
  kast.add(kolom);
  op.stuur = deel('stuur', kolom, { schaduw: false });
  for (const naam of OPBOUW) {
    const q = (op[naam] = new T.Group());
    kast.add(q);
    deel(naam, q);
    if (naam === 'kipper') deel('zand', q);
  }
  for (const naam of ['voor', 'achter']) {
    const [ax, b, straal] = model.wielen[naam];
    for (const s of [-1, 1]) {
      const n = new T.Group(),
        kant = new T.Group();
      n.position.set(s * b, straal, -ax);
      if (s > 0) kant.rotation.y = Math.PI;
      n.add(kant);
      g.add(n);
      wielen.push({ n, w: deel(naam + 'wiel', kant), s, voor: naam === 'voor', straal });
    }
  }
  return { op, wielen };
}

/** de wagen waar je in rijdt; klant = alleen gewassen, dus na een proefrit gaat hij terug */
export const EIGEN = { opbouw: 'kast', kleur: 'wit', klant: true };

function bouw(v, model, mens) {
  const { op, wielen } = zetDelen(model, (...a) => v.deel(...a), v.g, v.kast),
    stoel = new T.Group();
  v.wielen.push(...wielen);
  v.rad = op.stuur;
  v.opbouwen = op;
  const wit = v.U.uLak2.value.clone();
  stoel.position.x = -model.opzij;
  v.kast.add(stoel);
  v.chauffeur = kleedAan(v, stoel, mens);
  v.U.uLak2.value.copy(wit);
}

/** elk beeld, als hij op zijn plek staat */
function tik(v) {
  v.chauffeur.g.visible = v.motor && !v.U.uBinnen.value;
  v.rad.rotation.y = v.stuur * 2.2;
  // die van een ander heeft zijn eigen opbouw en kleur
  const { opbouw, kleur } = v.wens || EIGEN;
  if (v.maak === opbouw + kleur) return;
  v.maak = opbouw + kleur;
  for (const naam of OPBOUW) {
    v.opbouwen[naam].visible = naam === opbouw;
    v.opbouwen[naam].traverse((m) => m.userData.schaduw && (m.userData.schaduw.visible = naam === opbouw));
  }
  v.U.uLak.value.set(...LAK[kleur]);
}

let bezig = null;
/** het model ophalen en klaarzetten voor Auto.wisselAuto */
export function laadBakwagen(M) {
  if (heeftModel('bakwagen')) return Promise.resolve();
  return (bezig ||= Promise.all([laadModel(M.L, 'bakwagen'), laadModel(M.L, 'leven')])
    .then(([model, mens]) => {
      const [x, z] = model.stoel;
      legModel('bakwagen', {
        ...model,
        maten: [7.5, 2.45, 3.45],
        oog: [x + 0.05, model.opzij, z + 0.74],
        beeld: BEELD,
        wat: WAT,
        bouw: (v) => {
          v.maak = null;
          bouw(v, model, mens);
        },
        tik,
      });
    })
    .catch((e) => {
      bezig = null;
      throw e;
    }));
}
