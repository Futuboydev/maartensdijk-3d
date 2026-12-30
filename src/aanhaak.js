// Een klus met een eigen machine laten meedoen met de balenklus, die de toetsen en knoppen verdeelt: B hangt hem aan als hij
// vlakbij staat, en hij gaat er vanzelf af als je op het erf een andere kiest.
export function haakAan(BK, klus, losZin) {
  const wagen = BK.wagen.bind(BK),
    kies = BK.EK.kies.bind(BK.EK);
  BK.klussen.push(klus);
  BK.B.werktuigen?.push(...(klus.tuigen || [klus.W]));
  BK.wagen = (alleenLos) => {
    const v = BK.trekker;
    if (v && klus.hangt(v)) {
      if (klus.los(v)) BK.losgemaakt(losZin(), null);
      return true;
    }
    if (v && !alleenLos && !BK.hangt && klus.dichtbij(v)) {
      if (v.snelheid > 1.5) klus.zeg('stilstaan');
      else if (klus.koppel(v)) {
        BK.toon();
        klus.hulp('balen');
      }
      return true;
    }
    return wagen(alleenLos);
  };
  BK.EK.kies = (naam) => {
    const v = BK.trekker;
    if (v && klus.hangt(v)) {
      if (!klus.los(v)) return false;
      BK.toon();
    }
    return kies(naam);
  };
}
