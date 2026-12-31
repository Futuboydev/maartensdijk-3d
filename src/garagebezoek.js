// De knop en het venster van de garage: wat er stuk is, wat het kost en of je het betaalt. Knoopt conditie.js, garage.js en het beeld
// aan het spel.
import { betaal, procent, reparatie, welk } from './conditie.js';
import { Dorpsvenster, tekst } from './dorpsvenster.js';
import { GARAGES, garageBij, garagesVast, maakt } from './garage.js';
import { Garagebeeld } from './garagebeeld.js';
import { VOERTUIGEN } from './progressie.js';
import { bedrag } from './saldobalk.js';
import { t } from './taal.js';

const STUK = 0.005, // minder schade is niets
  NAAM = { vrachtwagen: 'Vrachtwagen', brandwagen: 'Brandweerwagen', bakwagen: 'Vrachtwagen', hakselaar: 'Hakselaar' };

export class Garagebezoek {
  /**
   * op = { PR, CO: conditie, heel(v), open(venster), melding(tekst, ms), klank(), vrij() = mag de knop nu, knop, vak: het vakje
   * bij de snelheid }
   */
  constructor(M, op) {
    this.op = op;
    garagesVast(M.terrein);
    this.beeld = new Garagebeeld(M);
    this.venster = new Dorpsvenster(op.open);
    this.venster.d.id = 'garage';
  }
  /** v = waar je in zit, of niets */
  tik(v) {
    const { op } = this,
      stuk = !!v && (v.schade || 0) > STUK;
    if (op.vak.hidden === stuk) op.vak.hidden = !stuk;
    if (stuk) {
      const n = procent(v.schade);
      if (n !== this.n) op.vak.firstElementChild.textContent = this.n = n;
      op.vak.classList.toggle('laag', n < 40);
    }
    const g = stuk && op.vrij() ? garageBij(v) : null;
    this.v = g ? v : null;
    if (op.knop.hidden !== !g) op.knop.hidden = !g;
    if (g && this.was !== g) op.melding(t('Hier maken ze je voertuig. Kies Repareren voor de prijs.'), 3500);
    this.was = g;
  }
  /** de knop of de toets E; geeft of er iets gebeurde */
  doe() {
    const { v, op } = this;
    if (!v || op.knop.hidden || !op.vrij()) return false;
    this.offerte(v);
    return true;
  }
  prijs(v) {
    return this.op.PR.sandbox ? 0 : reparatie(welk(v), v.schade || 0);
  }
  offerte(v) {
    const { PR } = this.op,
      naam = welk(v),
      kost = this.prijs(v),
      kan = PR.geld >= kost,
      n = procent(v.schade),
      d = this.venster.toon(
        t(VOERTUIGEN[naam]?.naam || NAAM[naam] || (v.bak ? 'Vrachtwagen' : 'Voertuig')) + ' ' + t('repareren'),
      ),
      stand = tekst(d, 'div', null, 'conditie');
    tekst(stand, 'span', t('Nu'));
    tekst(tekst(stand, 'u'), 'i').style.width = n + '%';
    tekst(stand, 'b', n + '%');
    tekst(stand, 'span', t('Straks'));
    tekst(tekst(stand, 'u'), 'i').style.width = '100%';
    tekst(stand, 'b', '100%');
    tekst(d, 'p', kost ? t('Dit kost {0}.', bedrag(kost)) : t('Dit is gratis.'), 'prijs');
    if (!PR.sandbox)
      tekst(
        d,
        'p',
        kan
          ? t('Je hebt {0} en houdt {1} over.', bedrag(PR.geld), bedrag(PR.geld - kost))
          : t(
              'Je hebt {0}. Je komt {1} tekort. Hij rijdt nog, dus verdien eerst wat bij.',
              bedrag(PR.geld),
              bedrag(kost - PR.geld),
            ),
      );
    const rij = tekst(d, 'div', null, 'knoppen'),
      ja = tekst(rij, 'button', kost ? t('Betaal {0}', bedrag(kost)) : t('Repareren'), 'ja');
    ja.disabled = !kan;
    ja.onclick = () => {
      this.venster.d.close();
      this.betaal(v, kost);
    };
    tekst(rij, 'button', t('Niet nu'), 'licht').onclick = () => this.venster.d.close();
  }
  betaal(v, kost) {
    const { op } = this;
    // onder het venster kan er iets veranderd zijn: alleen wat je zag, en alleen als het nog klopt
    if (this.v !== v || this.prijs(v) !== kost || !betaal(op.PR, kost)) return false;
    op.heel(v);
    op.CO.onthoud(v, true);
    op.klank();
    op.melding(
      kost ? t('Gerepareerd voor {0}. Hij is weer als nieuw.', bedrag(kost)) : t('Gerepareerd. Hij is weer als nieuw.'),
      3500,
    );
    return true;
  }
}
/** waar kan dit voertuig heen? Voor in een melding */
export const waarheen = (v) => t(GARAGES.find((g) => maakt(g, v)).naam);
