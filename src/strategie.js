// Dorpsraad. De kamermaker rekent de zetten door. Een partij heeft een eigen kas,
// zodat ook een nieuwe speler dezelfde kans krijgt als een rijke dorpsbewoner.
import { PLEK } from './samen.js';

export const RONDEN = 14,
  DOEL = 4200;
export const WIJKEN = [
  'Achterwetering',
  'Tolakkerweg',
  'Dorpsweg',
  'Hollandsche Rading',
  'Westbroek',
  'Maertensplein',
  'Bisschoplaan',
  'Eyckenstein',
  'Groenekan',
  'Industrieweg',
  'Kon. Julianalaan',
  'Bilthoven',
];
export const GEBOUW = ['Woningen', 'Boerderij', 'Fabriek', 'Park'];
export const BOUW = ['woon', 'akker', 'bouw', 'park'];
export const PRIJS = [180, 140, 200, 100],
  VRAAG = [105, 135, 90, 160, 120];
const aantal = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
export const buren = (i, j) => Math.abs((i % 4) - (j % 4)) + Math.abs(Math.floor(i / 4) - Math.floor(j / 4)) === 1;
export const ronde = (g) => Math.floor(g.zetten.length / g.mensen.length) + 1;
export const beurt = (g) => (ronde(g) > RONDEN ? null : g.mensen[g.zetten.length % g.mensen.length]);
export const prijs = (g) => VRAAG[(ronde(g) - 1) % VRAAG.length];
export function levering(g, p, q) {
  const aantal = Math.min(3, p.krat, q.krat);
  return { aantal, opbrengst: aantal * (prijs(g) + 25) };
}
const bezit = (g, p) => g.kaart.filter((w) => w.eigenaar === p.id);
function steun(g, id, i) {
  return g.kaart.reduce((n, w, j) => n + Number(w.eigenaar === id && buren(i, j)), 0);
}
export const waarde = (w) => PRIJS[w.type] + (w.laag - 1) * 120;
export const vermogen = (g, p) => bezit(g, p).reduce((som, w) => som + waarde(w), p.geld + 25 * p.oogst + 70 * p.krat);
export const totaal = (g) => g.mensen.reduce((som, p) => som + vermogen(g, p), 0);
// Groen en hinder werken door over de grenzen van het bezit heen.
export function woonhuur(g, i, id) {
  const omgeving = g.kaart.reduce(
    (som, w, j) => som + (buren(i, j) ? (w.type === 3 ? 14 * w.laag : w.type === 2 ? -8 * w.laag : 0) : 0),
    0,
  );
  return Math.max(5, 23 + 6 * steun(g, id, i) + omgeving);
}
export const huur = (g, w) => (w.type === 0 ? w.laag * woonhuur(g, g.kaart.indexOf(w), w.eigenaar) : 0);
export const overname = (g, i) => waarde(g.kaart[i]) + 80 + 40 * steun(g, g.kaart[i].eigenaar, i);
export function partij(nummer, ids, robots, samen) {
  if (
    !aantal(nummer, Number.MAX_SAFE_INTEGER) ||
    typeof samen !== 'boolean' ||
    !Array.isArray(ids) ||
    ids[0] !== 0 ||
    ids.length > PLEK ||
    !ids.every((id, i) => aantal(id, PLEK - 1) && ids.indexOf(id) === i) ||
    !aantal(robots, PLEK - ids.length) ||
    ids.length + robots < 2
  )
    return null;
  const mensen = ids.map((id) => ({ id, robot: false }));
  for (let id = 0; mensen.length < ids.length + robots; id++) if (!ids.includes(id)) mensen.push({ id, robot: true });
  for (const p of mensen) Object.assign(p, { geld: 500, oogst: 1, krat: 0, dicht: false });
  return {
    nummer,
    ids,
    robots,
    samen,
    mensen,
    kaart: WIJKEN.map(() => ({ eigenaar: -1, type: -1, laag: 0 })),
    zetten: [],
  };
}
// Eén actie per speler per ronde. Eerst vrije vestiging, daarna uitbreiden vanuit een eigen wijk.
export function opties(g) {
  const p = beurt(g);
  if (!p) return [];
  const eigen = bezit(g, p),
    lijst = [
      ['werk', 0],
      ['oogst', 0],
    ];
  if (p.oogst) lijst.push(['maak', 0]);
  if (p.krat && !p.dicht) lijst.push(['lever', 0]);
  g.kaart.forEach((w, i) => {
    const naast = steun(g, p.id, i);
    if (w.eigenaar === -1) {
      if (!eigen.length || naast)
        PRIJS.forEach((kosten, type) => {
          if (p.geld >= kosten) lijst.push([BOUW[type], i]);
        });
    } else if (w.eigenaar === p.id) {
      if (w.laag < 3 && p.geld >= 120) lijst.push(['groei', i]);
    } else if (
      !g.samen &&
      naast &&
      p.geld >= overname(g, i) &&
      g.kaart.filter((q) => q.eigenaar === w.eigenaar).length > 1
    )
      lijst.push(['koop', i]);
  });
  for (const q of g.mensen)
    if (q !== p) {
      if (p.geld >= 100) lijst.push(['help', q.id]);
      if (p.krat >= 1) lijst.push(['deel', q.id]);
      if (g.samen && p.krat && q.krat) lijst.push(['samen', q.id]);
      if (!g.samen && q.krat && !q.dicht && p.geld >= 35) lijst.push(['sper', q.id]);
    }
  return lijst;
}
export function zet(g, id, actie, i) {
  const p = beurt(g);
  if (!p || p.id !== id || !opties(g).some(([a, n]) => actie === a && i === n)) return false;
  const w = g.kaart[i],
    q = g.mensen.find((m) => m.id === i);
  switch (actie) {
    case 'werk':
      p.geld += 110;
      break;
    case 'oogst':
      p.oogst += 3;
      break;
    case 'maak': {
      const n = Math.min(p.oogst, 4);
      p.oogst -= n;
      p.krat += n;
      break;
    }
    case 'lever': {
      const n = Math.min(p.krat, 6);
      p.krat -= n;
      p.geld += prijs(g) * n;
      break;
    }
    case 'samen': {
      const { aantal, opbrengst } = levering(g, p, q);
      for (const lid of [p, q]) {
        lid.krat -= aantal;
        lid.geld += opbrengst;
      }
      break;
    }
    case 'help':
      p.geld -= 100;
      q.geld += 100;
      break;
    case 'deel':
      p.krat--;
      q.krat++;
      break;
    case 'sper':
      p.geld -= 35;
      q.dicht = true;
      break;
    case 'koop': {
      const kosten = overname(g, i);
      p.geld -= kosten;
      g.mensen.find((m) => m.id === w.eigenaar).geld += waarde(w);
      w.eigenaar = p.id;
      break;
    }
    case 'groei':
      p.geld -= 120;
      w.laag++;
      break;
    default:
      w.type = BOUW.indexOf(actie);
      w.eigenaar = id;
      w.laag = 1;
      p.geld -= PRIJS[w.type];
  }
  p.dicht = false;
  g.zetten.push([actie, i]);
  if (g.zetten.length % g.mensen.length === 0) {
    // Eerst van het land halen, dan verwerken. Per verdieping één eenheid.
    for (const m of g.mensen) {
      const eigen = bezit(g, m);
      for (const k of eigen) {
        if (k.type === 0) m.geld += huur(g, k);
        if (k.type === 1) m.oogst += k.laag;
      }
      for (const k of eigen)
        if (k.type === 2) {
          const n = Math.min(k.laag, m.oogst);
          m.oogst -= n;
          m.krat += n;
        }
    }
  }
  return true;
}
// Drie voorkeuren. Een robot vergelijkt ook de actuele afzet, zijn buren en de tijd die nog over is.
export function denk(g) {
  const p = beurt(g),
    eigen = bezit(g, p),
    stijl = (p.id + 2) % 3,
    capaciteit = (type) => eigen.reduce((n, k) => n + (k.type === type ? k.laag : 0), 0),
    land = capaciteit(1),
    fabriek = capaciteit(2),
    over = RONDEN - ronde(g);
  function groen(i) {
    return g.kaart.reduce(
      (som, k, j) => som + (k.type === 0 && buren(i, j) ? (g.samen || k.eigenaar === p.id ? 1 : -1) * k.laag : 0),
      0,
    );
  }
  function nut([actie, i]) {
    const w = g.kaart[i],
      q = g.mensen.find((m) => m.id === i),
      naast = steun(g, p.id, i);
    switch (actie) {
      case 'werk':
        return 110;
      case 'lever':
        return Math.min(p.krat, 6) * (prijs(g) - 70) + (p.krat >= 5 ? 155 : 0);
      case 'oogst':
        return !land && !p.oogst && over > 1 && stijl === 2 ? 180 : 75;
      case 'maak':
        return 45 * Math.min(p.oogst, 4);
      case 'samen': {
        const { aantal, opbrengst } = levering(g, p, q);
        return (opbrengst - 70 * aantal) * 2;
      }
      case 'deel':
        return g.samen && p.krat === 1 && q.krat >= 3 && q.krat < 6 && prijs(g) >= 135 ? 135 : 0;
      case 'help':
        return g.samen && q.geld < 80 && p.geld > 350 && over > 7 ? 125 : 0;
      case 'sper':
        return q.krat >= 4 && prijs(g) >= 135 && vermogen(g, q) > vermogen(g, p) && !over ? 175 : 0;
      case 'koop':
        return over > 4 && naast >= 2 && w.laag >= 2 ? 310 : 0;
      case 'park':
        return groen(i) * (over + 1) * 16;
      case 'groei':
        return w.type === 3
          ? groen(i) * (over + 1) * 14
          : w.type === 0
            ? (over + 1) * woonhuur(g, i, p.id) * 0.8
            : (w.type === 1 ? land <= fabriek : fabriek < land)
              ? over * 38
              : 0;
      case 'woon':
        return (
          (woonhuur(g, i, p.id) + naast * 6) * (over + 1) * (stijl === 0 ? 1 : 0.45) + ([5, 6].includes(i) ? 4 : 0)
        );
      case 'akker':
        return land <= fabriek && stijl === 1 ? over * 48 + naast : 0;
      case 'bouw':
        return land > fabriek ? over * 60 + naast - 8 * groen(i) : 0;
    }
  }
  return opties(g).sort((a, b) => nut(b) - nut(a))[0];
}
// De lijn stuurt alleen de beginopstelling en de zetten. Zo komen er nooit
// willekeurige saldi, namen, wijkcodes of HTML van een ander op het bord.
export const stand = (g) => [g.nummer, g.ids, g.robots, g.samen, g.zetten];
export function leesPartij(b) {
  if (!Array.isArray(b) || b.length !== 5 || !Array.isArray(b[4]) || b[4].length > RONDEN * PLEK) return null;
  const g = partij(b[0], b[1], b[2], b[3]);
  if (!g) return null;
  for (const z of b[4]) if (!Array.isArray(z) || z.length !== 2 || !zet(g, beurt(g)?.id, z[0], z[1])) return null;
  return g;
}
export function keurZet(w) {
  if (!Array.isArray(w)) return null;
  if (
    w.length === 5 &&
    Array.isArray(w[1]) &&
    w[1].length <= PLEK &&
    Array.isArray(w[4]) &&
    w[4].length <= RONDEN * PLEK
  )
    return w;
  return w.length === 4 &&
    aantal(w[0], Number.MAX_SAFE_INTEGER) &&
    aantal(w[1], RONDEN * PLEK) &&
    typeof w[2] === 'string' &&
    w[2].length <= 6 &&
    aantal(w[3], WIJKEN.length - 1)
    ? w
    : null;
}
