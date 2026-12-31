// De taxi: een vierdeurs uitvoering van je eigen auto, met een achterbank en rechtsachter een deur die echt open gaat. Het model komt
// uit bouw/taxi.py. Hij rijdt als de auto, net als de wagens in wegmodellen.js.
import * as T from 'three';
import { laadModel } from './voertuig.js';
import { heeftModel, legModel } from './wegmodellen.js';

const WAT = {
    basis: 2.72,
    voet: [0.9, 2.3],
    hoeken: [
      [-0.8, -2.12],
      [0, -2.28],
      [0.8, -2.12],
      [0.91, -1.4],
      [0.91, 1.4],
      [0.82, 2.2],
      [0, 2.33],
      [-0.82, 2.2],
      [-0.91, 1.4],
      [-0.91, -1.4],
    ],
    breedte: 2.75,
    hoog: 0.75,
    top: 46,
    achteruit: 8,
    uitslag: 0.6,
    trek: [6.2, 5.2, 4.1, 3.1, 2.3, 1.6],
    versn: [11, 18, 26, 34, 42, 50],
    toeren: { stil: 800, gas: 1900, top: 5600, weg: 700 },
    greep: { weg: 13, los: 7, gras: 6 },
    stroef: { weg: 0.13, los: 0.8, gras: 1.4 },
    handrem: 4.8,
    turbo: false,
  },
  BEELD = { ver: 6.2, op: 1.05, kijk: 0.05, buig: -0.16, kap: [0, 1.22, -0.95], wiel: [-1.5, 0.55, 0.6] };

/** zo ver gaat de deur open, in radialen */
export const OPEN = 1.12;

function bouw(v, model) {
  const { kast } = v,
    [sx, sy, sz] = model.stuur,
    kolom = new T.Group(),
    deur = new T.Group();
  for (const n of ['romp', 'binnen', 'glas']) v.deel(n, kast);
  kolom.position.set(-sy, sz, -sx);
  kolom.rotation.x = -model.stuurhoek;
  kast.add(kolom);
  v.stuurwiel = v.deel('stuur', kolom);
  deur.position.set(-model.scharnier[1], 0, -model.scharnier[0]);
  kast.add(deur);
  v.deel('deur', deur);
  v.deel('glasdeur', deur);
  v.deur = deur;
  v.deurOpen = 0;
  for (const [i, [x, y]] of model.assen.entries())
    for (const s of [-1, 1]) {
      const n = new T.Group(),
        kant = new T.Group();
      n.position.set(s * y, model.straal, -x);
      if (s > 0) kant.rotation.y = Math.PI;
      n.add(kant);
      v.g.add(n);
      v.deel('klauw', kant);
      v.wielen.push({ n, w: v.deel('wiel', kant), s, voor: !i, straal: model.straal });
    }
}
/** elk beeld, als hij op zijn plek staat; deurOpen loopt van 0 tot 1. De deur zit rechts en draait om zijn voorkant naar buiten */
const tik = (v) => void (v.deur.rotation.y = OPEN * v.deurOpen);

let bezig = null;
/** het model ophalen en klaarzetten voor Auto.wisselAuto */
export function laadTaxi(M) {
  if (heeftModel('taxi')) return Promise.resolve();
  return (bezig ||= laadModel(M.L, 'taxi')
    .then((model) =>
      legModel('taxi', {
        ...model,
        maten: [4.6, 1.85, 1.62],
        beeld: BEELD,
        wat: WAT,
        bouw: (v) => bouw(v, model),
        tik,
      }),
    )
    .catch((e) => {
      bezig = null;
      throw e;
    }));
}
