// De Vierklank op de fiets. Volg de pijl en stop bij de brievenbus; dezelfde bediening voor toetsen, telefoon en controller.
import { Krantbeeld } from './krantbeeld.js';
import { bedrag } from './saldobalk.js';
import { t } from './taal.js';
import { hier, KRANTLOON, route, wijk } from './vierklank.js';

export class Krantklus {
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    this.wacht = 0;
    this.actief = false;
  }
  get staat() {
    return this.op.kas.staat.vierklank;
  }
  get eigen() {
    return this.op.kas.mag('fiets');
  }
  get plekken() {
    return this.op.gevolgd() && this.eigen ? route(this.staat, this.S) : [];
  }
  begin() {
    if (!this.eigen || this.staat.mee) return;
    const { x, z, kijk, naam } = wijk(this.staat).winkel;
    this.op.naar({ x: x + Math.sin(kijk) * 3, z: z + Math.cos(kijk) * 3, kijk, naam: t(naam) });
  }
  onderbreek() {
    this.wacht = 0;
    if (!this.staat.mee) return;
    this.staat.mee = false;
    this.op.kas.bewaarNu();
    if (this.op.gevolgd())
      this.op.melding(t('Haal de resterende kranten opnieuw op. Je bezorgingen blijven staan.'), 4500);
  }
  tik(dt) {
    const { S, G, op } = this;
    // Op de fiets mag je afstappen. Mee in een ander voertuig of met een kaartsprong kan niet.
    if (this.staat.mee && (op.voertuig() || !this.eigen)) this.onderbreek();
    if (!op.gevolgd() || !this.eigen) {
      if (this.actief) this.beeld?.weg();
      this.actief = false;
      this.wacht = 0;
      return;
    }
    this.actief = true;
    const bij = hier(this.staat, S);
    if (bij === null || !S.fiets || !op.vrij() || Math.abs(S.vaart) > 1.4 || bij !== this.vorig) this.wacht = 0;
    else this.wacht += dt;
    this.vorig = bij;
    if (this.wacht >= 0.45) {
      this.wacht = 0;
      const wat = op.kas.krant(S);
      if (wat === 'gehaald') {
        G.bakker?.('pak');
        op.melding(t('Fietstassen gevuld. Volg de pijl en stop in de groene ring.'), 3500);
      } else if (wat) {
        G.deurbel?.();
        if (wat === 'klaar') {
          op.ververs();
          op.melding(
            t('Alle kranten bezorgd!') + (op.kas.sandbox ? '' : ' ' + t('Je verdient {0}.', bedrag(KRANTLOON))),
            5500,
          );
        } else op.melding(t('Krant bezorgd. Nog {0} te gaan.', this.plekken.length), 2600);
      }
    }
    if (this.zonderBeeld) return;
    try {
      this.beeld ||= new Krantbeeld(this.M);
      const pad = this.plekken;
      this.beeld.tik(S, op.fiets(), pad[0], this.staat.mee ? pad.length : 0);
    } catch (e) {
      this.zonderBeeld = true;
      this.beeld?.weg();
      console.warn('De krantenronde gaat verder met de kaart en de pijl.', e);
    }
  }
  stap() {
    const staat = this.staat;
    if (!this.eigen) return { zin: t('Koop eerst een fiets in de voertuigshop.') };
    const naar = route(staat, this.S)[0],
      naam = t(naar.naam),
      stap = [staat.af.length, wijk(staat).naar.length];
    let zin;
    if (this.op.voertuig()) zin = t('Stap uit en pak je fiets.');
    else if (!this.S.fiets) zin = t('Stap op je fiets om De Vierklank te bezorgen.');
    else if (hier(staat, this.S) !== null) zin = t('Sta even stil in de groene ring.');
    else if (!staat.mee) zin = t('Haal de kranten op bij {0}.', naam);
    else zin = t('Stop bij de brievenbus van {0}. Nog {1} te gaan.', naam, stap[1] - stap[0]);
    return { zin, naar, stap, dichtbij: true };
  }
  stippen() {
    return this.plekken.map((p) => [p.x, -p.z, 'pakje']);
  }
  get lijn() {
    const pad = this.plekken;
    return pad.length ? [this.S, ...pad].map((p) => [p.x, p.z]) : null;
  }
  mini(c, punt) {
    if (!this.actief) return;
    const pad = this.plekken;
    c.save();
    c.beginPath();
    for (const p of [this.S, ...pad]) c.lineTo(...punt(p.x, p.z));
    c.setLineDash([6, 7]);
    c.lineWidth = 5;
    c.strokeStyle = '#14a04a';
    c.stroke();
    c.setLineDash([]);
    for (let i = pad.length - 1; i >= 0; i--) {
      const [x, y] = punt(pad[i].x, pad[i].z),
        k = Math.max(1, Math.hypot(x - 168, y - 168) / 150);
      c.beginPath();
      c.arc(168 + (x - 168) / k, 168 + (y - 168) / k, i ? 7 : 13, 0, Math.PI * 2);
      c.fillStyle = '#14a04a';
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.fill();
      c.stroke();
    }
    c.restore();
  }
}
