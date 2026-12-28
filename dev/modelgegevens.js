// Meet het gekozen model zelf, niet de driehoeken van het hele dorpsbeeld of zijn schaduw.
export function modelgegevens(voertuig) {
  const net = voertuig?.W || voertuig;
  if (!net?.g || !net.model?.delen) return null;
  const namen = new Map(Object.entries(net.model.delen).map(([naam, g]) => [g, naam]));
  const delen = new Map();
  net.g.traverseVisible((o) => {
    const g = o.geometry;
    // Alleen het eigen voertuigformaat; bijvoorbeeld een vlam of schermvlak telt niet mee.
    if (!o.isMesh || !g?.getAttribute('a_p') || !g.index) return;
    if (o.material?.visible === false) return;
    const naam = namen.get(o.userData.net || g) || 'overige',
      aantal = o.isInstancedMesh ? o.count : 1,
      begin = g.drawRange.start,
      driehoeken = (Math.max(0, Math.min(g.index.count - begin, g.drawRange.count)) / 3) * aantal;
    const regel = delen.get(naam) || { naam, aantal: 0, driehoeken: 0 };
    regel.aantal += aantal;
    regel.driehoeken += driehoeken;
    delen.set(naam, regel);
  });
  const regels = [...delen.values()].sort((a, b) => b.driehoeken - a.driehoeken || a.naam.localeCompare(b.naam, 'nl'));
  return {
    regels,
    driehoeken: regels.reduce((som, r) => som + r.driehoeken, 0),
    aantal: regels.reduce((som, r) => som + r.aantal, 0),
  };
}
