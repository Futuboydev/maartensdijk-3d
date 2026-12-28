// Afzonderlijke standen voor de demonstratie. De missies en het land worden niet aangestuurd.
const standen = {
  hakselaar: [
    ['pijp', 'Uitwerppijp', -110, 110, 0, '°'],
    ['klep', 'Uitwerpklep', 0, 100, 30, '%'],
    ['laag', 'Maïsbek omlaag', 0, 100, 0, '%'],
    ['toeren', 'Trommels', 0, 100, 0, '%'],
  ],
  gelekipper: [
    ['kiep', 'Bak omhoog', 0, 100, 0, '%'],
    ['vol', 'Vulling tonen', 0, 100, 0, '%'],
  ],
};
export function proefstanden(model) {
  return Object.hasOwn(standen, model) ? standen[model] : [];
}
export function proefwaarden(model, waarden = {}) {
  const uit = {};
  for (const [sleutel, , min, max, begin] of proefstanden(model)) {
    const v = waarden[sleutel];
    uit[sleutel] = Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : begin;
  }
  return uit;
}
export function handstand(w, model, v, dt) {
  if (model === 'hakselaar') {
    Object.assign(w.wil, {
      pijp: (v.pijp * Math.PI) / 180,
      klep: v.klep / 100,
      laag: v.laag / 100,
      toeren: v.toeren / 100,
    });
    w.tik(dt);
  } else if (model === 'gelekipper') {
    // De bak en de lading tonen, maar de kipklus niet starten.
    w.kiep = (0.84 * v.kiep) / 100;
    w.vol = v.vol / 100;
    w.plaats();
  }
}
