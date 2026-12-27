// De Dorpskerk van binnen: waar je loopt, waar je tegenaan stoot, en hoe je naar binnen en naar buiten gaat.
// De indeling volgt het fotoalbum van de kerkelijke gemeente. Maten en loopruimte zijn geschat.

/** de deur in de toren, en de richting recht naar binnen (X en Z van three.js) */
export const DEUR = { x: -956.2, z: 3.1, u: [0.9781, -0.2079] };
/** kijkrichting recht naar binnen */
export const KIJK = Math.atan2(-DEUR.u[0], -DEUR.u[1]);

/** van dorp naar kerk: hoe ver naar binnen, en hoe ver naar rechts */
export function naarKerk(x, z) {
  const [a, b] = DEUR.u,
    dx = x - DEUR.x,
    dz = z - DEUR.z;
  return [dx * a + dz * b, -dx * b + dz * a];
}
export function naarDorp(l, r) {
  const [a, b] = DEUR.u;
  return [DEUR.x + l * a - r * b, DEUR.z + l * b + r * a];
}

/** maten in meters: begin en eind in de lengte, halve breedte */
export const MAAT = {
  hal: [0, 4.4, 1.9],
  schip: [4.4, 19, 4.6],
  arm: [13.2, 17.4, 7.4],
  koor: [19, 25, 3.2],
  doorgang: 1.25, // halve breedte van de opening tussen toren en schip
  koorboog: 2.75, // halve breedte van de doorgang naar het koor
};
/** rijen banken: van, tot, en binnen- en buitenkant naast het gangpad */
export const BANKEN = { van: 6.3, tot: 13.5, stap: 0.9, r0: 0.68, r1: 3.7 };
export const HEK = { l: 16.4, poort: 1.55, opening: 0.6, half: 2.96 };
export const VONT = { l: 17.45, r: -2.46, straal: 0.29 };
export const PREEK = { l: 18.23, r: 0, straal: 0.77, trap: 20.25 };
// Het orgel staat boven de kansel. Je gaat vanaf het doophek direct op de galerij zitten.
export const ORGEL = { voor: 18.9, vloer: 3.46, bank: 21.6 };

const vloer = (l, r) => {
  const { hal, schip, arm, koor, doorgang } = MAAT,
    b = Math.abs(r);
  return (
    (l > hal[0] - 0.4 && l <= hal[1] - 0.3 && b < hal[2]) ||
    // de muur tussen toren en schip heeft een doorgang
    (l > hal[1] - 0.3 && l < schip[0] + 0.4 && b < doorgang) ||
    (l > schip[0] && l < schip[1] && b < schip[2]) ||
    (l > arm[0] && l < arm[1] && b < arm[2]) ||
    (l >= koor[0] && l < koor[1] && b < (l < koor[0] + 0.45 ? MAAT.koorboog : koor[2]))
  );
};

/** staat hier iets vast, in maten van de kerk */
export function vastIn(l, r) {
  if (!vloer(l, r)) return true;
  const b = Math.abs(r),
    B = BANKEN;
  if (l > B.van - 0.1 && l < B.tot + 0.5 && b > B.r0 && b < B.r1) return true;
  if (Math.hypot(l - PREEK.l, r - PREEK.r) < PREEK.straal) return true;
  if (l > PREEK.l && l < PREEK.trap && b < 0.46) return true;
  if (Math.hypot(l - VONT.l, r - VONT.r) < VONT.straal) return true;
  // Tussen de twee koperen bogen zit de lessenaar, naast de bogen loopt het hek door.
  return Math.abs(l - HEK.l) < 0.11 && b < HEK.half && Math.abs(b - HEK.poort) > HEK.opening - 0.06;
}

export class Kerk {
  constructor() {
    this.binnen = false;
    this.vast = (x, z) => vastIn(...naarKerk(x, z));
  }
  /**
   * Een beeld verder. s = { x, z, vx, vz }: plek en snelheid van wie er loopt.
   * Geeft 'in' of 'uit' als die door de deur loopt.
   */
  tik(s) {
    const [l, r] = naarKerk(s.x, s.z),
      vaart = s.vx * DEUR.u[0] + s.vz * DEUR.u[1];
    if (this.binnen) return l < 0.6 && vaart < -0.2 ? 'uit' : null;
    return l > -0.85 && l < 0.6 && Math.abs(r) < 0.95 && vaart > 0.2 ? 'in' : null;
  }
  /** plek en kijkrichting vlak achter of voor de deur */
  bijDeur(binnen) {
    const [x, z] = naarDorp(binnen ? 1.5 : -2, 0);
    return { x, z, kijk: binnen ? KIJK : KIJK + Math.PI };
  }
  /** sta je voor de deur, buiten */
  dichtbij(x, z) {
    const [l, r] = naarKerk(x, z);
    return !this.binnen && l < 0.6 && Math.hypot(l, r) < 9;
  }
  /** Voorin kun je vanaf beide kanten van het doophek het orgel bespelen. */
  bijOrgel(x, z) {
    const [l, r] = naarKerk(x, z);
    return this.binnen && l > HEK.l - 1.5 && l < MAAT.koor[0] && Math.abs(r) < HEK.half;
  }
  /** de camera als je op de orgelbank zit */
  opBank() {
    const [x, z] = naarDorp(ORGEL.bank, 0);
    return { x, y: ORGEL.vloer + 1.36, z, kijk: KIJK + Math.PI, hoogte: -0.23 };
  }
}
