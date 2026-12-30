// De maïsmissie op het scherm. Aankoppelen en kiepen gaan net als bij de gewone kipper.
import { Hakselaar } from './hakselaar.js';
import { Kipklus } from './kipklus.js';
import { Maiskipper } from './maiskipper.js';
import { Maiswerk } from './maiswerk.js';
import { Maisbeeld } from './maisbeeld.js';
import { KUIL } from './maisplek.js';
import { laadModel } from './voertuig.js';
import { t } from './taal.js';

export class Maisklus extends Kipklus {
  constructor(app) {
    super(app, { model: 'gelekipper', Soort: Maiskipper, vak: 'm_maisvak' });
    Object.assign(this.wat.zin, {
      vullen: ['Vul de kipper eerst naast de maïshakselaar.', 3000],
      kuil: ['Los alleen op de gemarkeerde kuilplaat bij het erf.', 3800],
      leeg: ['Maïs afgeleverd! Haal een nieuwe vracht op.', 5000],
      tik: ['Rijd naar Maïsakker op de kaart. Rijd langzaam naast de hakselaar.', 6500],
      pad: ['Rijd naar Maïsakker op de kaart. Rijd langzaam naast de hakselaar.', 6500],
      toets: ['Rijd naar Maïsakker op de kaart. Rijd langzaam naast de hakselaar.', 6500],
    });
    this.missie = document.createElement('small');
    this.missie.className = 'baalmissie';
    this.vak.append(this.missie);
  }
  async laad() {
    const { M } = this,
      land = M.weiland;
    const [m, trekker, hakselaar] = await Promise.all(
      ['gelekipper', 'trekker', 'hakselaar'].map((n) => laadModel(M.L, n)),
    );
    this.land = land;
    this.W = new Maiskipper(M, m, trekker, land, { zeg: (wat) => this.zeg(wat) });
    this.H = new Hakselaar(M, hakselaar);
    this.mais = new Maiswerk(this.H, this.W);
    if (M.sc) this.beeld = new Maisbeeld(M, this.mais);
    M.leven.push(this.W, this.H);
    if (this.beeld) M.leven.push(this.beeld);
    this.klaar = true;
  }
  verder(dt) {
    this.mais.tik(dt);
    this.beeld?.tik(dt);
  }
  meet() {
    super.meet();
    const { W, H } = this;
    const doel = W.volGeladen || W.wil || W.kiep > 0 ? KUIL : H;
    const afstand = Math.round(Math.hypot(W.x - doel.x, W.z - doel.z));
    this.missie.textContent =
      W.wil || W.kiep > 0
        ? t('Maïs lossen…')
        : W.volGeladen
          ? W.bijKuil
            ? t('Sta stil en los met E / RB of de bakknop')
            : afstand < 15
              ? t('Zet de achterkant van de kipper op de gele kuilplaat')
              : t('Kuilplaat: {0} m · volg de kaart', afstand)
          : this.mais.klaar
            ? t('De akker is klaar. Rijd weg, dan staat er straks nieuwe maïs.')
            : this.mais.stroom
              ? t('Maïs laden – rijd rustig mee')
              : this.mais.inDeWeg
                ? t('Je staat voor de hakselaar. Ga opzij.')
                : afstand < 25
                  ? t(
                      this.mais.keert
                        ? 'De hakselaar keert. Keer mee en ga er weer naast rijden.'
                        : 'Rijd naast de hakselaar, op het kale stuk, in dezelfde richting',
                    )
                  : t('Maïsakker: {0} m · volg de kaart', afstand);
  }
  mini(x, punt) {
    const { W, H } = this,
      doel = W.volGeladen || W.wil || W.kiep > 0 ? KUIL : H,
      p = punt(doel.x, doel.z);
    const m = x.canvas.width / 2,
      ver = Math.max(Math.abs(p[0] - m), Math.abs(p[1] - m)) / Math.max(1, m - 18),
      [a, b] = ver > 1 ? [m + (p[0] - m) / ver, m + (p[1] - m) / ver] : p;
    x.beginPath();
    x.arc(a, b, 9, 0, Math.PI * 2);
    x.fillStyle = '#ffab00';
    x.strokeStyle = '#fff';
    x.lineWidth = 3;
    x.fill();
    x.stroke();
  }
}
