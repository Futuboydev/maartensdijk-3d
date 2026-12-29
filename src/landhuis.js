// De landhuizen Eyckenstein en Rustenhoven, met het koetshuis en wat er in de tuin staat. Gemaakt in bouw/landhuis.py en getekend met
// het materiaal van het dorp. Ze horen bij het land buiten het dorp en worden daarmee geladen.

/** hoe hoog je staat op het bordes, de stoepen en de veranda: vlakken uit landhuis.json, vlak of oplopend. Weet niets van beeld */
export class Treden {
  constructor(vlakken = []) {
    this.vlakken = vlakken;
  }
  /** x = oost, y = noord, in meters; 0 waar geen trede is */
  hoogte(x, y) {
    let uit = 0;
    for (const [px, py, rx, ry, breed, lang, van, tot] of this.vlakken) {
      const dx = x - px,
        dy = y - py,
        l = dx * rx + dy * ry;
      if (l < 0 || l > lang || Math.abs(dx * ry - dy * rx) > breed) continue;
      uit = Math.max(uit, van + ((tot - van) * l) / lang);
    }
    return uit;
  }
}

/** zet de huizen in beeld en geeft de treden */
export async function landhuizen(M) {
  const { delen, treden } = await M.L.json('landhuis.json');
  for (const b of await M.L.bin('landhuis.bin', delen)) M.blok(b);
  return new Treden(treden);
}
