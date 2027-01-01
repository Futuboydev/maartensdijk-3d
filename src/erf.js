// Het erf van de boerderij met de lange stal aan de Dorpsweg: waar elke machine zijn vaste plek heeft, waar de trekker staat om iets aan te koppelen, en
// hoeveel werk er is gedaan. Alleen rekenen; de knoppen staan in erfklus.js.
const MIDDEN = [208.6, 78.9], // x en z, in het midden van de rij
  SCHUIN = (-107.5 * Math.PI) / 180, // de rij staat langs de heg, zo schuin als de lange stal
  TUSSEN = 6, // meter van machine tot machine
  ver = 140; // verder weg teken je een machine op zijn plek niet

const c = Math.cos(SCHUIN),
  s = Math.sin(SCHUIN);

/** van de maten van het erf naar het dorp: a = langs de rij naar het zuiden, b = van de heg af naar de lange stal */
export const uit = (a, b) => [MIDDEN[0] + c * a + s * b, MIDDEN[1] - s * a + c * b];
/** en terug */
export const naar = (x, z) => {
  const dx = x - MIDDEN[0],
    dz = z - MIDDEN[1];
  return [c * dx - s * dz, s * dx + c * dz];
};
const richting = (a, b) => Math.atan2(-(c * a + s * b), -(c * b - s * a)),
  HET_ERF_OP = richting(0, 1);

/** hier staat de trekker als er op zijn eigen plek geen ruimte is: [x, z, kijk], met de neus naar het land */
export const START = [...uit(4, 13), richting(1, 0)];
/** de machines, in de volgorde van de knoppen */
export const MACHINES = [
  'balen',
  'kipper',
  'maaier',
  'hark',
  'pers',
  'gelekipper',
  'giertank',
  'voorlader',
  'opraapwagen',
];
/** en hun plaats in de rij, van noord naar zuid: de giertank kwam er later bij, voor de balenwagen, de voorlader erachter,
 * en helemaal achteraan de opraapwagen */
const PLAATS = [0, 1, 2, 3, 4, 5, -1, 5.6, 6.7];

/** sta je op het erf? ruim = zoveel meter erbij */
export function opErf(x, z, ruim = 0) {
  const [a, b] = naar(x, z);
  return a > -22 - ruim && a < 31 + ruim && b > -5 - ruim && b < 20 + ruim;
}
/** plek van machine n: midden tussen zijn wielen, met de dissel het erf op */
export function plek(n) {
  const [x, z] = uit((PLAATS[n] - 2) * TUSSEN, 0);
  return { x, z, kijk: HET_ERF_OP };
}

export class Erf {
  /** staat = wat er de vorige keer al gedaan was, per machine */
  constructor(staat = {}) {
    this.gedaan = Object.fromEntries(MACHINES.map((m) => [m, Number.isFinite(staat?.[m]) ? Math.max(0, staat[m]) : 0]));
    this.was = {};
  }
  /** zet een machine die los staat op zijn eigen plek */
  zet(naam, W) {
    W.toon(true);
    W.zetOpzij?.(0);
    W.laag = 0;
    W.verzet(plek(MACHINES.indexOf(naam)));
    W.gerold = 0;
    W.sprong = true;
    W.ver = ver;
  }
  /** stand van de tellers van dit bezoek; geeft of er iets bij kwam */
  tel(nu) {
    let meer = false;
    for (const m of MACHINES) {
      const waarde = nu[m] ?? 0;
      const bij = waarde - (this.was[m] ?? waarde);
      this.was[m] = waarde;
      // balen kunnen ook weer van hun plek, dat telt niet terug
      if (bij > 0) {
        this.gedaan[m] += bij;
        meer = true;
      }
    }
    return meer;
  }
}
