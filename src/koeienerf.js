// Buiten bij de melkstal: de koeien uit de wei halen en de kalfjes melk geven. Knoopt kudde.js, kalfjes.js, het beeld, het geluid en de
// knop aan elkaar. Doet zich voor als een gebouw, zie HZ in app.js.
import { Kalfjes } from './kalfjes.js';
import { Koeienerfbeeld } from './koeienerfbeeld.js';
import { Kudde } from './kudde.js';
import { t } from './taal.js';

const MIDDEN = [-50, -112],
  HAAL = 330, // vanaf hier maakt hij het beeld
  WEG = 170; // zo ver weg begint een klaar karwei opnieuw

const KNOP = { vul: () => t('Vul twee flessen melk'), geef: () => t('Geef het kalfje melk') };
const ZIN = {
  vul: () => t('Vul flessen met warme melk bij de melkkar.'),
  geef: () => t('Hang een fles in de houder bij een kalfje met honger.'),
  wacht: () => t('Alle kalfjes hebben een fles. Even wachten tot ze leeg zijn.'),
  klaar: () => t('Klaar! Kies je volgende missie.'),
};

export class Koeienerf {
  /** op = zie huizenAan in app.js; hier ook loon(id, sterren) */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op, binnen: false });
    this.kudde = new Kudde((x, z) => M.vast(x, z, 0) || Kalfjes.raak(x, z));
    this.kalfjes = new Kalfjes();
    this.oog = 1e9;
    this.nu = null; // de opdracht die op het kaartje staat
    this.vraag = 0; // het kaartje vroeg er net nog om
    M.leven.push(this);
  }
  /** voor motor.js, vlak voor het tekenen */
  bij(oog, f) {
    this.oog = Math.hypot(oog.x - MIDDEN[0], oog.z - MIDDEN[1], oog.y);
    if (!this.beeld && !this.kapot && this.oog < HAAL && this.M.D?.mat)
      try {
        this.beeld = new Koeienerfbeeld(this.M, this.kudde, this.kalfjes);
      } catch (e) {
        console.error(e);
        this.kapot = true;
      }
    this.beeld?.bij(oog, f);
  }
  dingen() {
    return [];
  }
  /** je loopt en rijdt er niet doorheen */
  raak(x, z, h) {
    if (!this.beeld || h > 1.5) return null;
    if (Kalfjes.raak(x, z, h)) return { x, z, v: 0, vast: true };
    return this.kudde.raak(x, z);
  }
  begin(id) {
    const wat = id === 'ophalen' ? this.kudde : this.kalfjes;
    if (wat.klaar) wat.begin();
  }
  /** voor het kaartje van de missie */
  stap(id) {
    const { S, kudde, kalfjes } = this;
    this.nu = id;
    this.vraag = 0.6;
    if (id === 'ophalen') {
      const { klaar, over, achter } = kudde,
        alles = kudde.koeien.length;
      return {
        zin: klaar
          ? t('Klaar! Kies je volgende missie.')
          : achter
            ? t('Loop achter de koeien en drijf ze rustig naar de stal. Nog {0}.', over)
            : t('Goed zo, de laatste koeien lopen zelf naar binnen.'),
        naar: achter,
        dichtbij: true,
        stap: [alles - over, alles],
      };
    }
    const [zin, naar] = kalfjes.taak(S.x, S.z),
      alles = kalfjes.L.length;
    return { zin: ZIN[zin](), naar, dichtbij: true, stap: [alles - kalfjes.over, alles] };
  }
  kan() {
    return this.beeld && this.op.vrij() ? this.kalfjes.kan(this.S.x, this.S.z) : null;
  }
  /** de knop in beeld, of de toets E */
  doe() {
    const wat = this.kan() && this.kalfjes.doe(this.S.x, this.S.z);
    if (!wat) return false;
    this.G.stal?.(wat === 'vul' ? 'tap' : 'melk');
    if (this.nu !== 'kalfjes') this.op.missie('kalfjes');
    return true;
  }
  uit() {}
  naarBuiten() {}
  tik(dt) {
    if ((this.vraag -= dt) < 0) this.nu = null;
    const { S, G, op, kudde, kalfjes } = this,
      ver = Math.hypot(S.x - MIDDEN[0], S.z - MIDDEN[1]),
      wat = this.kan();
    if (op.knop.hidden !== !wat) op.knop.hidden = !wat;
    if (wat && this.wat !== wat) op.knop.firstElementChild.textContent = KNOP[wat]();
    this.wat = wat;
    if (ver > WEG) {
      for (const q of [kudde, kalfjes]) if (q.klaar) q.begin();
      return;
    }
    if (!this.beeld) return;
    for (const w of kudde.tik(Math.min(dt, 0.1), S.x, S.z, this.nu === 'ophalen')) {
      if (w === 'binnen') {
        if (kudde.over % 3 === 0) G.loei?.();
        G.stal?.('hek');
      } else this.klaar('ophalen', w[1]);
    }
    for (const [w, n] of kalfjes.tik(dt)) {
      if (w === 'leeg') G.stal?.('leeg');
      else this.klaar('kalfjes', n);
    }
  }
  klaar(id, sterren) {
    this.G.stal?.('klaar');
    const geld = this.op.loon(id, sterren);
    this.op.melding(
      (id === 'ophalen'
        ? t('Alle koeien zijn binnen. Je kunt ze nu melken!')
        : t('Alle kalfjes hebben een volle buik!')) +
        ' ' +
        '★'.repeat(sterren) +
        (geld ? ' ' + t('Je verdient {0}.', '€' + geld) : ''),
      6000,
    );
  }
}
