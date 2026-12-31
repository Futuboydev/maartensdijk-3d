// Van wie is welk pand als je samen speelt. Ieder pand op Munda heeft in de kamer een eigenaar; Sandbox telt niet mee. Kopen er twee
// tegelijk hetzelfde, dan houdt een het en krijgt de ander alles terug. Weet niets van beeld of internet.
const VERS = 15000; // zo lang (ms) kan een ander tegelijk gekocht hebben: de lijn vertelt elke tel wat iedereen heeft

/** anderen = [{ id, naam, kleur, robot, saldo: { bezit, sandbox } }]; geeft per pand van wie het is */
export function eigenaars(anderen) {
  const uit = {};
  for (const p of [...anderen].sort((a, b) => rang(a) - rang(b)))
    if (p.saldo && !p.saldo.sandbox) for (const id of p.saldo.bezit || []) uit[id] ||= p;
  return uit;
}
// wie het eerst in de kamer was gaat voor, en een mens gaat voor een robot
const rang = ({ id, robot }) => id + (robot ? 100 : 0);

export class Kadaster {
  /** terug(id) = maak deze koop ongedaan */
  constructor(terug) {
    this.terug = terug;
    this.L = new Map(); // pand -> wanneer, en wie er toen waren
  }
  /** jij kocht net dit pand; er = de nummers van de anderen */
  gekocht(id, er, nu) {
    this.L.set(id, { nu, er: new Set(er) });
  }
  /** kijk of een ander het tegelijk kocht; geeft [pand, die ander] voor wat je kwijt bent */
  kijk(ik, anderen, nu) {
    const weg = [];
    for (const [id, q] of this.L) {
      if (nu - q.nu > VERS) {
        this.L.delete(id);
        continue;
      }
      // wie later binnenkwam, had het misschien al jaren: dan houden jullie het allebei
      const p = anderen.find(
        (a) => q.er.has(a.id) && rang(a) < rang(ik) && !a.saldo?.sandbox && a.saldo?.bezit?.includes(id),
      );
      if (!p) continue;
      this.L.delete(id);
      if (this.terug(id)) weg.push([id, p]);
    }
    return weg;
  }
}
