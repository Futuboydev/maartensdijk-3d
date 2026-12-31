import { Hakselaar } from '../src/hakselaar.js';
import { GeleKipper } from '../src/gelekipper.js';
import { Maaier } from '../src/maaier.js';
import { Giertank } from '../src/giertank.js';
import { Hark } from '../src/hark.js';
import { Pers } from '../src/pers.js';
import { Opraapwagen } from '../src/opraapwagen.js';
import { Kipper } from '../src/kipper.js';
import { laadModel } from '../src/voertuig.js';
import { handstand, proefstanden, proefwaarden } from './machineproef.js';

export const werktuigen = [
  ['Maaier', 'maaier', Maaier],
  ['Hark', 'hark', Hark],
  ['Balenpers', 'pers', Pers],
  ['Kipper', 'trekker', Kipper],
  ['Maïshakselaar', 'hakselaar', Hakselaar, 16, 2],
  ['Gele kipper', 'gelekipper', GeleKipper, 12, 1.8],
  ['Giertank', 'giertank', Giertank, 13, 1.7],
  ['Opraapwagen', 'opraapwagen', Opraapwagen, 14, 1.9],
].map(([naam, model, Soort, afstand = 8, doel = 1]) => ({ naam, model, Soort, afstand, doel, soort: 'werktuig' }));

export function toonbank(M) {
  const voorraad = new Map();
  let w, hoek, hoogte, afstand, doel, tijd, model, hand;
  return {
    get actief() {
      return !!w;
    },
    get modelvoertuig() {
      return w;
    },
    async zet(item, S) {
      if (!voorraad.has(item)) {
        const [model, trekker] = await Promise.all([
          laadModel(M.L, item.model),
          item.Soort === Hakselaar || item.Soort === GeleKipper ? null : laadModel(M.L, 'trekker'),
        ]);
        const nieuw = trekker
          ? new item.Soort(M, model, trekker, M.weiland)
          : item.Soort === Hakselaar
            ? new Hakselaar(M, model)
            : new GeleKipper(M, model, M.weiland);
        M.leven.push(nieuw);
        voorraad.set(item, nieuw);
      }
      w = voorraad.get(item);
      model = item.model;
      hand = null;
      w.verzet({ x: S.x, z: S.z, kijk: S.kijk });
      w.toon(true);
      const geleKipper = w instanceof GeleKipper;
      // Leeg en vanaf de disselkant, zodat ook de bak en steunpoot zichtbaar zijn.
      if (geleKipper) w.vol = 0;
      hoek = S.kijk + (geleKipper ? 2.2 : 0.9);
      hoogte = 0.34;
      afstand = item.afstand;
      doel = item.doel;
      if (w instanceof Hakselaar) {
        Object.assign(w, { draai: 0, pijp: 0, klep: 0.3, laag: 0, toeren: 0 });
        w.wil.klep = 0.3;
      }
      tijd = 0;
    },
    weg() {
      w?.toon(false);
      w = null;
      hand = null;
    },
    handmatig(waarden) {
      if (w && proefstanden(model).length) hand = proefwaarden(model, waarden);
    },
    automatisch() {
      if (hand) tijd = 0;
      hand = null;
      if (w instanceof Hakselaar) w.wil.klep = 0.3;
      if (w instanceof GeleKipper) w.vol = 0;
    },
    draai(a, b) {
      hoek += a;
      hoogte = Math.max(0.06, Math.min(1.47, hoogte - b));
    },
    zoom(f) {
      afstand = Math.min(24, Math.max(3, afstand * f));
    },
    beeld(dt, speel) {
      if (speel) tijd += dt;
      const stand = (1 - Math.cos(tijd * 1.35)) / 2;
      if (hand) {
        handstand(w, model, hand, dt);
      } else if (w instanceof Hakselaar) {
        w.wil.pijp = 1.55 * Math.sin(tijd * 0.44);
        w.wil.laag = stand;
        w.wil.toeren = 1;
        w.tik(speel ? dt : 0);
      } else {
        w.draai = tijd * 6;
        if (w.soort === 'pers') w.klep = stand;
        if (w instanceof Giertank) {
          w.vol = stand;
          w.opzij = Math.min(1, stand * 1.5);
          w.laag = Math.max(0, stand * 3 - 2);
        }
        if (w instanceof Opraapwagen) {
          w.klep = Math.max(0, stand * 2 - 1);
          w.laag = 1 - Math.min(1, stand * 2);
          w.vol = 0.75;
        } else if (w instanceof Kipper) w.kiep = 0.84 * stand;
        if (w.soort === 'maaier' || w.soort === 'hark') {
          w.zetOpzij(stand);
          w.laag = stand;
        }
        w.plaats();
      }
      const r = afstand * Math.cos(hoogte);
      return {
        x: w.x + r * Math.sin(hoek),
        z: w.z + r * Math.cos(hoek),
        y: w.h + doel + afstand * Math.sin(hoogte),
        kijk: hoek,
        hoogte: -hoogte,
      };
    },
  };
}
