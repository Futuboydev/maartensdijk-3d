// Hoe heel zijn je voertuigen, en wat kost het om ze te laten maken? Schade blijft bewaard tot je bij een garage betaalt, ook als je
// uitstapt of het spel sluit. Alleen rekenen; waar de garages staan weet garage.js, en hoe schade ontstaat schade.js.
import { VOERTUIGEN } from './progressie.js';

const klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  DEEL = 0.4, // alles kapot kost zoveel van een nieuwe
  DEUKEN = 6, // net zoveel als in schade.js
  RITS = 0.004; // minder verschil hoeft niet meteen bewaard

/** voertuigen die van jou zijn, met hun eigen conditie; de rest is van een ander en staat de volgende keer weer heel klaar */
export const HOUDT = [
  'auto',
  'motorfiets',
  'vrachtwagen',
  'trekker',
  'heli',
  'f35',
  'chinook',
  'bak_kast',
  'bak_kipper',
  'bak_laadbak',
];
/**
 * Wat voor voertuig is dit? De auto en de motorfiets delen een toestel, zie wegmodellen.js; de taxi is je eigen auto. v.bak = de opbouw
 * van een vrachtwagen die je zelf bouwde; die van een klant heeft dat niet */
export const welk = (v) =>
  v.soort !== 'auto'
    ? v.soort
    : v.variant === 'bakwagen' && v.bak
      ? 'bak_' + v.bak
      : (v.variant || 'auto').replace('taxi', 'auto');
/** hele euro's in stappen van vijf; naam komt uit welk() */
export const reparatie = (naam, schade) =>
  schade < 0.005 ? 0 : Math.max(5, Math.round((schade * (VOERTUIGEN[naam]?.prijs || 200) * DEEL) / 5) * 5);
/** voor in beeld: 100 is heel, en zolang hij nog rijdt minstens 1 */
export const procent = (schade) => klem(Math.round((1 - (schade || 0)) * 100), 1, schade > 0.004 ? 99 : 100);

const getal = (n, a, b) => (Number.isFinite(n) ? klem(n, a, b) : 0);
function geldig(q) {
  const s = getal(q?.s, 0, 1);
  if (!s) return null;
  const d = (Array.isArray(q.d) ? q.d : [])
    .filter((p) => Array.isArray(p) && p.length === 4 && p.every(Number.isFinite))
    .slice(0, DEUKEN)
    .map(([a, y, b, diep]) => [klem(a, -9, 9), klem(y, -1, 5), klem(b, -9, 9), klem(diep, 0, 0.24)]);
  return { s, d };
}

export class Conditie {
  constructor(bewaar) {
    this.bewaar = bewaar;
    const oud = bewaar?.lees('conditie', null);
    this.staat = {};
    for (const n of HOUDT) {
      const q = geldig(oud?.[n]);
      if (q) this.staat[n] = q;
    }
  }
  /** je stapt in: geef hem de schade die hij had */
  begin(v) {
    const naam = welk(v);
    if (v.vanWie !== naam || !HOUDT.includes(naam)) {
      const q = this.staat[naam];
      v.schade = q?.s || 0;
      v.deuken = (q?.d || []).map((p) => [...p]);
    }
    v.vanWie = naam;
    v.gemeld = Math.floor((v.schade || 0) / 0.25);
  }
  /** hij is er niet meer: een nieuwe is weer heel */
  vergeet(v) {
    delete this.staat[welk(v)];
    v.vanWie = null;
    v.total = false;
    this.bewaar?.zet('conditie', this.staat);
  }
  /** hier staat een nieuwe voor in de plaats, of alles is weg */
  wis(namen = HOUDT) {
    for (const n of namen) delete this.staat[n];
    this.bewaar?.zet('conditie', this.staat);
  }
  /** kwam er schade bij, dan onthouden; nu = ook het kleinste beetje */
  onthoud(v, nu = false) {
    const naam = welk(v);
    if (v.vanWie !== naam || !HOUDT.includes(naam)) return;
    const was = this.staat[naam]?.s || 0,
      s = v.schade || 0;
    if (s === was || (!nu && Math.abs(s - was) < RITS)) return;
    if (s)
      this.staat[naam] = {
        s,
        d: (v.deuken || []).map((p) => p.map((n) => Math.round(n * 1000) / 1000)),
      };
    else delete this.staat[naam];
    this.bewaar?.zet('conditie', this.staat);
  }
}
/** iets betalen van je speelgeld; geeft of je genoeg had */
export function betaal(PR, bedrag) {
  if (PR.sandbox || bedrag === 0) return true;
  if (!Number.isSafeInteger(bedrag) || bedrag < 0 || PR.geld < bedrag) return false;
  PR.staat.geld -= bedrag;
  PR.bewaarNu();
  return true;
}
