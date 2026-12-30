// De hakselaar op het maïsland. Een personeelslid van het spel rijdt hem baan na baan over het land en keert op de kopakker. Hij
// hakselt alleen als er een kipper naast rijdt; rijd je weg, dan blijft hij staan waar hij is. Rijd je zelf, dan snijdt en laadt dit
// alleen; daarna zoekt het personeelslid de baan weer op waar nog maïs staat.
import { wegen } from './dubins.js';
import { Hakselweg, Maisveld } from './maisveld.js';
import { inPerceel, MAIS } from './maisplek.js';

const HAKSELT = 2, // m/s, ruim 7 km/u
  KEERT = 2.4,
  VRACHT = 270, // vierkante meter maïs in een volle kipper
  TREKT = 0.7, // m/s²
  WEG = 70, // zo ver moet je weg zijn voor er nieuwe maïs staat
  hoek = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  naar = (v, doel, stap) => v + Math.max(-stap, Math.min(stap, doel - v));

export class Maiswerk {
  constructor(H, W) {
    Object.assign(this, { H, W });
    this.veld = new Maisveld();
    this.weg = new Hakselweg();
    this.stroom = this.klaar = this.keert = this.inDeWeg = false;
    this.zelf = null; // de oogster, als jij rijdt
    this.terug = null; // de weg terug naar de baan
    H.ver = 400;
    H.toon(true);
    this.begin();
  }
  /** terug naar de eerste baan, met nieuwe maïs op het land */
  begin() {
    const { H } = this;
    this.veld.nieuw();
    this.klaar = false;
    if (this.zelf) return;
    this.terug = null;
    this.kwijt = false;
    this.s = 0;
    this.v = 0;
    this.zet();
    H.gerold = 0;
    H.sprong = true;
    H.plaats();
  }
  zet() {
    const { H } = this,
      p = this.weg.bij(this.s);
    H.verzet({ x: p.x, z: p.z, kijk: p.kijk });
    H.wil.stuur = -Math.atan(p.bocht * 3.05);
    return p;
  }
  /** rijdt de kipper goed om in te laden? De pijp komt boven de bak; de kipper staat ernaast, niet erachter */
  naast() {
    const { H, W } = this,
      [x, z] = W.mond,
      dx = x - H.x,
      dz = z - H.z,
      s = Math.sin(H.kijk),
      c = Math.cos(H.kijk),
      vooruit = -s * dx - c * dz,
      opzij = Math.abs(-c * dx + s * dz);
    return (
      !!W.trekker?.motor &&
      W.vol < 1 &&
      !W.volGeladen &&
      !W.wil &&
      W.kiep < 0.05 &&
      opzij >= 3 &&
      opzij <= 9 &&
      vooruit > -9 &&
      vooruit < 6 &&
      Math.abs(hoek(W.kijk - H.kijk)) < 0.7 &&
      Math.abs(W.v) < 6 &&
      H.richt(x, z)
    );
  }
  /** staat er iets vlak voor de bek? */
  versperd() {
    const { H } = this,
      v = H.model.voor + 1;
    for (const l of [-2, -1, 0, 1, 2]) if (H.M.hinder?.(...H.uit(v, l), H.baas || H)) return true;
    return false;
  }
  /** jij stapt in of uit; oogster = waar je in rijdt, of niets */
  neemOver(oogster) {
    if (this.zelf && !oogster) this.kwijt = true;
    if (oogster) this.terug = null;
    this.zelf = oogster;
    this.v = 0;
    this.keert = this.inDeWeg = false;
  }
  /** snijden wat er onder de bek kwam, en dat in de kipper */
  haal(dt, voorMessen, kan) {
    const { H, W, veld } = this,
      eraf = kan && H.haalt ? veld.snij(voorMessen, H.messen) : 0;
    if (eraf) {
      W.vol = Math.min(1, W.vol + eraf / VRACHT);
      if (W.vol > 1 - 1e-6) {
        W.vol = 1;
        W.volGeladen = true;
      }
    }
    // tussen twee vakjes door blijft het haksel stromen
    this.na = eraf ? 0.35 : Math.max(0, (this.na || 0) - dt);
    this.stroom = this.na > 0 && H.v > 0.2;
    const [x, z, y] = W.mond;
    this.doel = [x, y - 0.2, z];
  }
  /** staat er maïs vlak voor de messen? */
  staatVoor() {
    const v = this.H.model.ophang[0] + 1.5;
    return [-2, -1, 0, 1, 2].some((l) => this.veld.staat(...this.H.uit(v, l)));
  }
  /** jij rijdt: de pijp richt zelf, en zonder kipper ernaast gaat hij de maïs niet in */
  rijdZelf(dt) {
    const { H, zelf, veld, W } = this,
      naast = this.naast();
    this.naastJe = naast;
    H.wil.laag = +!!zelf.wil;
    H.wil.toeren = +!!zelf.wil;
    H.wil.klep = 0.35;
    if (!naast && Math.hypot(W.x - H.x, W.z - H.z) > 25) H.wil.pijp = 0;
    const gericht = naast && Math.abs(hoek(H.pijp - H.wil.pijp)) < 0.35;
    this.haal(dt, this.vorigeMessen || H.messen, gericht);
    this.vorigeMessen = H.messen;
    H.tik(dt);
    zelf.stop = !(gericht && H.haalt) && this.staatVoor();
    if (veld.deel > 0.985 && !this.klaar) {
      veld.leeg();
      this.klaar = true;
    }
    const [p, q] = inPerceel(H.x, H.z),
      buiten = p < MAIS.p - 4 || p > MAIS.p + MAIS.breed + 4 || q < MAIS.q - 5 || q > MAIS.q + MAIS.lang + 5;
    if (this.klaar && buiten && Math.hypot(W.x - H.x, W.z - H.z) > WEG) this.begin();
  }
  /** terug naar de eerste baan waar nog maïs staat; geeft { s, punten } */
  zoekBaan() {
    const { H, veld, weg } = this,
      s = weg.verder(veld),
      hier = { x: H.x, z: H.z, kijk: H.kijk },
      vrij = ({ punten }) => {
        let straf = 0;
        for (let i = 0; i < punten.length; i += 3) {
          const p = punten[i],
            c = Math.cos(p.kijk),
            n = Math.sin(p.kijk);
          for (const [v, l] of [
            [3.4, 2.2],
            [3.4, -2.2],
            [-4.4, 1.4],
            [-4.4, -1.4],
          ]) {
            const x = p.x - n * v - c * l,
              z = p.z - c * v + n * l;
            if (H.M.vast(x, z, 0)) return Infinity;
            if (veld.staat(x, z)) straf++;
          }
        }
        return straf;
      };
    let beste = { s, kost: Infinity, punten: null };
    for (const eerder of [0, 4, 9]) {
      const S = Math.max(weg.bij(s).van, s - eerder);
      for (const w of wegen(hier, weg.bij(S), 5.2)) {
        const kost = w.lang + vrij(w) * 2;
        if (kost < beste.kost) beste = { s: S, kost, punten: w.punten };
      }
    }
    return beste;
  }
  /** over de gevonden weg terug naar de baan; geeft of hij er nog mee bezig is */
  gaTerug(dt) {
    const { H, W } = this;
    if (this.kwijt) {
      // hij begint pas als je met de kipper in de buurt bent
      if (!W.trekker?.motor || Math.hypot(W.x - H.x, W.z - H.z) > WEG) {
        this.sta(dt);
        return true;
      }
      this.kwijt = false;
      const { s, punten } = this.zoekBaan();
      this.s = s;
      this.terug = punten && { punten, op: 0 };
      if (!punten) this.zet();
    }
    if (!this.terug) return false;
    const { punten } = this.terug,
      dicht = (punten.length - 1 - this.terug.op) * 0.5;
    this.keert = true;
    this.inDeWeg = this.versperd();
    this.v = naar(this.v, this.inDeWeg ? 0 : Math.min(KEERT, 0.5 + dicht), dt * (this.inDeWeg ? 3 : TREKT));
    this.terug.op = Math.min(punten.length - 1, this.terug.op + (this.v * dt) / 0.5);
    const i = Math.min(punten.length - 2, Math.floor(this.terug.op)),
      f = this.terug.op - i,
      [a, b] = [punten[Math.max(0, i)], punten[i + 1] || punten[0]],
      draai = hoek(b.kijk - a.kijk);
    H.verzet({ x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, kijk: a.kijk + draai * f });
    Object.assign(H.wil, { laag: 0, toeren: 0, pijp: 0, stuur: Math.atan((draai / 0.5) * 3.05) });
    H.v = this.v;
    H.tik(dt);
    this.stroom = false;
    if (this.terug.op >= punten.length - 1) {
      this.terug = null;
      this.zet();
    }
    return true;
  }
  sta(dt) {
    const { H } = this;
    this.stroom = false;
    Object.assign(H.wil, { laag: 0, toeren: 0, pijp: 0, stuur: 0 });
    H.v = this.v = 0;
    H.tik(dt);
  }
  tik(dt) {
    const { H, W, weg } = this;
    if (this.zelf) return this.rijdZelf(dt);
    this.vorigeMessen = null;
    if (this.klaar) {
      this.sta(dt);
      if (Math.hypot(W.x - H.x, W.z - H.z) > WEG) this.begin();
      return;
    }
    if (this.gaTerug(dt)) return;
    const nu = weg.bij(this.s),
      voorMessen = H.messen,
      keert = (this.keert = nu.baan < 0),
      kan = !keert && this.naast();
    this.inDeWeg = (keert || kan) && this.versperd();
    // keren doet hij uit zichzelf; het hakselen wacht tot de bek laag is en alles draait
    H.wil.laag = +!!kan;
    H.wil.toeren = +!!kan;
    H.wil.klep = 0.35;
    if (keert) H.wil.pijp = 0;
    const gericht = Math.abs(hoek(H.pijp - H.wil.pijp)) < 0.35,
      doel = this.inDeWeg ? 0 : keert ? KEERT : kan && H.haalt && gericht ? HAKSELT : 0;
    this.v = naar(this.v, doel, dt * (doel > this.v ? TREKT : 3));
    this.s = Math.min(weg.lang, this.s + this.v * dt);
    this.zet();
    H.v = this.v;
    H.tik(dt);
    this.haal(dt, voorMessen, kan);
    if (this.s >= weg.lang) this.klaar = true;
  }
}
