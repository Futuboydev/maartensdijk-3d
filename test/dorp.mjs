// Het dorp zonder beeld: genoeg om in Node te rijden, te botsen en te laden. Veel sneller dan een browser.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import * as T from 'three';
import { LAND, NOORD, Vlakte, WEST } from '../src/buiten.js';
import { Motor } from '../src/motor.js';
import { Grotestal } from '../src/grotestal.js';
import { Lijn } from '../src/weg.js';
import { Wegennet } from '../src/wegennet.js';

// het scherm in een cabine is een doek; hier tekent niemand erop
globalThis.document ??= { createElement: () => ({ getContext: () => null }) };

const DATA = path.resolve(import.meta.dirname, '../public/data'),
  bin = (n) => {
    const b = fs.readFileSync(path.join(DATA, n));
    return b[0] === 31 && b[1] === 139 ? zlib.gunzipSync(b) : b;
  };
export const json = (n) => JSON.parse(bin(n));

/** een motor die niets tekent, met de echte botsingskaart, grondsoorten en wegen */
export function dorp() {
  const M = Object.create(Motor.prototype),
    I = json('dorp.json'),
    terrein = M.maakTerrein(I);
  Object.assign(terrein, {
    bots: new Uint8Array(bin('bots.bin')),
    grond: new Uint8Array(bin('grond.bin')),
    straat: new Uint8Array(bin('straat.bin')),
  });
  return Object.assign(M, {
    I,
    terrein,
    leven: [],
    vloot: [],
    voertuigen: new T.Group(),
    sch: new T.Scene(),
    U: {},
    kijk: 0,
    cam: { aspect: 1.8 },
    L: {
      json: async (n) => json(n),
      bin: async (n) => {
        const b = bin(n);
        return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
      },
    },
    laadDak: async () => {},
  });
}

/** de grote stal erbij waar je doorheen rijdt, zoals grotestalbeeld.js dat doet */
export function metStal(M) {
  const S = new Grotestal(json('grotestal.json')),
    d = bin('ding.bin'),
    [van, aantal] = M.I.dingen.boom;
  S.maakOpen(M.terrein);
  for (let i = 0; i < aantal; i++) {
    const x = d.readInt16LE(van + i * 8) * 0.05,
      z = -d.readInt16LE(van + i * 8 + 2) * 0.05;
    if (S.kaal(x, z)) S.stamWeg(x, z, M.terrein);
  }
  M.leven.push(S);
  return (M.terrein.hal = S);
}

const DT = 1 / 60,
  klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  hoekje = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/**
 * Een knecht die trekker t langs punten [x, noord] rijdt. stap(dt) zet het hele spel een stap verder, onderweg() mag laten
 * stoppen. Geeft hoe vaak hij iets raakte, of niets als hij vastzit.
 */
export function langs(t, stap, P, snelheid, onderweg = () => {}) {
  const L = new Lijn(
      P.map(([x, y]) => [x, -y]),
      0.5,
      30,
    ),
    { basis, uitslag } = t.wat;
  let s = 0,
    stil = 0,
    geraakt = 0,
    was = false;
  for (let n = 0; n < 400 / DT; n++) {
    let beste = [1e9, s];
    for (let q = s; q < Math.min(L.lang, s + 4); q += 0.25) {
      const p = L.op(q),
        d = Math.hypot(p.x - t.x, p.z - t.z);
      if (d < beste[0]) beste = [d, q];
    }
    s = beste[1];
    if (s > L.lang - 1.2) return geraakt;
    // naar een punt een stukje verderop sturen
    const p = L.op(Math.min(L.lang, s + 3.6)),
      dx = p.x - t.x,
      dz = p.z - t.z,
      naast = hoekje(Math.atan2(-dx, -dz) - t.kijk),
      hoek = Math.atan((2 * basis * Math.sin(naast)) / Math.max(Math.hypot(dx, dz), 2)),
      vol = uitslag / (1 + (Math.abs(t.v) / 11) ** 1.35),
      wil = onderweg() ? 0 : snelheid;
    t.in.stuur += klem(klem(-hoek / vol, -1, 1) - t.in.stuur, -5 * DT, 5 * DT);
    t.in.gas = t.v < wil ? 0.7 : 0;
    t.in.rem = t.v > wil + 0.4 ? 0.5 : 0;
    const { x, z } = t;
    stap(DT);
    stil = wil && Math.hypot(t.x - x, t.z - z) < 0.002 ? stil + DT : 0;
    if (stil > 3) return null;
    if (t.schok > 0.02 && !was) geraakt++;
    was = t.schok > 0.02;
  }
  return null;
}

/** ook het land buiten het dorp: 1906 staat aan de Industrieweg */
export async function buitenom(M) {
  M.buiten = new Vlakte(
    WEST,
    NOORD,
    LAND,
    await M.L.bin('buiten_grond.bin'),
    new Uint8Array(1024 * 1024),
    new Uint8Array(await M.L.bin('buiten_soort.bin')),
  );
  M.wegennet = new Wegennet(json('buiten_wegen.json'), M.I.rand);
  return M;
}
