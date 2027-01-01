// Het grasland van de giertank: een strook naast het hooiland die per halve meter onthoudt waar al mest in de grond zit, het
// vulpunt bij de mestsilo, en wanneer je mag bemesten. Alleen rekenen; het beeld staat in gierbeeld.js.
//
// De regels komen van RVO, zoals ze er op 29 december 2026 stonden: drijfmest mag op grasland van 16 februari tot en met 31
// augustus, niet op een bevroren, besneeuwde of natte bodem, en op zand alleen in de grond, in sleuven van hooguit 5 centimeter
// breed. Het spel maakt het eenvoudiger: het mag in de lente en de zomer en niet als het regent, de tank is veel sneller leeg dan
// in het echt, en hoeveel mest je per jaar mag gebruiken telt niet mee.
import { START, uit } from './erf.js';
import { CEL, Land } from './land.js';

/** de strook gras tussen het hooiland en de maïs, op dezelfde manier als WEILAND in land.js */
export const PERCEEL = { x: 203, noord: -285, graden: 197.5, breed: 16, lang: 115 };
/** het midden van de standpijp van de mestkelder onder de lange stal, en waar de aansluiting heen wijst: het erf op */
const [px, pz] = uit(5.3, 22.4),
  [qx, qz] = uit(5.3, 21.4);
export const VULPUNT = { x: px, z: pz, kijk: Math.atan2(px - qx, pz - qz) };
const [vx, vz] = uit(10.5, 18.7),
  graad = Math.PI / 180,
  s = Math.sin(PERCEEL.graden * graad),
  c = Math.cos(PERCEEL.graden * graad),
  [opzij, langs] = [PERCEEL.breed / 2 - 2.9, 8 - PERCEEL.lang / 2];
/** hier staat de trekker goed om te vullen, en hier begint de eerste baan: voor de spelden op de grote kaart */
export const VULPLEK = { x: vx, z: vz, kijk: START[2] };
export const BAAN = {
  x: PERCEEL.x + opzij * c + langs * s,
  z: -PERCEEL.noord + opzij * s - langs * c,
  kijk: -PERCEEL.graden * graad,
};
const BEREIK = 7.5, // zo ver komt de zuigslang, in meters
  VULTIJD = 15, // seconden van leeg naar vol
  KOPPELT = 1.5, // seconden tot de slang eraan zit
  STIL = 0.3, // m/s; rijd je harder, dan laat de slang los
  RUST = 600, // seconden nadat alles bemest is, dan mag het opnieuw
  VERVAAG = 60, // in de laatste zoveel seconden verdwijnen de sleuven
  KLAAR = 0.95, // tussen twee banen mag een randje blijven liggen
  NAT = 0.3;

export class Gierland extends Land {
  constructor(plek = PERCEEL) {
    super(plek);
  }
  /** alles is weer gewoon gras */
  nieuw() {
    this.vak.fill(0);
    this.gedaan = 0; // zoveel vakken hebben al mest gehad
    this.af = 0; // zo lang geleden was alles klaar, in seconden
  }
  /** hoeveel er bemest is, 0 tot 1 */
  get deel() {
    return this.gedaan / (this.n * this.m);
  }
  get klaar() {
    return this.deel > KLAAR;
  }
  /** hoe goed je de sleuven nog ziet, 0 tot 1 */
  get zicht() {
    return Math.min(1, Math.max(0, (RUST - this.af) / VERVAAG));
  }
  binnen(x, z) {
    const [p, q] = this.naar(x, z);
    return p >= 0 && q >= 0 && p <= this.breed && q <= this.lang;
  }
  /** hoe ver deze plek van het perceel ligt, in meters */
  ver(x, z) {
    const [p, q] = this.naar(x, z);
    return Math.hypot(Math.max(0, -p, p - this.breed), Math.max(0, -q, q - this.lang));
  }
  /**
   * Welke kouters staan boven het perceel? lijn = [linker eind, rechter eind] van de balk, n = hoeveel kouters. Geeft
   * [eerste, laatste + 1], of niets. De rest gaat dicht, zodat er geen mest in de sloot of op het hooiland komt.
   */
  open([[ax, az], [bx, bz]], n) {
    let van = -1,
      tot = -1;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      if (!this.binnen(ax + (bx - ax) * t, az + (bz - az) * t)) continue;
      if (van < 0) van = i;
      tot = i + 1;
    }
    return van < 0 ? null : [van, tot];
  }
  /** mest in de grond tussen twee standen van de balk; geeft hoeveel vierkante meter nog niets gehad had */
  bemest(van, naar) {
    let n = 0;
    this.onder(van, naar, (k) => {
      if (this.vak[k]) return;
      this.vak[k] = 1;
      n++;
    });
    this.gedaan += n;
    return n * CEL * CEL;
  }
  /** heeft deze plek al mest gehad? niets buiten het perceel */
  heeft(x, z) {
    const v = this.bij(x, z);
    return v && !!v.gras;
  }
  /** mag er in dit seizoen en bij dit weer bemest worden? nat = hoe hard het regent, 0 tot 1. Geeft waarom niet. */
  nietNu(jaar, nat) {
    if (jaar === 'herfst' || jaar === 'winter') return 'seizoen';
    return nat > NAT ? 'nat' : null;
  }
  /** is alles klaar, dan mag het na een tijdje opnieuw. Geeft of het nu weer gewoon gras is */
  verder(dt) {
    if (!this.klaar) return false;
    this.af += dt;
    if (this.af < RUST) return false;
    this.nieuw();
    return true;
  }
}

/** De tank vullen met de zuigslang: aankoppelen, wachten tot hij vol is en weer los. */
export class Vulpunt {
  constructor(plek = VULPUNT) {
    Object.assign(this, plek);
    this.aan = 0; // 0 = de slang hangt aan de haak, 1 = hij zit op de tank
    this.vult = false; // moet hij vullen?
    this.eind = null; // waar de slang op de tank zit, zie aansluiting() in giertank.js
  }
  /** de dichtstbijzijnde aansluiting van deze tank, met hoe ver dat is */
  naaste(W) {
    const l = [1, -1].map((s) => {
      const a = W.aansluiting(s);
      return { ...a, s, ver: Math.hypot(a.x - this.x, a.z - this.z) };
    });
    return l[0].ver <= l[1].ver ? l[0] : l[1];
  }
  /** komt de slang tot deze tank? */
  haalt(W) {
    return this.naaste(W).ver < BEREIK;
  }
  /** kan het vullen beginnen? geeft waarom niet */
  waarom(W) {
    if (!W.trekker) return 'los';
    if (Math.abs(W.trekker.v) > STIL) return 'stilstaan';
    if (!this.haalt(W)) return 'vulpunt';
    return W.vol >= 1 ? 'vol' : W.laag > 0 || W.wil ? 'balk' : null;
  }
  begin(W) {
    this.W = W;
    this.vult = true;
    this.eind = this.naaste(W);
  }
  /** pompt hij nu? */
  get stroomt() {
    return this.vult && this.aan === 1;
  }
  /** de standpijp en de paaltjes ervoor staan in de weg */
  raak(x, z, h = 0) {
    const dx = x - this.x,
      dz = z - this.z,
      s = Math.sin(this.kijk),
      c = Math.cos(this.kijk),
      v = -s * dx - c * dz;
    return h < 2 && v > -1.6 && v < 0.55 && Math.abs(-c * dx + s * dz) < 0.86 ? this : null;
  }
  /** hoort bij wat er beweegt, maar het beeld tekent gierbeeld.js */
  bij() {}
  /** geeft een seintje als er iets verandert: 'vol' of 'weg' */
  tik(dt) {
    const { W } = this;
    let nieuws = null;
    if (this.vult) {
      const nee = this.waarom(W);
      if (nee) {
        this.vult = false;
        nieuws = nee === 'vol' ? 'vol' : 'weg';
      }
    }
    const stap = dt / KOPPELT;
    this.aan = this.vult ? Math.min(1, this.aan + stap) : Math.max(0, this.aan - stap);
    if (this.stroomt) {
      W.vol = Math.min(1, W.vol + dt / VULTIJD);
      if (W.vol > 1 - 1e-6) {
        W.vol = 1;
        this.vult = false;
        nieuws = 'vol';
      }
    }
    return nieuws;
  }
}
