// Wat er in het spel gebeurt en de dorpsbeurs merkt: wie ergens werkt steunt de koers, brand en botsingen drukken hem. Iedereen
// houdt zijn eigen lijst bij en deelt wat hij weet in de kamer. Een regel staat er maar een keer in, hoe vaak hij ook langskomt, dus
// iedereen rekent met hetzelfde. Weet niets van beeld of geld; beurs.js maakt er een koers van.
import { DEUR as BAKKERIJ } from './bakker.js';
import { START as ERF } from './erf.js';
import { DEUR as GROTESTAL } from './grotestal.js';
import { DEUR as KOFFIE } from './koffieplek.js';
import { VELDEN } from './rondvlucht.js';
import { DEUR as SCHUUR } from './schuur.js';
import { DEUR as SLAGERIJ } from './slagerij.js';
import { DEUR as MELKSTAL } from './stal.js';
import { DEUR as WAGENBOUW } from './wagenbouw.js';

export const DUUR = 1440, // minuten: in een dag is alles weer vergeten, elke minuut een beetje
  WERK = 0,
  BRAND = 1,
  BOTSING = 2,
  MEEST = { werk: 0.08, schade: 0.15, zelf: 0.04 }; // zover gaat de koers, en zover krijg je hem met alleen jouw werk
const TELT = [0.004, 0.03, 0.01], // een klus, een minuut brand in een gebouw, een botsing
  KEER = [3, 4, 1], // vaker per minuut telt niet
  SPELING = 5, // zoveel minuten mag de klok van een ander voorlopen
  BRONNEN = 24,
  REGELS = 60, // per speler
  SAMEN = 120, // in een bericht
  BIJ = 35; // meter van de deur: dit hoort nog bij het bedrijf
/** waar de bedrijven van beurs.js staan; een taxi staat overal */
export const PLEK = {
  grotestal: GROTESTAL,
  melkstal: MELKSTAL,
  schuur: SCHUUR,
  loonwerk: { x: ERF[0], z: ERF[1] },
  bakkerij: BAKKERIJ,
  slagerij: SLAGERIJ,
  koffie: KOFFIE,
  wagenbouw: WAGENBOUW,
  taxi: null,
  helikopter: VELDEN.noord,
};
const IDS = Object.keys(PLEK);
/** welk werk bij welk bedrijf hoort: de soort klus uit progressie.js */
export const WERKT = {
  bakker: 'bakkerij',
  wagen: 'wagenbouw',
  melken: 'melkstal',
  kalfjes: 'melkstal',
  ophalen: 'melkstal',
  koeien: 'schuur',
  uitmesten: 'schuur',
  voeren: 'grotestal',
  akker: 'loonwerk',
  loonwerk: 'loonwerk',
};
/** het bedrijf op deze plek, of niets */
export const bedrijfBij = (x, z) =>
  IDS.find((id) => PLEK[id] && Math.hypot(PLEK[id].x - x, PLEK[id].z - z) < BIJ) || null;
const sleutel = (n, soort, tik) => `${n} ${soort} ${tik}`;

/** alles wat er bekend is: van elke speler (een los nummer, geen naam) zijn regels [bedrijf, soort, minuut, hoe vaak] */
export class Nieuws {
  constructor() {
    this.van = new Map(); // bron -> Map(sleutel -> regel)
  }
  /** een regel erbij; kwam hij al eens langs, dan telt alleen het hoogste aantal */
  zet(bron, [n, soort, tik, keer]) {
    let L = this.van.get(bron);
    if (!L) {
      if (this.van.size >= BRONNEN) this.van.delete(this.oudste());
      this.van.set(bron, (L = new Map()));
    }
    const k = sleutel(n, soort, tik),
      was = L.get(k)?.[3] || 0,
      nu = Math.min(KEER[soort], Math.max(was, keer));
    if (nu === was) return false;
    L.set(k, [n, soort, tik, nu]);
    if (L.size > REGELS) L.delete([...L].reduce((a, b) => (b[1][2] < a[1][2] ? b : a))[0]);
    return true;
  }
  oudste() {
    const vers = ([, L]) => Math.max(0, ...[...L.values()].map((r) => r[2]));
    return [...this.van].reduce((a, b) => (vers(b) < vers(a) ? b : a))[0];
  }
  /** jij deed of zag iets bij dit bedrijf */
  meld(bron, id, soort, tik, keer = 1) {
    const n = IDS.indexOf(id);
    if (n < 0) return false;
    const was = this.van.get(bron)?.get(sleutel(n, soort, tik))?.[3] || 0;
    // werk telt op; brand en botsingen zijn zoals je ze nu ziet
    return this.zet(bron, [n, soort, tik, soort === WERK ? was + keer : keer]);
  }
  /** weg met wat niet meer telt */
  veeg(tik) {
    for (const [bron, L] of this.van) {
      for (const [k, r] of L) if (tik - r[2] >= DUUR * 2) L.delete(k);
      if (!L.size) this.van.delete(bron);
    }
  }
  /** hoeveel de koers nu hoger en lager staat: { werk, schade }, als deel */
  stand(id, tik) {
    const n = IDS.indexOf(id);
    let werk = 0,
      schade = 0;
    for (const L of this.van.values()) {
      let zelf = 0;
      for (const [m, soort, toen, keer] of L.values()) {
        const oud = tik - toen;
        if (m !== n || oud < 0 || oud >= DUUR) continue;
        const k = TELT[soort] * keer * (1 - oud / DUUR);
        if (soort === WERK) zelf += k;
        else schade += k;
      }
      werk += Math.min(MEEST.zelf, zelf);
    }
    return { werk: Math.min(MEEST.werk, werk), schade: Math.min(MEEST.schade, schade) };
  }
  /** jouw regels, om te bewaren */
  eigen(bron) {
    return [...(this.van.get(bron)?.values() || [])];
  }
  /** wat je in de kamer vertelt: ook wat je van anderen weet, zodat wie later komt hetzelfde ziet; het nieuwste eerst */
  deel() {
    const L = [...this.van].flatMap(([bron, R]) => [...R.values()].map((r) => [bron, ...r]));
    return L.sort((a, b) => b[3] - a[3] || (a.join() < b.join() ? -1 : 1)).slice(0, SAMEN);
  }
  /** wat een ander vertelt; nu = jouw minuut */
  hoor(regels, nu) {
    for (const [bron, ...r] of regels) if (r[2] <= nu + SPELING && nu - r[2] < DUUR) this.zet(bron, r);
  }
}
const heel = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
const regel = (r) =>
  Array.isArray(r) &&
  r.length === 4 &&
  heel(r[0], IDS.length - 1) &&
  heel(r[1], 2) &&
  heel(r[2], 1e9) &&
  heel(r[3], KEER[r[1]]) &&
  r[3] > 0;
const isBron = (b) => typeof b === 'string' && /^[a-z0-9]{6}$/.test(b);
export const nieuweBron = (kans = Math.random) =>
  Array.from({ length: 6 }, () => Math.floor(kans() * 36).toString(36)).join('');
/** wat van een ander komt, nagekeken */
export const keurNieuws = (w) =>
  Array.isArray(w)
    ? w.slice(0, SAMEN).filter((r) => Array.isArray(r) && r.length === 5 && isBron(r[0]) && regel(r.slice(1)))
    : [];
/** wat er bewaard was, nagekeken */
export const leesNieuws = (oud) => ({
  bron: isBron(oud?.bron) ? oud.bron : null,
  regels: (Array.isArray(oud?.regels) ? oud.regels : []).filter(regel).slice(-REGELS),
});
/** in hoeveel gebouwen van elk bedrijf het nu brandt; W = Blus */
export function brandBij(W) {
  const uit = {};
  for (const f of W.panden) {
    const id = f.k > 0 && bedrijfBij(...W.uit(f.x, f.z));
    if (id) uit[id] = (uit[id] || 0) + 1;
  }
  return uit;
}
/** hier rekent de beurs mee */
export const NIEUWS = new Nieuws();
