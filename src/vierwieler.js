// De zware trekker met vier even grote wielen. Langzaam sturen de achterwielen tegen de voorwielen in, dan draait hij kort; hoe
// harder je rijdt, hoe rechter ze staan, anders wordt hij onrustig. Het model komt uit bouw/vierwieler.py.
const klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  KORT = 4, // m/s; tot hier sturen de achterwielen helemaal mee
  RECHT = 9; // en vanaf hier niet meer

/** hoeveel de achterwielen meesturen bij deze vaart, 0 tot 1 */
export const meesturen = (v) => klem((RECHT - Math.abs(v)) / (RECHT - KORT), 0, 1);

/** wat = de grote trekker uit boer.js, waar dit van afwijkt */
export const vierwieler = (wat) => ({
  model: 'vierwieler',
  maten: [7.5, 3, 3.8],
  wat: {
    ...wat,
    basis: 3.6,
    achterStuurt: true,
    top: 13.9, // 50 km/u
    achteruit: 6,
    versn: [3.5, 7, 10.5, 14],
    trek: [5, 4.6, 3.6, 2.6],
    uitslag: 0.36,
    greep: { weg: 9, los: 9, gras: 9.5 },
    breedte: 5,
    hoog: 1.9,
    voet: [1.5, 4.05],
    hoeken: [
      [-0.7, -4],
      [0.7, -4],
      [0.8, -2.9],
      [1.49, -2.8],
      [1.49, 2.83],
      [0.6, 3.05],
      [-0.6, 3.05],
      [-1.49, 2.83],
      [-1.49, -2.8],
      [-0.8, -2.9],
    ],
  },
  lak: [0.46, 0.46, 0.42],
  velg: [0.3, 0.05, 0.01],
  oog: [1.38, 0, 2.86],
  beeld: { kap: [0.2, 3.0, 0], wiel: [-2.4, 1.5, 1.1], ver: 12, op: 1.5, kijk: 0.5, buig: -0.18 },
});
