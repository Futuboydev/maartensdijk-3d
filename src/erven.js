// Auto's bij de huizen van de andere dorpen en de heggen van Hollandsche Rading, neergezet als je in de buurt komt.
// Zie bouw/erven.py.
import * as T from 'three';
import { dichtbij, panden, MAAT } from './buiten.js';

const VAK = 512, // zo breed is een stuk, in meters
  ZICHT = 420, // zoveel meter voor de rand van een stuk wordt het neergezet
  OPNIEUW = 15000;

export class Erven {
  constructor(M) {
    this.M = M;
    this.g = new T.Group();
    M.sc.add(this.g);
    this.vakken = [];
  }
  /** lukt het niet, dan proberen we het later nog eens */
  laad() {
    return (this.bezig ||= this.haal().catch(() => {
      this.bezig = null;
      this.opnieuw = performance.now() + OPNIEUW;
      return false;
    }));
  }
  async haal() {
    const { heghoek, vakken } = await this.M.L.json('erven.json');
    this.hoek = heghoek;
    this.vakken = vakken;
    return true;
  }
  /** de heggen als vorm, zodat je ze ook van veraf ziet */
  heggen() {
    return (this.vorm ||= this.M.L.bin('erven_heg.bin').then(
      (b) => !!panden(b, this.M.U, this.g, ...this.hoek),
      () => {
        this.vorm = null;
        this.hegOpnieuw = performance.now() + OPNIEUW;
        return false;
      },
    ));
  }
  ver(q, x, z) {
    return Math.max(Math.abs(q.x - x), Math.abs(q.y + z)) - VAK / 2;
  }
  zet(q) {
    q.staat = true;
    this.M.zetBuiten(q);
    if (q.naambord) this.borden ||= this.namen();
  }
  /** de gewone plaat met straatnamen ruilen voor die waar Bilthoven en De Bilt ook op staan, zie bouw/naamborden.py */
  async namen() {
    const { M } = this;
    try {
      const b = await M.L.beeld('bilt/namen.webp', M.klein),
        maat = M.D.mat.uniforms.uNaam.value,
        oud = M.U.tNaam.value;
      M.U.tNaam.value = M.tex(b, { rand: 1, an: 8 });
      // twee keer zoveel naast elkaar; z = de rij waar de eigen namen van deze dorpen beginnen
      maat.set(2 * maat.x, (b.height / b.width) * 8 * maat.x, Math.ceil(maat.y / 2));
      oud?.dispose();
      return true;
    } catch {
      this.borden = null;
      this.bordOpnieuw = performance.now() + OPNIEUW;
      return false;
    }
  }
  /** elk beeld: oog = waar de camera is, ver = hoe ver huizen getekend worden */
  tik(oog, ver) {
    if (!this.vakken.length) {
      if (!this.bezig && !(performance.now() < this.opnieuw)) this.laad();
      return;
    }
    // een stuk per beeld, dan hapert het niet
    const q = this.vakken.find((v) => !v.staat && this.ver(v, oog.x, oog.z) < ZICHT);
    if (q) this.zet(q);
    if (!this.borden && this.vakken.some((v) => v.staat && v.naambord) && !(performance.now() < this.bordOpnieuw))
      this.borden = this.namen();
    const [west, noord] = this.hoek,
      bij = Math.hypot(oog.x - west - 1262, oog.z + noord - MAAT / 2 + 138);
    if (!this.vorm && bij < 1900 && !(performance.now() < this.hegOpnieuw)) this.heggen();
    if (this.g.children.length) dichtbij(this.g, oog, Math.min(ver, 700));
  }
  /** alles rond deze plek neerzetten; klaar als het er staat */
  async rondom(x, z) {
    if (!(await this.laad())) return false;
    const bij = this.vakken.filter((q) => this.ver(q, x, z) < ZICHT);
    for (const q of bij) if (!q.staat) this.zet(q);
    return !bij.some((q) => q.heg.length) || this.heggen();
  }
}
