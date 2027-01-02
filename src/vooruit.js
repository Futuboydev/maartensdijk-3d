// Waar ben je over een paar tellen? Het land dat daar ligt, wordt vast opgehaald. Weet niets van beeld.
const TELLEN = [0, 3, 6, 9], // zoveel seconden kijken we vooruit
  HOOG = 40, // vanaf deze hoogte zie je het land buiten het dorp liggen
  SPRONG = 700, // sneller dan dit is geen vliegen maar springen, in meters per seconde
  VLIEGT = ['heli', 'f35', 'chinook'];

export class Vooruit {
  constructor() {
    this.vx = this.vz = 0;
    this.plekken = [[0, 0]];
    /** ben je in de lucht, of zit je klaar om op te stijgen */
    this.lucht = false;
  }
  /** elk beeld: waar de camera is, de tijd in milliseconden en het voertuig waar je in zit */
  tik({ x, y, z }, nu, soort) {
    const dt = (nu - this.nu) / 1000;
    if (dt > 0.004) {
      const vx = (x - this.x) / dt,
        vz = (z - this.z) / dt;
      const v2 = vx * vx + vz * vz;
      if (v2 > SPRONG * SPRONG + 1e-6 || (v2 >= SPRONG * SPRONG - 1e-6 && Math.hypot(vx, vz) > SPRONG))
        this.vx = this.vz = 0;
      else {
        const k = 1 - Math.exp(-dt * 2.5);
        this.vx += (vx - this.vx) * k;
        this.vz += (vz - this.vz) * k;
      }
    }
    if (!(dt <= 0.004)) {
      this.x = x;
      this.z = z;
      this.nu = nu;
    }
    this.lucht = y > HOOG || VLIEGT.includes(soort);
    this.plekken = TELLEN.map((t) => [x + this.vx * t, z + this.vz * t]);
  }
  /** de kleinste afstand van wat er ligt tot waar je bent of straks komt */
  ver(afstand) {
    let kleinste = Infinity;
    for (const [x, z] of this.plekken) kleinste = Math.min(kleinste, afstand(x, z));
    return kleinste;
  }
}
