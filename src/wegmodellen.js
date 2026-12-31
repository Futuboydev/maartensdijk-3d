// De vrachtwagen en de motorfiets: ze rijden als de auto, met een eigen model, rijgedrag en plek voor de camera. De modellen
// komen uit bouw/vrachtwagen.py en bouw/motorfiets.py. Lokaal is -z vooruit.
import { laadModel } from './voertuig.js';

export const WEGMODELLEN = ['auto', 'motorfiets', 'vrachtwagen'];
const EIGEN = {
  motorfiets: {
    oog: [-0.1, 0, 1.45],
    beeld: { ver: 4.4, op: 0.5, kijk: 0.14, buig: -0.22, kap: [0, 1.2, -0.62], wiel: [-0.8, 0.5, 0.3] },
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
/** het model, als het geladen is */
export const wegmodel = (soort) => modellen.get(soort);
/** haalt het model op; de auto zelf is er altijd al */
export function laadWegmodel(L, soort) {
  if (!EIGEN[soort] || modellen.has(soort)) return Promise.resolve();
  if (!bezig.has(soort))
    bezig.set(
      soort,
      laadModel(L, soort)
        .then((m) => void modellen.set(soort, { ...m, ...EIGEN[soort] }))
        .finally(() => bezig.delete(soort)),
    );
  return bezig.get(soort);
}
/** maakt van auto v een motorfiets of vrachtwagen, of weer een auto. Is het model er nog niet, dan komt dat later */
export function kleed(v, soort) {
  if (soort === (v.variant || 'auto') || (EIGEN[soort] && !modellen.has(soort))) return;
  v.wisselAuto(soort);
  v.rijder = v.helm = null;
  if (soort !== 'motorfiets') return;
  // de motor hangt met wielen en al in de bocht, en voorvork, koplamp en voorwiel draaien samen om het balhoofd
  const { balhoofd, straal, assen } = v.model,
    [voor, achter] = v.wielen;
  v.kast.add(voor.n, achter.n);
  voor.n.position.set(0, 0, -balhoofd);
  voor.w.position.set(0, straal, balhoofd - assen[0][0]);
  v.deel('vork', voor.n);
  v.rijder = v.deel('rijder', v.kast);
  v.helm = v.deel('helm', v.rijder);
}
/** wie afstapt, zit er niet meer op */
export function bemand(v, zit) {
  if (!v.rijder) return;
  for (const m of [v.rijder, v.helm]) {
    m.visible = zit;
    if (m.userData.schaduw) m.userData.schaduw.visible = zit;
  }
}
