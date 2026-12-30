// De grote stal in en uit, lopend of met trekker en wagen: knoopt grotestal.js, het beeld, het geluid en de uitleg aan elkaar. Anders
// dan bij de andere gebouwen blijf je in de wereld, want je rijdt er aan de ene kant in en aan de andere kant uit.
import { t } from './taal.js';
import { Grotestalbeeld } from './grotestalbeeld.js';

const ZIE = 34, // op zoveel meter van een poort komt de uitleg
  HOOR = 70; // zo dichtbij hoor je de koeien

export class Grotestalbezoek {
  /**
   * op = { melding(tekst, ms), loei(x, z), jij(), anderen() }: waar jij en de anderen zijn, als { x, z, snelheid }; jij is niets in
   * de lucht
   */
  constructor(M, op) {
    Object.assign(this, { M, op });
    this.boe = 5;
  }
  /** lukt dit niet, dan blijft de stal dicht zoals hij in de wereld staat */
  async laad() {
    this.beeld = await Grotestalbeeld.laad(this.M);
  }
  get stal() {
    return this.beeld?.stal;
  }
  tik(dt) {
    const { beeld: B, stal: S, op, M } = this;
    if (!S) return;
    const jij = op.jij(),
      wie = jij ? [jij, ...op.anderen()] : op.anderen();
    this.schuift = S.tik(dt, wie, (x, z) => !!M.hinder(x, z, B));
    if (this.schuift) B.zetDeuren();
    if (jij && !this.gezien && S.poorten.some(([x, z]) => Math.hypot(jij.x - x, jij.z - z) < ZIE)) {
      this.gezien = true;
      op.melding(t('De grote stal. De poort gaat vanzelf open: je kunt erdoorheen rijden.'), 4600);
    }
    if ((this.boe -= dt) < 0) {
      this.boe = 8 + Math.random() * 15;
      const [x, z] = B.koeien[Math.floor(Math.random() * B.koeien.length)];
      if (jij && Math.hypot(jij.x - x, jij.z - z) < HOOR) op.loei(x, z);
    }
  }
  /** voor geluid.js: de poort het dichtst bij (x, z), zolang de deuren schuiven */
  klank(x, z) {
    if (!this.schuift) return null;
    const { poorten: p, stand } = this.stal,
      ver = ([a, b]) => Math.hypot(a - x, b - z),
      q = ver(p[0]) < ver(p[1]) ? p[0] : p[1];
    return { x: q[0], z: q[1], k: 0.3 + 2.8 * stand * (1 - stand) };
  }
}
