// De panden die je op Munda kunt kopen: waar ze staan en wat je eraan kunt verbouwen. Alleen gegevens en rekenen; het beeld staat
// in pandbeeld.js en het geld in progressie.js. Het zijn huizen uit het dorp, zonder huisnummer; dat je ze kunt kopen is een spel.

/**
 * a = de linkerhoek van de voorgevel en b = de rechterhoek, gezien vanaf de straat (x en z van three.js). diep = meters tot de
 * achtergevel, marge = zoveel steken dakrand en luifel uit: links, rechts, voor en achter. Alle andere plekken zijn [meters langs de
 * gevel, meters naar achteren]; min is dus voor het huis. zon = [midden langs, naar achteren, panelen naast elkaar, rijen]. Het
 * hoekhuis heeft al panelen.
 */
export const PANDEN = {
  studio: {
    a: [-396.12, -8.32],
    b: [-403.47, -10.36],
    diep: 13.5,
    marge: [0.5, 0.5, 0.4, 0.3],
    dak: 'pannen',
    bord: [-1.6, -4.6],
    staan: [5.4, -8.6],
    tuin: [
      [0.6, -0.55],
      [6.9, -0.55],
    ],
    zon: [[1.2, 6, 6, 1]],
    kijk: [[4.4, 2.3, -9.4], [3.6, 2.9, 0], 58],
  },
  loods: {
    a: [-1192.7, -125.14],
    b: [-1213.34, -133.22],
    diep: 25.6,
    marge: [0.3, 0.3, 0.3, 0.3],
    dak: 'plat',
    bord: [18.6, -1.6],
    staan: [11, -10],
    tuin: [
      [2.2, -0.7],
      [19.6, -0.7],
    ],
    zon: [[7.2, 6, 6, 2]],
    kijk: [[4, 5.5, -19], [11, 3.6, 0], 62],
  },
  winkel: {
    a: [-412.03, -11.52],
    b: [-430.37, -13.98],
    diep: 10.6,
    marge: [0.6, 0.6, 1.8, 0.2],
    dak: 'pannen',
    bord: [-1.2, -3.4],
    staan: [9, -8],
    tuin: [
      [0.4, -2.1],
      [17.9, -2.1],
    ],
    zon: [[4.4, 5, 7, 2]],
    kijk: [[8.4, 3, -11.5], [9.2, 3.3, 0], 72],
  },
  dorpswoning: {
    a: [-453.98, -13.47],
    b: [-467.04, -14.91],
    diep: 10,
    marge: [0.5, 0.5, 0.5, 0.5],
    dak: 'pannen',
    bord: [8.6, -4.4],
    staan: [9.4, -7],
    tuin: [
      [8.3, -0.55],
      [12.3, -0.55],
    ],
    zon: [[11.7, 1.6, 2, 2]],
    kijk: [[6.2, 2.7, -11.5], [7, 3.6, 0], 60],
  },
  rijtjeshuis: {
    a: [-222.4, 67.87],
    b: [-216.76, 70],
    diep: 7.7,
    marge: [0, 0.4, 0.8, 0.8],
    dak: 'pannen',
    bord: [2.4, -4.7],
    staan: [3, -8],
    tuin: [
      [0.6, -0.9],
      [5.3, -0.9],
    ],
    zon: [],
    kijk: [[4.4, 3.4, -8], [2.6, 3, 0], 68],
  },
  vrijstaand: {
    a: [-229.5, 13.65],
    b: [-241.95, 8.98],
    diep: 8.6,
    marge: [0.6, 0.6, 0.6, 0.6],
    dak: 'pannen',
    luik: 6,
    bord: [0.6, -6.4],
    staan: [1, -9],
    tuin: [
      [4.6, -0.6],
      [8.4, -0.6],
    ],
    zon: [[6.4, 1.8, 6, 1]],
    kijk: [[2.6, 4.6, -9.5], [6.4, 3.6, 0], 66],
  },
  landhuis: {
    a: [-201.26, -26.4],
    b: [-188.08, -22.07],
    diep: 26,
    marge: [0.8, 0.8, 0.8, 0.8],
    dak: 'riet',
    luik: 7,
    bord: [15.6, -3.6],
    staan: [14, -6],
    tuin: [
      [1.2, -0.7],
      [12.6, -0.7],
    ],
    zon: [],
    kijk: [[17.5, 2.6, -7.5], [7.4, 3, 1.5], 60],
  },
};

/** wat je kunt verbouwen: deel van de koopprijs, deel van de huur dat erbij komt, en de kleuren waaruit je kiest */
export const VERBOUW = {
  gevel: { prijs: 0.1, huur: 0.1, keus: ['wit', 'zand', 'salie', 'blauw'] },
  kozijn: { prijs: 0.05, huur: 0.05, keus: ['zwart', 'groen', 'blauw', 'wit'] },
  dak: { prijs: 0.15, huur: 0.15, keus: ['antraciet', 'oranje', 'bruin'] },
  zon: { prijs: 0.12, huur: 0.2 },
  tuin: { prijs: 0.05, huur: 0.05 },
};
/** wat er bij dit pand kan: op riet komt geen pan, en een plat dak kan alleen groen worden */
export function keuzes(id) {
  const { dak, zon } = PANDEN[id],
    uit = {};
  for (const [wat, { keus }] of Object.entries(VERBOUW)) {
    if (wat === 'zon' && !zon.length) continue;
    if (wat === 'dak' && dak === 'riet') continue;
    uit[wat] = wat === 'dak' && dak === 'plat' ? ['sedum'] : keus || ['ja'];
  }
  return uit;
}
/** geef alleen terug wat echt kan, ook als er in de opslag iets anders staat */
export function geldig(id, wat) {
  const kan = keuzes(id);
  return Object.fromEntries(Object.entries(wat || {}).filter(([k, v]) => Object.hasOwn(kan, k) && kan[k].includes(v)));
}

/** wat een ander aan zijn panden verbouwde, nagekeken; bezit = de panden die hij heeft. Niets als er niets bijzonders is */
export function keurVerbouwd(w, bezit) {
  if (!w || typeof w !== 'object') return null;
  const uit = {};
  for (const id of bezit) {
    if (!Object.hasOwn(PANDEN, id) || !Object.hasOwn(w, id) || typeof w[id] !== 'object') continue;
    const wat = geldig(id, w[id]);
    if (Object.keys(wat).length) uit[id] = wat;
  }
  return Object.keys(uit).length ? uit : null;
}

const as = ({ a, b }) => {
  const breed = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { u: [(b[0] - a[0]) / breed, (b[1] - a[1]) / breed], breed };
};
/** van langs de gevel en naar achteren naar het dorp */
export function uitPand(id, [l, d]) {
  const { a } = PANDEN[id],
    { u } = as(PANDEN[id]);
  return [a[0] + l * u[0] + d * u[1], a[1] + l * u[1] - d * u[0]];
}
/** en terug */
export function inPand(id, x, z) {
  const { a } = PANDEN[id],
    { u } = as(PANDEN[id]),
    dx = x - a[0],
    dz = z - a[1];
  return [dx * u[0] + dz * u[1], dx * u[1] - dz * u[0]];
}
export const breedte = (id) => as(PANDEN[id]).breed;
/** kijkrichting van wie op straat naar het huis kijkt */
export function naarHuis(id) {
  const { u } = as(PANDEN[id]);
  return Math.atan2(-u[1], u[0]);
}
export function bij(id, x, z) {
  const { diep, marge: m } = PANDEN[id],
    [l, d] = inPand(id, x, z);
  return l > -m[0] && l < breedte(id) + m[1] && d > -m[2] && d < diep + m[3];
}
/** ligt er een pand in het blok van 80 meter met dit midden? */
export const inPanden = ({ x, z }) =>
  Object.keys(PANDEN).some((id) => {
    const [px, pz] = uitPand(id, [breedte(id) / 2, PANDEN[id].diep / 2]);
    return Math.abs(px - x) < 62 && Math.abs(pz - z) < 62;
  });
/** waar je staat als je je heen laat brengen; y is naar het noorden en k in graden, zoals in plekken.json */
export function plekBij(id) {
  const [x, z] = uitPand(id, PANDEN[id].staan);
  return { x, y: -z, k: (-naarHuis(id) * 180) / Math.PI };
}
