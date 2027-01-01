// De gedeelde maïskuil, en net zo de graskuil. Elke bezoeker meldt hoeveel hij sinds het betreden van de kamer heeft gelost.
// De kamerhouder telt alleen de nieuwe hoeveelheden bij elkaar op. Een laat of dubbel bericht telt nooit dubbel.
export const MAX_MAIS = 1e9; // duizendsten van een vracht, begrenst ook berichten van andere spelers
const eenheden = (v) => Math.min(MAX_MAIS, Math.max(0, Math.round(v * 1000)));

export class Samenmais {
  constructor(ik, opslag) {
    Object.assign(this, { ik, begin: opslag, totaal: 0 });
    this.laatst = new Map();
    this.eigen = 0;
    this.verstuurd = -1;
    this.tijd = -Infinity;
  }
  meet(opslag) {
    const n = eenheden(opslag - this.begin);
    if (!this.ik) this.tel(0, n);
    this.eigen = Math.max(this.eigen, n);
  }
  tel(id, n) {
    const was = this.laatst.get(id) || 0;
    if (n <= was) return;
    this.laatst.set(id, n);
    this.totaal = Math.min(MAX_MAIS, this.totaal + n - was);
  }
  hoor(id, n) {
    if (!Number.isInteger(n) || n < 0 || n > MAX_MAIS || id === this.ik) return;
    if (!this.ik) this.tel(id, n);
    else if (id === 0) this.totaal = Math.max(this.totaal, n);
  }
  weg(id) {
    // De afgeleverde maïs blijft in de kuil, ook als iemand de kamer verlaat.
    this.laatst.delete(id);
  }
  bericht(nu) {
    const n = this.ik ? this.eigen : this.totaal;
    if (n === this.verstuurd && nu - this.tijd < 1000) return undefined;
    this.verstuurd = n;
    this.tijd = nu;
    return n;
  }
  get opslag() {
    return this.totaal / 1000;
  }
}
