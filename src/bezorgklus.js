// Pakjes bezorgen in het spel: loop in de groene ring en het gaat vanzelf. De rondes staan in bezorger.js, het geld in progressie.js.
import { Bezorgbeeld, stapelhoogte } from './bezorgbeeld.js';
import { Bezorger, PAKJES, SPRONG } from './bezorger.js';
import { bedrag } from './saldobalk.js';
import { t } from './taal.js';

export class Bezorgklus {
  /**
   * op = { melding, gevolgd() = staat de missie aan, vrij() = te voet en nergens binnen, naar(plek) = ga daarheen, voertuig() = zit je
   * ergens in, staat = wat er bewaard is, betaal() = een pakje is weg: bewaren, en geeft wat je verdient }
   */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    this.B = new Bezorger(op.staat);
    this.gelegd = []; // wat je net hebt neergezet, tot je nieuwe pakjes haalt
  }
  /** de missie begint: je staat bij de winkel. Heb je de pakjes al, dan ga je gewoon door */
  begin() {
    const { B, op } = this;
    if (B.mee) return;
    const { x, z, kijk, naam } = B.ronde.winkel,
      // net buiten de ring, met de pakjes voor je
      s = Math.sin(kijk),
      c = Math.cos(kijk);
    op.naar({ x: x + s * 3, z: z + c * 3, kijk, naam: t(naam) });
  }
  /** de sprong via de kaart telt niet als lopen */
  gesprongen() {
    const { B, S, op } = this,
      ver = this.was ? Math.hypot(S.x - this.was[0], S.z - this.was[1]) : 0;
    this.was = [S.x, S.z];
    if (ver < SPRONG || !B.mee) return;
    B.mee = false;
    op.melding(t('Bezorgen doe je lopend. De pakjes liggen weer bij {0}.', t(B.ronde.winkel.naam)), 5000);
  }
  tik(dt) {
    const { B, S, op } = this;
    this.gesprongen();
    if (!op.gevolgd()) return this.beeld?.weg();
    const te = op.vrij() && !S.fiets;
    if (te) this.doe(B.hier(S.x, S.z));
    this.beeld ||= new Bezorgbeeld(this.M);
    this.leg();
    this.beeld.tik(dt, S, te && B.mee ? B.over : null);
  }
  doe(wat) {
    const { B, G, op } = this;
    if (wat === null) return;
    if (wat === 'pak') {
      B.mee = true;
      this.gelegd = [];
      G.bakker?.('pak');
      return op.melding(
        t(
          B.over.length > 1 ? 'Je hebt {0} pakjes. Loop achter de pijl aan.' : 'Je hebt het laatste pakje.',
          B.over.length,
        ),
        4000,
      );
    }
    const { pak, kijk, naam } = B.ronde.naar[wat],
      klaar = B.geef(wat);
    this.gelegd[wat] = [...pak, kijk + 0.2, 0];
    G.deurbel?.();
    const geld = op.betaal(),
      zin = t('Bezorgd bij {0}.', t(naam)) + (geld ? ' ' + t('Je verdient {0}.', bedrag(geld)) : '');
    if (klaar.alles) op.melding(zin + ' ' + t('Alle rondes zijn klaar! Je mag opnieuw beginnen.'), 7000);
    else if (klaar.ronde)
      op.melding(zin + ' ' + t('Ronde klaar! De volgende begint bij {0}.', t(B.ronde.winkel.naam)), 6500);
    else op.melding(zin, 3500);
  }
  /** wat er op straat ligt en waar de ringen horen */
  leg() {
    const { B } = this,
      { winkel, naar } = B.ronde;
    const ligt = [0, 1, 2].map((i) => this.gelegd[i]);
    if (B.mee)
      return this.beeld.zet(
        ligt,
        B.over.map((i) => naar[i]),
      );
    for (const i of B.over) ligt[3 + i] = [...winkel.pak, winkel.kijk + [0.05, -0.12, 0.2][i], stapelhoogte(i, B.over)];
    this.beeld.zet(ligt, [winkel]);
  }
  /** voor het kaartje in beeld */
  stap() {
    const { B, S, op } = this,
      naar = B.doel(S.x, S.z),
      naam = t(naar.naam),
      stap = [B.gedaan, PAKJES];
    if (op.voertuig()) return { zin: t('Stap uit: bezorgen doe je lopend.'), naar, stap };
    if (!B.mee)
      return { zin: t('Haal de pakjes op bij {0}. Loop in de groene ring.', naam), naar, stap, dichtbij: true };
    return { zin: t('Breng een pakje naar {0}. Nog {1} te gaan.', naam, B.over.length), naar, stap, dichtbij: true };
  }
  get plekken() {
    const { B } = this;
    if (!this.op.gevolgd()) return [];
    return B.mee ? B.over.map((i) => B.ronde.naar[i]) : [B.ronde.winkel];
  }
  /** stippen op de grote kaart: [x, noord, soort] */
  stippen() {
    return this.plekken.map((p) => [p.x, -p.z, 'pakje']);
  }
  /** en op de minikaart; wat buiten beeld ligt, staat op de rand */
  mini(c, punt) {
    for (const p of this.plekken) {
      const [a, b] = punt(p.x, p.z),
        k = Math.max(1, Math.hypot(a - 168, b - 168) / 150);
      c.beginPath();
      c.arc(168 + (a - 168) / k, 168 + (b - 168) / k, 12, 0, 7);
      c.fillStyle = '#14a04a';
      c.strokeStyle = '#fff';
      c.lineWidth = 4;
      c.fill();
      c.stroke();
    }
  }
}
