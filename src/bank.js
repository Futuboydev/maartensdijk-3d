// De bank: een persoonlijke lening, een hypotheek op een pand, elke speldag een termijn, en wat er gebeurt als je niet betaalt. Een
// speldag telt als een maand en loopt alleen als je speelt. Weet niets van beeld; het kasboek (progressie.js) heeft het geld.
export const RENTE = { lening: 0.09, hypotheek: 0.04 }, // per jaar, dus per twaalf speldagen
  LOOPTIJD = { lening: [12], hypotheek: [120, 240] }, // speldagen
  INLEG = 0.25, // dit deel van een pand betaal je zelf
  GEDULD = 3; // zoveel keer niet betalen, dan verkoopt de bank je bezit
const BASIS = 100, // dit kan iedereen lenen
  DEEL = [0.3, 0.1, 3], // van je vermogen, en meer na elke afgeloste lening, tot drie
  MEEST = 50000,
  NETJES = 6, // zo lang moet een lening lopen voor hij meetelt als netjes afgelost
  WACHT = 14; // speldagen zonder lening na een faillissement
const heel = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);

/** wat je per speldag betaalt als je som in n termijnen aflost */
export function termijn(soort, som, n) {
  const r = RENTE[soort] / 12;
  return Math.ceil((som * r) / (1 - (1 + r) ** -n) - 1e-9);
}
/** hoeveel termijnen er nog komen, en wat ze samen kosten */
export function plan({ soort, rest, per }) {
  let n = 0,
    som = 0;
  for (let r = rest; r > 0 && n < 999; n++) {
    r += Math.floor((r * RENTE[soort]) / 12);
    const nu = Math.min(per, r);
    som += nu;
    r -= nu;
  }
  return { n, som };
}
/** rommel uit de opslag eruit; heeft(id) = is dit pand van jou */
export function leesBank(oud, heeft) {
  const gezien = new Set();
  return {
    dag: heel(oud?.dag),
    goed: heel(oud?.goed),
    failliet: heel(oud?.failliet),
    wacht: heel(oud?.wacht),
    lening: (Array.isArray(oud?.lening) ? oud.lening : [])
      .filter((q) => {
        const sleutel = q?.soort === 'hypotheek' ? q.pand : 'lening',
          goed =
            q &&
            Object.hasOwn(RENTE, q.soort) &&
            heel(q.rest) > 0 &&
            heel(q.per) > 0 &&
            (q.soort === 'lening' || heeft(q.pand)) &&
            !gezien.has(sleutel);
        if (goed) gezien.add(sleutel);
        return goed;
      })
      .map(({ soort, pand, rest, per, som, open, achter, keer }) => ({
        ...{ soort, rest, per, som: heel(som) || rest, open: heel(open), achter: heel(achter), keer: heel(keer) },
        ...(soort === 'hypotheek' && { pand }),
      })),
  };
}

export class Bank {
  constructor(kas) {
    this.kas = kas;
  }
  get B() {
    return this.kas.staat.bank;
  }
  get schuld() {
    return this.kas.sandbox ? 0 : this.B.lening.reduce((s, q) => s + q.rest, 0);
  }
  /** wat er elke speldag af gaat */
  get lasten() {
    return this.B.lening.reduce((s, q) => s + Math.min(q.per, q.rest), 0);
  }
  /** na een faillissement leent de bank een tijd niets uit; geeft hoeveel speldagen nog */
  get straf() {
    return Math.max(0, this.B.wacht - this.B.dag);
  }
  hypotheek(pand) {
    return this.B.lening.find((q) => q.soort === 'hypotheek' && q.pand === pand);
  }
  /** hoeveel je nu zonder onderpand kunt lenen: een deel van wat je bezit, en meer als je eerder netjes afloste */
  get ruimte() {
    const { B, kas } = this,
      [deel, erbij, tot] = DEEL;
    if (kas.sandbox || this.straf || B.lening.some((q) => q.soort === 'lening' || q.achter)) return 0;
    const som = BASIS + Math.max(0, kas.vermogen) * (deel + erbij * Math.min(tot, B.goed));
    return Math.min(MEEST, Math.floor(som / 10) * 10);
  }
  leen(som) {
    if (!Number.isSafeInteger(som) || som < 10 || som > this.ruimte) return false;
    this.erbij('lening', som, LOOPTIJD.lening[0]);
    this.kas.staat.geld += som;
    this.kas.bewaarNu();
    return true;
  }
  erbij(soort, som, n, x) {
    this.B.lening.push({ soort, rest: som, per: termijn(soort, som, n), som, open: 0, achter: 0, keer: 0, ...x });
  }
  /** een pand met hypotheek: wat je zelf inlegt, wat je leent en wat het per speldag kost */
  aanbod(prijs, n) {
    const inleg = Math.ceil(prijs * INLEG),
      som = prijs - inleg;
    return { inleg, som, n, per: termijn('hypotheek', som, n) };
  }
  get magHypotheek() {
    return !this.kas.sandbox && !this.straf && !this.B.lening.some((q) => q.achter);
  }
  /** in een keer alles aflossen */
  losAf(q) {
    const { kas, B } = this;
    if (!B.lening.includes(q) || kas.geld < q.rest) return false;
    kas.staat.geld -= q.rest;
    this.klaar(q);
    kas.bewaarNu();
    return true;
  }
  klaar(q) {
    this.B.lening.splice(this.B.lening.indexOf(q), 1);
    if (q.keer >= NETJES) this.B.goed++;
  }
  /** het is speldag d; geeft wat er gebeurde: ['betaald', euro], ['klaar', lening], ['tekort', keren nog], ['verkocht', L], ['failliet'] */
  dag(d) {
    const { B, kas } = this,
      nieuw = d > B.dag;
    if (!Number.isSafeInteger(d) || d === B.dag) return [];
    B.dag = d;
    if (!nieuw || kas.sandbox || !B.lening.length) return [];
    const uit = [];
    let betaald = 0,
      nog = GEDULD;
    for (const q of [...B.lening]) {
      if (!B.lening.includes(q)) continue; // zojuist met het pand verkocht
      q.rest += Math.floor((q.rest * RENTE[q.soort]) / 12);
      q.open = Math.min(q.rest, q.open + q.per);
      // alles wat openstaat, en anders zoveel hele termijnen als kan
      const som = kas.geld >= q.open ? q.open : Math.floor(kas.geld / q.per) * q.per;
      kas.staat.geld -= som;
      q.rest -= som;
      q.open -= som;
      betaald += som;
      if (som) q.keer++;
      if (!q.rest) {
        this.klaar(q);
        uit.push(['klaar', q]);
      } else if (!q.open) q.achter = 0;
      else if (++q.achter >= GEDULD) {
        const weg = this.verkoop(q);
        if (!weg) {
          kas.opnieuw();
          return [['failliet']];
        }
        uit.push(['verkocht', weg]);
      } else nog = Math.min(nog, GEDULD - q.achter);
    }
    if (betaald) uit.unshift(['betaald', betaald]);
    if (nog < GEDULD) uit.push(['tekort', nog]);
    kas.bewaarNu();
    return uit;
  }
  /** de bank verkoopt net genoeg om deze lening af te lossen; geeft wat er weg is, of niets als het niet genoeg is */
  verkoop(q) {
    const { kas, B } = this,
      weg = [],
      bezit = () => [
        ...kas.staat.vastgoed.map((id) => ({
          ...{ soort: 'pand', id, waarde: kas.verkoopprijs(id) - (this.hypotheek(id)?.rest || 0) },
          doe: () => kas.verkoopVastgoed(id, true),
        })),
        ...kas.staat.voertuigen.map((id) => ({
          ...{ soort: 'voertuig', id, waarde: kas.voertuigwaarde(id) },
          doe: () => {
            kas.staat.geld += kas.voertuigwaarde(id);
            return kas.verlies(id);
          },
        })),
        ...kas.aandelen().map((a) => ({ soort: 'aandeel', ...a })),
      ];
    if (q.pand) {
      // eerst het pand waar de lening op rust
      weg.push({ soort: 'pand', id: q.pand });
      kas.verkoopVastgoed(q.pand, true);
    }
    while (B.lening.includes(q) && kas.geld < q.rest) {
      const mis = q.rest - kas.geld,
        L = bezit()
          .filter((w) => w.waarde > 0)
          .sort((a, b) => a.waarde - b.waarde),
        // het kleinste dat genoeg is, en anders het grootste
        w = L.find((v) => v.waarde >= mis) || L.at(-1);
      if (!w || !w.doe()) return null;
      weg.push({ soort: w.soort, id: w.id });
    }
    if (B.lening.includes(q)) {
      kas.staat.geld -= q.rest;
      B.lening.splice(B.lening.indexOf(q), 1);
    }
    B.goed = 0;
    return weg;
  }
  /** schoon na een faillissement; dat blijft wel bekend */
  schoon() {
    const { dag, failliet } = this.B;
    this.kas.staat.bank = { dag, goed: 0, failliet: failliet + 1, wacht: dag + WACHT, lening: [] };
  }
}
