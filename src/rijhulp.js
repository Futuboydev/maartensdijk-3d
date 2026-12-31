// Rijhulp buiten een race: rustiger sturen, op de weg blijven en afremmen voor wat er staat. Zit tussen jouw toetsen en het
// voertuig. Stuur je zelf flink, dan doe jij wat jij wilt. Weet niets van beeld of knoppen.

const klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  // zo ver kijkt hij vooruit, in tellen en in meters
  TELLEN = 1.6,
  MINST = 7,
  MEEST = 34,
  STAP = 0.25, // zo fijn als de botsingskaart, anders ziet hij een paaltje niet staan
  RUIM = 0.3, // zoveel ruimte houdt hij aan beide kanten
  // zoveel meer stuur proberen, van weinig naar veel
  STANDEN = [0, -0.12, 0.12, -0.25, 0.25, -0.42, 0.42, -0.65, 0.65, -1, 1, -1.5, 1.5],
  // wat weegt hoe zwaar: niet verder kunnen, naast de weg komen, en jou tegenwerken
  KLAP = 2,
  WEG = 1.5,
  EIGEN = 1,
  VLOT = 9, // zo snel stuurt hij mee, in keer vol stuur per tel
  VOL = 0.5, // stuur je zolang flink dezelfde kant op, dan wil je echt van de weg af
  VAAK = 1 / 20, // zo vaak zoekt hij opnieuw
  TRAAG = 1.6, // onder deze vaart (m/s) doet hij niets: dan zet je hem precies neer
  TREKKER = 3, // en met een trekker pas vanaf hier: op het erf koppel je machines en laad je balen
  KRUIP = 2.2; // en langzamer dan dit remt hij niet voor je

/** zoveel stuur hoort bij deze vaart: op snelheid rustiger, zodat een tik op een toets geen slinger geeft */
export const rust = (v) => 1 / (1 + (Math.max(0, Math.abs(v) - 5) / 15) ** 1.3);

export class Rijhulp {
  constructor() {
    this.aan = true;
    this.begin();
  }
  begin() {
    this.stuurt = this.wil = 0; // hoeveel hij meestuurt, en hoeveel hij zou willen
    this.wacht = 0;
    this.vol = 0; // zo lang stuur je al flink dezelfde kant op
    this.grens = 99; // zo hard kan het hier, in m/s
    this.remt = false;
  }
  /** past de invoer i van voertuig v aan */
  stuur(i, v, dt) {
    const vaart = v.v,
      sport = v.soort === 'auto';
    this.remt = false;
    // een race heeft een eigen rijhulp, en met een trekker in het land rijd je juist overal tegenaan en overheen
    if (
      !this.aan ||
      v.wat.soepel ||
      vaart < (sport ? TRAAG : TREKKER) ||
      i.hand ||
      i.turbo ||
      (!sport && (v.soort !== 'trekker' || !weg(v.M.bodem(v.x, v.z, v.h))))
    ) {
      this.begin();
      return;
    }
    this.vol = Math.abs(i.stuur) > 0.6 ? (this.vol * i.stuur < 0 ? 0 : this.vol) + dt * Math.sign(i.stuur) : 0;
    i.stuur *= rust(vaart);
    if ((this.wacht -= dt) <= 0) {
      this.wacht = VAAK;
      this.zoek(i, v);
    }
    this.stuurt += klem(this.wil - this.stuurt, -dt * VLOT, dt * VLOT);
    i.stuur = klem(i.stuur + this.stuurt, -1, 1);
    // te hard voor wat er komt: gas los en remmen, maar nooit tot je stilstaat
    const over = vaart - Math.max(KRUIP, this.grens);
    if (over <= 0) return;
    this.remt = true;
    i.gas = 0;
    if (over > 0.6) {
      i.tempo = null;
      i.rem = Math.max(i.rem, klem(over * 0.35, 0, 1));
    }
  }
  /** wat gebeurt er met deze stand van het stuur? Geeft hoe ver het vrij is en hoeveel ervan naast de weg ligt */
  proef(v, stuur, ver, ruim) {
    const { wat, M } = v,
      greep = wat.greep.weg,
      most = (greep * 0.9) / (v.v * v.v), // sneller dan de banden kunnen gaat hij de bocht niet om
      hoek = Math.min(wat.uitslag, Math.atan((wat.basis * greep * 1.25) / Math.max(v.v * v.v, 1))) * -stuur,
      draai = klem(Math.tan(hoek) / wat.basis, -most, most),
      vlug = (1.5 / Math.max(v.v, 3)) * STAP, // het stuur is er niet meteen
      [hb, hl] = wat.voet;
    let { x, z, kijk, h } = v,
      naast = 0,
      beurt = 0,
      nu = Math.tan(v.stuur) / wat.basis;
    for (let d = STAP; d <= ver; d += STAP) {
      nu += klem(draai - nu, -vlug, vlug);
      kijk += nu * STAP;
      const s = Math.sin(kijk),
        c = Math.cos(kijk);
      x -= s * STAP;
      z -= c * STAP;
      // de weg kan daar hoger of lager liggen, zoals op de helling naar een tunnel
      h = M.ophoging?.(x, z, h) ?? h;
      const breed = hb + ruim * Math.min(1, 0.4 + d * 0.06),
        raak = (l, o) => M.vast(x - s * l + c * o, z - c * l - s * o, h),
        n = Math.ceil((2 * breed) / 0.25);
      // een paaltje is maar een vakje breed, dus de hele voorkant telt
      for (let k = 0; k <= n; k++) if (raak(hl, -breed + (2 * breed * k) / n)) return { vrij: d - STAP, naast };
      if (++beurt % 3) continue;
      for (const o of [-breed, breed]) {
        if (raak(0, o) || raak(-hl * 0.8, o)) return { vrij: d - STAP, naast };
        const X = x - s * hl + c * o,
          Z = z - c * hl - s * o;
        if (M.hinder(X, Z, v)) return { vrij: d - STAP, naast };
        if (!weg(M.bodem(X, Z, h))) naast += (3 * STAP) / (1 + d * 0.06);
      }
    }
    return { vrij: ver, naast };
  }
  zoek(i, v) {
    const ver = klem(v.v * TELLEN, MINST, MEEST),
      opWeg = weg(v.M.bodem(v.x, v.z, v.h)),
      // hoe harder je zelf stuurt, hoe minder hij zich met de weg bemoeit
      jij = Math.abs(i.stuur),
      telt = opWeg
        ? WEG * (1 - 0.4 * klem((jij - 0.15) * 2, 0, 1)) * (1 - klem((Math.abs(this.vol) - VOL) * 4, 0, 1))
        : 0;
    let beste = null;
    for (const erbij of STANDEN) {
      const stuur = klem(i.stuur + erbij, -1, 1),
        p = this.proef(v, stuur, ver, RUIM),
        prijs = (ver - p.vrij) * KLAP + p.naast * telt + Math.abs(erbij) * EIGEN * (1 + 2 * jij);
      if (!beste || prijs < beste.prijs) beste = { ...p, prijs, erbij };
      if (!erbij && prijs < 0.05) break;
    }
    this.wil = beste.erbij;
    const rem = v.wat.greep.weg * 0.35;
    this.grens = beste.vrij >= ver ? 99 : Math.sqrt(2 * rem * Math.max(0, beste.vrij - 1.2));
  }
}
const weg = (g) => g === 1 || g === 0;
