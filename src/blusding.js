// De dingen die in brand staan: een container, een stapel stro, een houtstapel, een oude auto en een schuurtje. Gemaakt van losse
// blokken met de stoffen van voertuig.js; hoe zwarter ze worden regelt blusbeeld.js. Lokaal is -z vooruit, naar de weg.
import { net } from './wegmodellen.js';

/** vast rijtje willekeurige getallen */
const rij = (zaad) => () => (zaad = (zaad * 16807) % 2147483647) / 2147483647;

const MAAK = {
  container(n) {
    n.doos('lak2', 0, 0.62, 0, 1.96, 0.92, 1.3);
    n.doos('lak2', 0, 1.1, -0.68, 2.08, 0.07, 0.07);
    n.doos('lak2', 0, 1.1, 0.68, 2.08, 0.07, 0.07);
    for (const s of [-1, 1]) {
      n.doos('lak2', s * 1.01, 1.1, 0, 0.07, 0.07, 1.4);
      n.doos('kunststof', s * 1.04, 0.85, 0, 0.06, 0.1, 0.5);
      for (const z of [-0.5, 0.5]) n.as('rubber', s * 0.75, 0.09, z, 0.09, 0.06);
      // het deksel hangt open naar achteren
      n.doos('kunststof', s * 0.5, 1.42, 0.86, 0.96, 0.66, 0.05, 0.35);
    }
    for (let i = 0; i < 6; i++) n.doos('lak2', -0.8 + i * 0.32, 0.62, -0.67, 0.05, 0.84, 0.05);
    const k = rij(5);
    for (let i = 0; i < 9; i++)
      n.doos(
        i % 3 ? 'stof' : 'hout',
        -0.75 + k() * 1.5,
        1.08 + k() * 0.12,
        -0.4 + k() * 0.8,
        0.35,
        0.22,
        0.3,
        k() * 1.4,
      );
  },
  stro(n) {
    const k = rij(11);
    // liggende ronde balen: drie onder, twee erop en een bovenop
    const baal = (x, y, z) => {
      n.as('dons', x, y, z, 0.64, 1.24);
      n.as('bruin', x, y, z, 0.655, 0.05);
      n.as('bruin', x + 0.4, y, z, 0.652, 0.04);
      n.as('bruin', x - 0.4, y, z, 0.652, 0.04);
    };
    for (const x of [-1.32, 0, 1.32]) for (const z of [-0.66, 0.66]) baal(x + k() * 0.05, 0.63, z);
    for (const x of [-0.72, 0.68]) baal(x, 1.72, k() * 0.1);
    for (let i = 0; i < 14; i++)
      n.doos('dons', (k() - 0.5) * 4.4, 0.03, (k() - 0.5) * 3.2, 0.5 + k() * 0.5, 0.07, 0.3 + k() * 0.4, k() * 0.2);
  },
  hout(n) {
    const k = rij(23);
    for (const [x, z, hoog] of [
      [-0.68, 0, 8],
      [0.72, 0.05, 6],
    ])
      for (let i = 0; i < hoog; i++) {
        const y = 0.02 + i * 0.145,
          dx = (k() - 0.5) * 0.1;
        for (const q of [-0.5, 0, 0.5]) n.doos('hout', x + dx + q * 1.02, y + 0.045, z, 0.1, 0.09, 1.1);
        for (let j = 0; j < 6; j++) n.doos('hout', x + dx, y + 0.1, z - 0.5 + j * 0.2, 1.18, 0.022, 0.1);
      }
    // losse planken ertegenaan
    for (let i = 0; i < 7; i++)
      n.stang(
        'hout',
        [-1.3 + i * 0.4 + k() * 0.2, 0.04, -1.1],
        [-1.1 + i * 0.36 + k() * 0.3, 1.0 + k() * 0.4, -0.45 + k() * 0.1],
        0.035 + k() * 0.02,
      );
  },
  auto(n) {
    // een uitgebrand wrak zonder merk, ruiten en nummerbord
    n.doos('lak', 0, 0.56, 0, 1.68, 0.46, 4.02);
    n.doos('lak', 0, 0.84, -1.38, 1.6, 0.12, 1.2, 0.07);
    n.doos('lak', 0, 0.86, 1.62, 1.6, 0.14, 0.76, -0.05);
    n.doos('kunststof', 0, 0.82, 0.2, 1.46, 0.08, 2.0);
    n.doos('lak', 0, 1.42, 0.22, 1.36, 0.06, 1.5);
    for (const s of [-1, 1]) {
      n.stang('lak', [s * 0.76, 0.82, -0.86], [s * 0.66, 1.42, -0.45], 0.04);
      n.stang('lak', [s * 0.78, 0.82, 0.22], [s * 0.68, 1.42, 0.22], 0.045);
      n.stang('lak', [s * 0.76, 0.86, 1.4], [s * 0.66, 1.42, 0.92], 0.05);
      for (const z of [-1.28, 1.3]) {
        n.as('rubber', s * 0.76, 0.31, z, 0.31, 0.2);
        n.as('metaal', s * 0.8, 0.31, z, 0.19, 0.2);
      }
      n.doos('koplamp', s * 0.6, 0.66, -2.02, 0.34, 0.13, 0.03);
      n.doos('achterlicht', s * 0.64, 0.7, 2.02, 0.26, 0.13, 0.03);
      n.doos('stof', s * 0.38, 0.98, -0.02, 0.48, 0.14, 0.5);
      n.doos('stof', s * 0.38, 1.2, 0.26, 0.46, 0.5, 0.12, 0.2);
    }
    n.doos('stof', 0, 1.0, 0.95, 1.3, 0.3, 0.5);
    n.doos('kunststof', 0, 0.42, -2.04, 1.66, 0.22, 0.12);
    n.doos('kunststof', 0, 0.42, 2.04, 1.66, 0.22, 0.12);
  },
  schuur(n) {
    const [b, d, h] = [1.6, 1.2, 1.95];
    // planken wanden, met een open deur aan de kant van de weg
    for (let i = 0; i < 13; i++) {
      const y = 0.08 + i * 0.15;
      n.doos('hout', 0, y, d, 2 * b, 0.138, 0.03);
      for (const s of [-1, 1]) {
        n.doos('hout', s * b, y, 0, 0.03, 0.138, 2 * d);
        n.doos('hout', s * 1.05, y, -d, 1.1, 0.138, 0.03);
      }
    }
    for (const s of [-1, 1]) for (const z of [-d, d]) n.doos('hout', s * b, h / 2, z, 0.1, h, 0.1);
    // de topgevels en het dak met een overstek
    for (const z of [-d, d])
      for (let i = 0; i < 5; i++) n.doos('hout', 0, h + 0.07 + i * 0.13, z, 2 * b * (1 - (i + 0.5) / 5.4), 0.13, 0.03);
    for (const s of [-1, 1]) n.vlak('kunststof', s, b + 0.18, h - 0.06, 0.78, d + 0.2);
    n.doos('hout', 0.62, 0.95, -d - 0.42, 0.04, 1.8, 0.82);
    // rommel binnen
    n.doos('metaal', -0.8, 0.5, 0.4, 0.9, 0.08, 0.6);
    n.as('rubber', 0.7, 0.25, 0.5, 0.25, 0.12);
    n.doos('hout', 0.9, 0.35, 0.7, 0.6, 0.7, 0.5);
  },
};

/** eigen kleuren voor deze dingen, in plaats van die uit STOF in voertuig.js */
export const KLEUR = {
  hout: [0.36, 0.23, 0.125],
  dons: [0.5, 0.36, 0.13],
  bruin: [0.3, 0.21, 0.08],
  lak: [0.05, 0.16, 0.26],
  lak2: [0.03, 0.17, 0.075],
};

const klaar = new Map();
export function blusding(soort) {
  if (!klaar.has(soort)) {
    const n = net();
    MAAK[soort](n);
    klaar.set(soort, { delen: { romp: n.klaar() } });
  }
  return klaar.get(soort);
}

/** de straalpijp in je hand; de punt wijst naar -z */
export function straalpijp() {
  const n = net();
  n.stang('kunststof', [0, 0, 0.12], [0, 0, -0.18], 0.034);
  n.stang('metaal', [0, 0, -0.18], [0, 0, -0.33], 0.026);
  n.stang('remklauw', [0, 0, -0.29], [0, 0, -0.34], 0.034);
  n.stang('metaal', [0, 0, 0.2], [0, 0, 0.11], 0.042);
  n.stang('kunststof', [0, -0.02, -0.02], [0, -0.16, 0.03], 0.019);
  return n.klaar();
}
