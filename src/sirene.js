// Ruimte maken voor de brandweer: wie een sirene ziet of hoort naderen, mindert vaart en gaat naar de kant. Weet niets van beeld.

const VOOR = 85, // zover voor de wagen uit gaan ze opzij
  NAAST = 14, // en tot hij er helemaal langs is
  BREED = 16, // verder van zijn weg af heb je er geen last van
  GEDULD = 20; // staat hij zo lang stil, dan rijdt iedereen weer door

/** komt een van deze sirenes op deze plek af? Een sirene = { x, z, kijk, vx, vz } */
export const nadert = (sirenes, x, z) =>
  sirenes.some((q) => {
    const dx = x - q.x,
      dz = z - q.z,
      s = Math.sin(q.kijk),
      c = Math.cos(q.kijk),
      vooruit = -dx * s - dz * c,
      opzij = Math.abs(dx * c - dz * s);
    // verder weg telt een bocht in de weg mee
    return (
      vooruit > -6 && vooruit < VOOR && opzij < BREED + vooruit * 0.35 && (vooruit < NAAST || opzij < vooruit * 1.2)
    );
  });

/** moet a (in het verkeer) nu ruimte maken? Houdt zelf bij hoe lang hij al wacht */
export function maakPlaats(a, sirenes, dt) {
  const komt = sirenes.length > 0 && nadert(sirenes, a.x, a.z);
  if (!komt) a.opzij = Math.max(0, (a.opzij || 0) - dt * 4);
  else if (sirenes.every((q) => Math.hypot(q.vx || 0, q.vz || 0) < 2))
    a.opzij = Math.min(GEDULD + 4, (a.opzij || 0) + dt);
  return komt && a.opzij < GEDULD;
}
/** hoe hard nog: rustig opzij sturen, en dan stilstaan */
export const kruip = (nog) => (Math.abs(nog) > 0.12 ? 4 : 0.4);
