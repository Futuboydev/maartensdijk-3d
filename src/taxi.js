// Taxiritten: waar mensen wachten, langs welke straten je rijdt en wat een rit oplevert. Alleen rekenwerk; wat je ziet staat in
// passagier.js en taxiwagen.js, en het spel in taxiklus.js.
import { DEUR as bakker } from './bakker.js';
import { DEUR as brandweer } from './brandweer.js';
import { DEUR as kerk } from './kerk.js';
import { DEUR as koffie } from './koffieplek.js';
import { DEUR as maarten } from './maartenskerk.js';
import { DEUR as raadhuis } from './raadhuis.js';
import { DEUR as school } from './klas.js';
import { DEUR as sport } from './sporthal.js';

/** plekken waar iemand in of uit wil stappen: gebouwen die je kunt zien, nooit een woning. De namen gaan door de vertaling */
export const PLEKKEN = [
  { naam: 'de bakkerij', ...bakker },
  { naam: 'de supermarkt', x: -564.7, z: 287.3 },
  { naam: 'de sporthal', ...sport },
  { naam: 'de Sint-Maartenskerk', ...maarten },
  { naam: 'de Kingschool', ...school },
  { naam: 'het koffiehuis', ...koffie },
  { naam: 'het raadhuis', ...raadhuis },
  { naam: 'de brandweerkazerne', ...brandweer },
  { naam: 'de Dorpskerk', ...kerk },
];
export const BIJ = 11, // meter van de halte: dichtbij genoeg om te stoppen
  STIL = 0.45, // m/s
  VER = 140, // zo ver lopen mensen naar een halte
  KORT = 350, // een rit is nooit korter dan dit
  HARD = 70 / 3.6; // sneller dan dit vindt je passagier eng

const VAST = 6, // euro bij het instappen
  KM = 17, // en per kilometer
  FOOI = 0.5; // zoveel komt er hooguit bij als je netjes rijdt

/** meters van een lijn [x, z] */
export const lengte = (P) => P.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
/** wat een rit oplevert, met netjes van 0 tot 1: { rit, fooi } in hele euro's */
export function loon(meters, netjes) {
  const rit = Math.round(VAST + (Math.max(0, meters) / 1000) * KM);
  return { rit, fooi: Math.round(rit * FOOI * Math.max(0, Math.min(1, netjes))) };
}

/**
 * De halte bij een plek: { naam, x, z, kijk, stoep: [x, z], weg } met x en z waar de auto staat, langs de stoeprand, en stoep waar de
 * klant wacht. wegen = Robotwegen, net = Wandelnet met alle stoepen, wegen.vrij(x, z) = er ligt bestrating en er staat niets. Neemt de
 * stoep die het dichtst bij de plek is en waar een auto langs kan staan; null als die er niet is.
 */
export function halte(wegen, net, { naam, x, z }) {
  const S = [];
  for (const l of net.L)
    if (!l.over && l.breed > 0.5)
      for (let s = 0.5; s < l.lang; s += 2) {
        const [a, b] = net.op(l, s),
          d = Math.hypot(a - x, b - z);
        if (d < VER) S.push([d, a, b, Math.min(l.breed, 1.6)]);
      }
  for (const [, a, b, breed] of S.sort((p, q) => p[0] - q[0])) {
    const weg = wegen.bij(a, b),
      rand = weg.d - breed; // van het midden van de straat tot de stoeprand
    if (rand < 1.4 || rand > 6.5 || weg.s < 4 || weg.s > weg.w.lang - 4) continue;
    // naar rechts is naar de stoep
    const rx = (a - weg.x) / weg.d,
      rz = (b - weg.z) / weg.d,
      ux = rz,
      uz = -rx,
      r = rand - 1.25,
      op = (q, v) => [weg.x + rx * q + ux * v, weg.z + rz * q + uz * v],
      // de deur zit achter het midden: de klant staat ernaast
      mid = 1.1,
      vlak = [-2.4, -1.2, 0, 1.2, 2.4].every((v) => [r - 0.9, r, r + 0.9].every((q) => wegen.vrij(...op(q, mid + v)))),
      pad = vlak && [0, 0.35, 0.7, 1].every((k) => wegen.vrij(...op(r + 1 + (weg.d - r - 1) * k, 0)));
    if (!pad) continue;
    const [X, Z] = op(r, mid);
    return { naam, x: X, z: Z, kijk: Math.atan2(-ux, -uz), stoep: [a, b], weg };
  }
  return null;
}
/** de straten van de ene halte naar de andere, als [x, z]; null als het niet kan */
export const route = (wegen, van, naar) => wegen.zoek(van.weg || wegen.bij(van.x, van.z), naar.weg);

/** een nieuwe rit: iemand in de buurt van x, z, naar een plek die ver genoeg weg is. toeval() geeft 0 tot 1 */
export function nieuweRit(wegen, haltes, x, z, vorige = null, toeval = Math.random) {
  const ver = (h) => Math.hypot(h.x - x, h.z - z),
    van = haltes.filter((h) => h.naam !== vorige && ver(h) > 25).sort((a, b) => ver(a) - ver(b));
  for (const a of van) {
    const kan = haltes
      .filter((b) => b !== a)
      .map((b) => ({ van: a, naar: b, P: route(wegen, a, b) }))
      .filter((r) => r.P && lengte(r.P) >= KORT);
    if (kan.length) return kan[Math.min(kan.length - 1, Math.floor(toeval() * kan.length))];
  }
  return null;
}

/** hoe tevreden je passagier is, van 0 tot 1. Botsen, naast de weg rijden, te hard rijden en hard remmen kosten punten */
export class Netjes {
  constructor() {
    this.punten = 1;
    this.v = null;
  }
  af(n) {
    this.punten = Math.max(0, this.punten - n);
  }
  /** v = snelheid, ruig = naast de weg */
  tik(dt, v, ruig) {
    if (!(dt > 0)) return;
    if (ruig && Math.abs(v) > 1) this.af(0.05 * dt);
    if (Math.abs(v) > HARD) this.af(0.06 * dt);
    if (this.v !== null) {
      this.ruk = (this.ruk || 0) + ((Math.abs(this.v) - Math.abs(v)) / dt - (this.ruk || 0)) * Math.min(1, dt * 6);
      if (this.ruk > 7.5) this.af(0.12 * dt);
    }
    this.v = v;
  }
  /** k = hoe hard de klap was, van 0 tot 1 */
  klap(k) {
    this.af(0.1 + 0.25 * Math.min(1, k));
  }
  get sterren() {
    return 1 + Math.round(this.punten * 4);
  }
}
