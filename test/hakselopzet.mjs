// Het maïsland met de hakselaar, twee trekkers en twee wagens, zonder browser. Voor tweetrekkers.mjs en naastrijden.mjs.
import { dorp } from './dorp.mjs';
import { Bijrijder } from '../src/bijrijder.js';
import { plek } from '../src/erf.js';
import { Hakselaar } from '../src/hakselaar.js';
import { Hakselteam } from '../src/hakselteam.js';
import { Kuilplaat, wand } from '../src/kuilplaat.js';
import { Land } from '../src/land.js';
import { Maiskipper } from '../src/maiskipper.js';
import { Maiswerk } from '../src/maiswerk.js';
import { Oogster } from '../src/oogster.js';
import { Opraapwagen } from '../src/opraapwagen.js';
import { Rit } from '../src/rit.js';
import { laadModel } from '../src/voertuig.js';

export const DT = 1 / 30,
  hoek = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  even = () => new Promise((r) => setTimeout(r, 0));

export async function opzet(vorm) {
  const M = dorp(),
    S = { x: 0, z: 0, kijk: 0, t: {}, joy: [0, 0], zet: (x, z, kijk) => Object.assign(S, { x, z, kijk }) },
    R = Object.assign(new Rit({ M, S, kaart: null, naam: () => '' }), { vorm }),
    [k, tr, h, o] = await Promise.all(
      ['gelekipper', 'trekker', 'hakselaar', 'opraapwagen'].map((n) => laadModel(M.L, n)),
    ),
    W = new Maiskipper(M, k, tr, new Land(), {}),
    raap = new Opraapwagen(M, o, o, new Land(), { mais: (n, voor) => W.telMee(n, 'mais', voor) }),
    H = new Hakselaar(M, h),
    mais = new Maiswerk(H, W);
  mais.raap = raap;
  M.leven = [W, raap, H];
  M.vloot = [];
  M.voeg = (v) => M.vloot.push(v);
  M.muurBij = wand;
  const plaat = (M.kuilplaat = new Kuilplaat());
  plaat.wagens = () => [...M.vloot.filter((v) => v.g.visible), W, raap];
  const terug = (w) => {
    w.toon(true);
    w.verzet(plek(w === W ? 5 : 8));
  };
  [W, raap].forEach(terug);
  const O = R.erbij(new Oogster(M, H)),
    GK = { M, R, S, W, H, O, mais, zelf: false, zetTerug: terug };
  GK.hulpje = new Bijrijder(M, W, H, mais);
  GK.team = new Hakselteam(GK);
  const stap = () => {
    GK.team.tik(DT);
    for (const v of M.vloot) if (v.g.visible && v !== O) v.tik(DT);
    O.tik(DT);
    W.tik(DT);
    raap.tik(DT);
    mais.tik(DT);
    plaat.tik(DT);
  };
  return { M, S, R, W, raap, H, O, mais, GK, plaat, stap };
}
