// Westbroek, Groenekan en Hollandsche Rading: huizen en land, opgehaald rond de speler. Zie bouw/kernen.py.
const STUK = 480; // zo breed is een bestand met huizen, in meters
const RUIM = 250; // zoveel eerder dan je het kunt zien begint het laden

export class Kernen {
  constructor(M) {
    this.M = M;
    this.huizen = [];
  }
  /** de lijst van bestanden; lukt het niet, dan proberen we het later nog eens */
  laad() {
    return (this.bezig ||= this.haal().catch(() => {
      this.bezig = null;
      return false;
    }));
  }
  async haal() {
    const lijst = await this.M.L.json('kern/huizen.json');
    this.huizen = Object.entries(lijst).map(([naam, delen]) => {
      const x = delen.map((q) => q[3]),
        y = delen.map((q) => q[4]);
      return { naam, delen, x: (Math.min(...x) + Math.max(...x)) / 2, z: -(Math.min(...y) + Math.max(...y)) / 2 };
    });
    if (this.M.vooruit.lucht && this.straal) this.haalHuizen();
    return true;
  }
  /** elk beeld: oog = waar de camera is, ver = hoe ver huizen getekend worden */
  tik(oog, ver) {
    // Vanuit de lucht zie je ook de hoek van een vak al voordat het midden in beeld is.
    const { lucht } = this.M.vooruit;
    this.straal = Math.min(ver, lucht ? 2700 : 1500) + (lucht ? STUK / Math.SQRT2 : STUK / 2) + RUIM;
    if (!this.huizen.length) {
      if (!this.bezig && !(performance.now() < this.opnieuw)) {
        this.opnieuw = performance.now() + 15000;
        this.laad();
      }
      return;
    }
    this.haalHuizen();
  }
  /** Begin bij de huizen die het dichtst bij de route liggen, ook als de lijst net binnen is. */
  haalHuizen() {
    const { vooruit } = this.M,
      bij = [];
    for (const q of this.huizen) {
      if (q.bezig) continue;
      q.nog = vooruit.ver((x, z) => Math.hypot(q.x - x, q.z - z));
      if (q.nog < this.straal) bij.push(q);
    }
    for (const q of bij.sort((a, b) => a.nog - b.nog)) this.vul(q);
  }
  vul(q) {
    if (performance.now() < q.opnieuw) return Promise.resolve(false);
    return (q.bezig ||= this.stuk(q).catch(() => {
      q.bezig = null;
      q.opnieuw = performance.now() + 15000;
      return false;
    }));
  }
  async stuk(q) {
    const { M } = this;
    for (const b of await M.L.bin('kern/' + q.naam + '.bin', q.delen)) {
      M.blok(b);
      // in stukjes, anders hapert het beeld
      await new Promise((r) => setTimeout(r, 8));
    }
    return true;
  }
  /** alles rond deze plek ophalen; klaar als het er staat */
  async rondom(x, z) {
    if (!(await this.laad())) return false;
    const bij = this.huizen.filter((q) => Math.hypot(q.x - x, q.z - z) < 700);
    return (await Promise.all(bij.map((q) => this.vul(q)))).every(Boolean);
  }
}
