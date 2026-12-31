// De spoorlijn van Utrecht naar Den Dolder, met station Bilthoven. Hij doet hetzelfde als het spoor langs de A27 uit trein.js, met
// een eigen station, eigen palen en andere overwegen. De ligging komt van ProRail, zie bouw/spoorlijn.py.
// De Soestdijkseweg, de Leyenseweg en de fietsers bij het station gaan onder het spoor door, zie tunnels.js.
import { Eilandperron } from './eilandperron.js';
import { Spoorpalen } from './spoorpalen.js';
import { Trein } from './trein.js';

const WEGEN = [
    [-1371, 4300], // Groenekanseweg
  ],
  // hier gaat een weg eronderdoor, zie tunnels.js: daar staat geen paal
  ONDERDOOR = [
    [552, 3475], // Leyenseweg
    [1242, 3170], // Soestdijkseweg Noord
    [1416, 3097], // de fietstunnel bij het station
  ],
  // van west naar oost, om te weten of je in de buurt bent
  LIJN = [
    [-2700, 4860],
    [3330, 2280],
  ];
/** zo ver ben je van deze spoorlijn */
export function verVan(x, z) {
  const [[ax, az], [bx, bz]] = LIJN,
    ux = bx - ax,
    uz = bz - az,
    t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)));
  return Math.hypot(x - ax - ux * t, z - az - uz * t);
}

export class Spoorlijn extends Trein {
  /** spoor uit spoorlijn.json */
  constructor(M, spoor) {
    super(M, spoor);
    this.kruisen = WEGEN;
    // de stoptrein naar Utrecht komt er zo aan, de andere kant op duurt het iets langer
    this.stellen.forEach((t, b) => (t.s = this.perron.L[b].s0 - (b ? 2400 : 900)));
  }
  /** de wegen komen later, zie slagbomen() */
  maakOverweg() {}
  maakPerron() {
    return new Eilandperron(this.M, this.lijn);
  }
  maakLeiding() {
    return new Spoorpalen(this.M, this.lijn, this.los, [...WEGEN, ...ONDERDOOR], this.perron.s0);
  }
  /** dan is het perron er nog niet */
  eerste() {
    return 0;
  }
}
