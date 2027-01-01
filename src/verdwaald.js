// Een schot van de F-35 dat een drone mist, geeft soms brand op een van de vaste plekken in het dorp of het bos. Dat kost een boete.
// Schiet je zonder drones, dan telt dat alleen in de buurt van zo'n plek.
// Blus je de brand zelf, dan krijg je die terug en verder niets: aan je eigen brand verdien je dus nooit.
import { PLEKKEN as BOS } from './bosbrand.js';
import { PLEKKEN as DORP } from './blus.js';

export const BOETE = 100,
  MEEST = 2; // vaker breekt er in een missie geen brand uit
const KANS = { raket: 0.5, kogels: 0.25, los: 0.15 },
  DICHTBIJ = 1000; // zonder drones kun je kiezen waar je schiet: verder dan dit van een plek gebeurt er niets

/** de plek het dichtst bij de inslag, of niets; mag = { dorp, bos(plek) } zegt waar het nu kan */
export function brandplek(x, z, mag) {
  const L = [
    ...(mag.dorp ? DORP.map((p, nr) => ({ p, nr, waar: 'dorp' })) : []),
    ...BOS.map((p, nr) => ({ p, nr, waar: 'bos' })).filter((q) => mag.bos(q.p)),
  ].map((q) => ({ ...q, ver: Math.hypot(q.p.x - x, q.p.z - z) }));
  return L.length ? L.reduce((a, b) => (b.ver < a.ver ? b : a)) : null;
}

export class Verdwaald {
  /** dorp() en bos() = de klus waarmee je daar blust, chinook() = kun jij een bosbrand blussen, boete(euro) = geeft wat er betaald is */
  constructor(op, kans = Math.random) {
    Object.assign(this, { op, kans });
    this.n = 0;
  }
  begin() {
    this.n = 0;
  }
  /** een raket of een handvol kogels komt ergens neer; geeft { waar, boete } als er brand uitbreekt */
  inslag({ x, z, raket, los, vrij }) {
    if (this.n >= MEEST || this.kans() >= KANS[los ? 'los' : raket ? 'raket' : 'kogels']) return null;
    const { op } = this,
      [dorp, bos] = [op.dorp(), op.bos()],
      plek = brandplek(x, z, {
        dorp: !!dorp && !dorp.kapot && !dorp.W.plek,
        bos: (p) => !!bos && op.chinook() && !bos.W.plek && bos.W.land(p.x, p.z),
      });
    if (!plek || (vrij && plek.ver > DICHTBIJ)) return null;
    const klus = plek.waar === 'dorp' ? dorp : bos;
    if (!klus.brand(plek.nr)) return null;
    this.n++;
    // pas betalen als het echt brandt
    klus.boete = op.boete(BOETE);
    return { waar: plek.waar, boete: klus.boete };
  }
}
