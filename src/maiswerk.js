// De hakselaar op het maïsland. Een personeelslid van het spel rijdt hem baan na baan over het land en keert op de kopakker. Hij
// hakselt alleen als er een kipper naast rijdt; rijd je weg, dan blijft hij staan waar hij is.
import { Hakselweg, Maisveld } from './maisveld.js';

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
    H.ver = 400;
    H.toon(true);
    this.begin();
  }
  /** terug naar de eerste baan, met nieuwe maïs op het land */
  begin() {
    const { H } = this;
    this.veld.nieuw();
    this.klaar = false;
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
    for (const l of [-2, -1, 0, 1, 2]) if (H.M.hinder?.(...H.uit(v, l), H)) return true;
    return false;
  }
  tik(dt) {
    const { H, W, veld, weg } = this;
    if (this.klaar) {
      this.stroom = false;
      Object.assign(H.wil, { laag: 0, toeren: 0, pijp: 0, stuur: 0 });
      H.v = 0;
      H.tik(dt);
      if (Math.hypot(W.x - H.x, W.z - H.z) > WEG) this.begin();
      return;
    }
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
    const eraf = kan && H.haalt ? veld.snij(voorMessen, H.messen) : 0;
    if (eraf) {
      W.vol = Math.min(1, W.vol + eraf / VRACHT);
      if (W.vol > 1 - 1e-6) {
        W.vol = 1;
        W.volGeladen = true;
      }
    }
    // tussen twee vakjes door blijft het haksel stromen
    this.na = eraf ? 0.35 : Math.max(0, (this.na || 0) - dt);
    this.stroom = this.na > 0 && this.v > 0.2;
    const [x, z, y] = W.mond;
    this.doel = [x, y - 0.2, z];
    if (this.s >= weg.lang) this.klaar = true;
  }
}
