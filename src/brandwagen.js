// De brandweerwagen waar je zelf mee rijdt. Hij is een uitvoering van de auto, net als de vrachtwagen in wegmodellen.js, maar met
// een eigen model uit bouw/brandwagen.py, iemand achter het stuur en blauwe zwaailichten.
import * as T from 'three';
import { kleedAan } from './trekker.js';
import { laadModel } from './voertuig.js';
import { heeftModel, legModel } from './wegmodellen.js';

const BASIS = 4.2,
  WAT = {
    basis: BASIS,
    voet: [1.26, 3.95],
    // hij steekt achter verder uit dan voor
    hoeken: [
      [-1.05, -3.58],
      [1.05, -3.58],
      [1.26, -3.3],
      [1.26, 4.1],
      [1.1, 4.26],
      [-1.1, 4.26],
      [-1.26, 4.1],
      [-1.26, -3.3],
    ],
    breedte: 4.6,
    hoog: 1.6,
    top: 29, // ruim 100 km/u
    achteruit: 5,
    uitslag: 0.66,
    trek: [5.4, 4.2, 3.2, 2.3, 1.5, 0.9],
    versn: [6, 11, 16, 21, 26, 32],
    toeren: { stil: 700, gas: 900, top: 2600, weg: 260 },
    greep: { weg: 11, los: 7, gras: 6.5 },
    stroef: { weg: 0.16, los: 0.6, gras: 0.9 },
    turbo: false,
  },
  BEELD = { ver: 12.5, op: 1.75, kijk: -0.1, buig: -0.12, neer: -0.3, kap: [0, 2.2, -3.75], wiel: [-1.75, 0.8, 0.9] };

/** welke lamp er nu brandt: twee korte flitsen links, dan twee rechts. 0 = uit, 1 = links, 2 = rechts */
export function flits(tijd) {
  const t = (tijd * 1.9) % 1,
    q = (t * 2) % 1;
  return q < 0.22 || (q > 0.36 && q < 0.6) ? (t < 0.5 ? 1 : 2) : 0;
}

/** de delen op hun plek; v = de auto */
function bouw(v, model, mens) {
  const kast = v.kast,
    [x, y, z] = model.stuur,
    kolom = new T.Group(),
    stoel = new T.Group();
  v.deel('romp', kast);
  v.deel('glas', kast);
  kolom.position.set(-y, z, -x);
  kolom.rotation.x = model.stuurhoek;
  kast.add(kolom);
  v.rad = v.deel('stuur', kolom, { schaduw: false });
  // kleedAan is voor de trekkers: die geeft het voertuig ook hun kleuren
  const kleur = [v.U.uLak.value.clone(), v.U.uLak2.value.clone()];
  stoel.position.x = -model.opzij;
  kast.add(stoel);
  v.chauffeur = kleedAan(v, stoel, mens);
  v.U.uLak.value.copy(kleur[0]);
  v.U.uLak2.value.copy(kleur[1]);
  for (const naam of ['voor', 'achter']) {
    const [ax, b, straal] = model.wielen[naam];
    for (const s of [-1, 1]) {
      const n = new T.Group(),
        kant = new T.Group();
      n.position.set(s * b, straal, -ax);
      if (s > 0) kant.rotation.y = Math.PI;
      n.add(kant);
      v.g.add(n);
      v.wielen.push({ n, w: v.deel(naam + 'wiel', kant), s, voor: naam === 'voor', straal });
    }
  }
}

/** elk beeld, als hij op zijn plek staat */
function tik(v) {
  v.chauffeur.g.visible = v.motor && !v.U.uBinnen.value;
  v.rad.rotation.y = v.stuur * 2.2;
  v.U.uFlits.value = v.zwaai ? flits(v.tijd) : 0;
}

let bezig = null;
/** het model ophalen en klaarzetten voor Auto.wisselAuto */
export function laadBrandwagen(M) {
  if (heeftModel('brandwagen')) return Promise.resolve();
  return (bezig ||= Promise.all([laadModel(M.L, 'brandwagen'), laadModel(M.L, 'leven')])
    .then(([model, mens]) => {
      const [x, z] = model.stoel;
      legModel('brandwagen', {
        ...model,
        maten: [7.8, 2.5, 3.2],
        oog: [x + 0.05, model.opzij, z + 0.74],
        beeld: BEELD,
        wat: WAT,
        bouw: (v) => bouw(v, model, mens),
        tik,
      });
    })
    .catch((e) => {
      bezig = null;
      throw e;
    }));
}
