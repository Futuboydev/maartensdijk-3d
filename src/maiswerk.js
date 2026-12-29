// De hakselaar wacht op de kipper, rijdt bij het vullen langzaam een baan maïs af en richt zijn uitwerppijp.
import { AKKER, HAKSELSTART } from './maisplek.js';

const hoek = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Maiswerk {
  constructor(H, W) {
    Object.assign(this, { H, W });
    this.lading = W.vrachten;
    this.stroom = false;
    H.ver = 160;
    H.verzet(HAKSELSTART);
    H.toon(true);
    H.sprong = true;
    H.plaats();
  }
  tik(dt) {
    const { H, W } = this;
    if (this.lading !== W.vrachten) {
      this.lading = W.vrachten;
      H.verzet(HAKSELSTART);
      H.sprong = true;
    }
    const [x, z, y] = W.mond,
      [a, b] = H.uit(H.model.voet[0], 0);
    const afstand = Math.hypot(x - a, z - b);
    // De uitwerppijp komt boven de bak. De kipper staat ernaast, niet achter de hakselaar.
    const naast = Math.abs(z - H.z) >= 4.7 && Math.abs(z - H.z) <= 8.5;
    const kan =
      W.trekker?.motor &&
      W.vol < 1 &&
      !W.volGeladen &&
      !W.wil &&
      W.kiep < 0.05 &&
      naast &&
      afstand >= 5.2 &&
      afstand <= 9 &&
      Math.abs(hoek(W.kijk - H.kijk)) < 0.6 &&
      Math.abs(W.v) < 4 &&
      H.richt(x, z);
    H.wil.laag = +!!kan;
    H.wil.toeren = +!!kan;
    H.wil.klep = 0.35;
    H.tik(dt);
    this.stroom = !!kan && H.haalt && Math.abs(hoek(H.pijp - H.wil.pijp)) < 0.15;
    if (this.stroom) {
      const deel = Math.min(1 - W.vol, dt / 12);
      W.vol += deel;
      if (W.vol > 1 - 1e-6) {
        W.vol = 1;
        W.volGeladen = true;
      }
      H.v = 0.75;
      H.verzet({ x: Math.min(AKKER.eind - 4, H.x + deel * 9), z: H.z, kijk: H.kijk });
      H.plaats();
    } else H.v = 0;
    this.doel = [x, y - 0.2, z];
  }
}
