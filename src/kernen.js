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
    return true;
  }
  /** elk beeld: oog = waar de camera is, ver = hoe ver huizen getekend worden */
  tik(oog, ver) {
    if (!this.huizen.length) {
      if (!this.bezig && !(performance.now() < this.opnieuw)) {
        this.opnieuw = performance.now() + 15000;
        this.laad();
      }
      return;
    }
    const { vooruit } = this.M,
      straal = Math.min(ver, vooruit.lucht ? 2700 : 1500) + STUK / 2 + RUIM;
    for (const q of this.huizen)
      if (!q.bezig && vooruit.ver((x, z) => Math.hypot(q.x - x, q.z - z)) < straal) this.vul(q);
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
