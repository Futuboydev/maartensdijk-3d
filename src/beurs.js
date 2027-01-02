// De dorpsbeurs: koersen, dividend en het rekenwerk van kopen en verkopen. Weet niets van de pagina.
// Alles is verzonnen en gaat niet over echte bedrijven. Een koers volgt alleen uit de tijd: iedereen ziet op hetzelfde moment dus
// dezelfde koers, ook zonder server, en opnieuw laden verandert niets. Daar komt bij wat er in het spel gebeurt, zie beursnieuws.js.
import { leesNieuws, NIEUWS } from './beursnieuws.js';

export const TIK = 60000, // elke minuut een nieuwe koers
  DAG = 1440, // tikken
  KOSTEN = 0.01, // van elke koop en verkoop
  MEEST = 500; // aandelen per bedrijf
const TERUG = 14, // zoveel dagen dividend krijg je hooguit in een keer
  SPELING = 5, // zoveel minuten mag je klok achterlopen
  LOG = 40;

/**
 * start = koers in centen waar hij omheen beweegt, wild = hoe ver hij daarvan af kan, ex = op welke minuut van de dag het dividend
 * eraf gaat, dividend = deel van de koers per dag, over = hoe vaak er geen dividend komt
 */
export const BEDRIJVEN = {
  grotestal: {
    naam: 'De grote koeienstal',
    tak: 'Melkvee',
    start: 4200,
    wild: 0.1,
    ex: 420,
    dividend: 0.011,
    over: 0.1,
  },
  melkstal: { naam: 'De melkstal', tak: 'Melkvee', start: 3150, wild: 0.12, ex: 480, dividend: 0.01, over: 0.1 },
  schuur: { naam: 'De groene schuur', tak: 'Melkvee', start: 1850, wild: 0.14, ex: 540, dividend: 0.012, over: 0.15 },
  loonwerk: { naam: 'Het loonwerk', tak: 'Landbouw', start: 2700, wild: 0.24, ex: 600, dividend: 0.008, over: 0.25 },
  bakkerij: { naam: 'De bakkerij', tak: 'Eten', start: 1240, wild: 0.18, ex: 660, dividend: 0.009, over: 0.2 },
  slagerij: { naam: '1906', tak: 'Eten', start: 5600, wild: 0.2, ex: 720, dividend: 0.008, over: 0.2 },
  koffie: { naam: 'Het koffiehuisje', tak: 'Eten', start: 890, wild: 0.26, ex: 780, dividend: 0.006, over: 0.3 },
  wagenbouw: { naam: 'De wagenbouw', tak: 'Industrie', start: 7400, wild: 0.42, ex: 840, dividend: 0.007, over: 0.35 },
  taxi: { naam: 'De taxi', tak: 'Vervoer', start: 1600, wild: 0.36, ex: 900, dividend: 0.005, over: 0.4 },
  helikopter: { naam: 'De rondvluchten', tak: 'Vervoer', start: 3900, wild: 0.5, ex: 960, dividend: 0.005, over: 0.45 },
};
const IDS = Object.keys(BEDRIJVEN),
  // golven van weken tot minuten, bij elkaar nooit meer dan 1
  GOLVEN = [
    [20160, 0.4],
    [4320, 0.25],
    [610, 0.17],
    [97, 0.1],
    [13, 0.05],
    [1, 0.03],
  ];

/** altijd hetzelfde getal van -1 tot 1 bij dezelfde drie getallen */
function toeval(a, b, c) {
  let h = Math.imul(a + 11, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b) ^ Math.imul(c | 0, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 2147483647.5 - 1;
}
export const tikNu = (ms = Date.now()) => Math.floor(ms / TIK);

/** het dividend van dag k in centen per aandeel; 0 = deze keer niet */
export function dividend(id, k) {
  const { start, dividend: deel, over } = BEDRIJVEN[id],
    n = IDS.indexOf(id);
  if ((toeval(n, 90, k) + 1) / 2 < over) return 0;
  return Math.max(1, Math.round(start * deel * (1 + 0.4 * toeval(n, 91, k))));
}
/** de laatste dag waarvan het dividend op deze tik al is uitgekeerd */
const exdag = (id, tik) => Math.floor((tik - BEDRIJVEN[id].ex) / DAG);

/** de koers in centen, met werk en schade uit het spel erbij */
export function koers(id, tik) {
  const { werk, schade } = NIEUWS.stand(id, tik);
  return Math.max(1, Math.round(grondkoers(id, tik) * Math.exp(werk - schade)));
}
/** wat je bij kopen betaalt: schade telt dan niet mee, anders loont het om zelf brand te stichten en daarna goedkoop te kopen */
const koopkoers = (id, tik) => Math.round(grondkoers(id, tik) * Math.exp(NIEUWS.stand(id, tik).werk));
/** de koers zonder wat er gebeurt. Na het dividend is een aandeel precies zoveel minder waard, en in een dag trekt dat weer bij */
function grondkoers(id, tik) {
  const { start, wild, ex } = BEDRIJVEN[id],
    n = IDS.indexOf(id),
    k = exdag(id, tik);
  let som = 0;
  GOLVEN.forEach(([lang, hoog], o) => {
    // elk bedrijf zijn eigen ritme, anders buigen ze allemaal tegelijk
    const t = (tik + n * 7919) / lang,
      i = Math.floor(t);
    const a = toeval(n, o, i);
    som += hoog * (a + (toeval(n, o, i + 1) - a) * (t - i));
  });
  return Math.max(1, Math.round(start * Math.exp(wild * som) - dividend(id, k) * (1 - (tik - ex - k * DAG) / DAG)));
}
/** aantal koersen van tik van tot en met tik tot */
export const reeks = (id, van, tot, aantal) =>
  Array.from({ length: aantal }, (_, i) => {
    const tik = Math.round(van + ((tot - van) * i) / (aantal - 1));
    return { tik, cent: koers(id, tik) };
  });
/** de momenten met dividend tussen twee tikken */
export function uitkeringen(id, van, tot) {
  const uit = [];
  for (let k = exdag(id, van) + 1; k <= exdag(id, tot); k++) {
    const cent = dividend(id, k);
    if (cent) uit.push({ tik: k * DAG + BEDRIJVEN[id].ex, cent });
  }
  return uit;
}

const heel = (n, max = Number.MAX_SAFE_INTEGER) => (Number.isSafeInteger(n) && n >= 0 && n <= max ? n : 0);
/** wat er bewaard was, nagekeken. bezit = { id: { n, inleg } }, euro's zijn hele euro's, rest = losse centen dividend */
export function leesBeurs(oud) {
  const bezit = {};
  for (const id of IDS) {
    const b = oud?.bezit?.[id],
      n = heel(b?.n, MEEST);
    if (n) bezit[id] = { n, inleg: heel(b.inleg) };
  }
  return {
    bezit,
    tot: heel(oud?.tot), // tot deze tik is alles verrekend
    piek: heel(oud?.piek), // de verste tik ooit: over tijd die al geweest is, komt er nooit nog eens dividend
    winst: Number.isSafeInteger(oud?.winst) ? oud.winst : 0,
    dividend: heel(oud?.dividend),
    rest: heel(oud?.rest, 99),
    nieuws: leesNieuws(oud?.nieuws),
    log: (Array.isArray(oud?.log) ? oud.log : [])
      .filter(
        (r) =>
          Array.isArray(r) &&
          r.length === 5 &&
          ['koop', 'verkoop', 'dividend'].includes(r[1]) &&
          IDS.includes(r[2]) &&
          [r[0], r[3], r[4]].every((q) => Number.isSafeInteger(q) && q >= 0),
      )
      .slice(-LOG),
  };
}
/** wat kopen kost en verkopen oplevert, in hele euro's en met de kosten erbij: nooit in jouw voordeel afgerond */
export const koopprijs = (id, n, tik) => Math.ceil((koopkoers(id, tik) * n * (1 + KOSTEN)) / 100 - 1e-9);
export const opbrengst = (id, n, tik) => Math.floor((koers(id, tik) * n * (1 - KOSTEN)) / 100 + 1e-9);
/** wat al je aandelen nu opleveren */
export const beurswaarde = (B, tik = tikNu()) =>
  Object.entries(B.bezit).reduce((s, [id, { n }]) => s + opbrengst(id, n, Math.max(tik, B.tot)), 0);

/**
 * Loopt de klok terug, dan staat de beurs stil: anders kun je in het verleden kopen. Een klok die dagen vooruit heeft gestaan, begint
 * na twee dagen gewoon opnieuw. Dividend komt er dan pas weer na de verste dag die hij aanwees.
 */
export function klokgoed(B, tik) {
  if (tik < B.tot - 2 * DAG) B.tot = tik;
  return tik >= B.tot - SPELING;
}
const schrijf = (B, ...r) => {
  B.log.push(r);
  if (B.log.length > LOG) B.log.shift();
};
/** het dividend sinds de vorige keer, over wat je toen al had; geeft hoeveel euro je krijgt */
export function verreken(B, tik) {
  if (!klokgoed(B, tik)) return 0;
  tik = Math.max(tik, B.tot);
  let euro = 0;
  if (B.tot)
    for (const [id, { n }] of Object.entries(B.bezit))
      for (const u of uitkeringen(id, Math.max(B.tot, B.piek, tik - TERUG * DAG), tik)) {
        B.rest += u.cent * n;
        const bij = Math.floor(B.rest / 100);
        B.rest %= 100;
        euro += bij;
        schrijf(B, u.tik, 'dividend', id, n, bij);
      }
  B.tot = tik;
  B.piek = Math.max(B.piek, tik);
  B.dividend += euro;
  return euro;
}
/** koopt n aandelen (of verkoopt ze, met n onder nul) met dit geld; geeft wat er met je geld gebeurt, of niets als het niet kan */
export function handel(B, id, n, geld, tik) {
  if (!Object.hasOwn(BEDRIJVEN, id) || !Number.isSafeInteger(n) || !n || !klokgoed(B, tik)) return null;
  tik = Math.max(tik, B.tot);
  const b = B.bezit[id] || { n: 0, inleg: 0 };
  if (n > 0) {
    const kost = koopprijs(id, n, tik);
    if (b.n + n > MEEST || kost > geld) return null;
    B.bezit[id] = { n: b.n + n, inleg: b.inleg + kost };
    schrijf(B, tik, 'koop', id, n, kost);
    return -kost;
  }
  if (-n > b.n) return null;
  const krijg = opbrengst(id, -n, tik),
    deel = -n === b.n ? b.inleg : Math.round((b.inleg * -n) / b.n);
  B.winst += krijg - deel;
  if (-n === b.n) delete B.bezit[id];
  else B.bezit[id] = { n: b.n + n, inleg: b.inleg - deel };
  schrijf(B, tik, 'verkoop', id, -n, krijg);
  return krijg;
}
