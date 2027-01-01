// Total loss: het voertuig is weg, jij staat veilig ernaast, en in de shop kun je een nieuwe kopen. Wanneer het zover is, weet
// schade.js.
import { HOUDT, welk } from './conditie.js';
import { Dorpsvenster, tekst } from './dorpsvenster.js';
import { VOERTUIGEN } from './progressie.js';
import { bedrag } from './saldobalk.js';
import { t } from './taal.js';

const KIJK = 1.8, // tellen kijken naar de rook voor het venster komt
  WEG = 160; // zo ver weg ruimt iemand het wrak op

export class Crash {
  /**
   * op = { PR, CO: conditie, SD: schadebeeld, open(venster), eruit(v) = zet je veilig naast het wrak, klap(v), winkel(soort), bouwen(),
   * vrij() = mag het venster nu, klaar() = venster dicht }
   */
  constructor(op) {
    this.op = op;
    this.venster = new Dorpsvenster(op.open);
    this.venster.d.id = 'crash';
    this.venster.d.addEventListener('close', () => op.klaar());
  }
  /** v = waar je in zit, x en z = waar je bent; elk beeld, voordat er iets beweegt */
  tik(dt, v, x, z) {
    const { wrak } = this;
    if (wrak && v === wrak) this.wrak = null;
    else if (wrak && Math.hypot(wrak.x - x, wrak.z - z) > WEG && !wrak.hangt) {
      wrak.toon(false);
      this.op.SD.geruimd(wrak);
      this.wrak = null;
    }
    // pas hierna: nu zit je er nog in, en dan zou hij meteen vergeten worden
    if (v?.total) this.total(v);
    if (this.wacht > 0 && this.op.vrij()) {
      this.wacht -= dt;
      if (this.wacht <= 0) this.toon();
    }
  }
  total(v) {
    const { op } = this,
      naam = welk(v);
    v.total = false;
    // een wagen van een ander is niet van jou om te verliezen; hij haalt het nog net
    if (!HOUDT.includes(naam)) {
      v.schade = Math.min(v.schade, 0.99);
      return;
    }
    // eerst het kasboek, dan pas de rest: opnieuw laden helpt niet
    op.PR.verlies(naam);
    op.CO.vergeet(v);
    op.klap(v);
    op.eruit(v);
    op.SD.crash(v);
    this.naam = naam;
    this.wrak = v;
    this.wacht = KIJK;
  }
  toon() {
    const { op, naam } = this,
      zelf = naam.startsWith('bak_'), // die koop je niet, die bouw je
      { naam: heet, prijs } = VOERTUIGEN[zelf ? 'vrachtwagen' : naam],
      d = this.venster.toon(t('Total loss')),
      { PR } = op;
    tekst(d, 'p', t('Met jou gaat het goed. Je voertuig is niet meer te maken: {0}.', t(heet)), 'prijs');
    tekst(
      d,
      'p',
      PR.sandbox
        ? t('In Sandbox staat er meteen een nieuwe voor je klaar.')
        : zelf
          ? t('Een nieuwe bouw je zelf in de wagenbouw.')
          : t('Een nieuwe kost {0}. Je hebt {1}.', bedrag(prijs), bedrag(PR.geld)),
    );
    if (naam === 'trekker' && !PR.sandbox)
      tekst(d, 'p', t('Trekkers die je had vrijgespeeld, krijg je er dan weer bij.'));
    const rij = tekst(d, 'div', null, 'knoppen');
    if (!PR.sandbox)
      tekst(rij, 'button', zelf ? t('Naar de wagenbouw') : t('Naar de shop'), 'ja').onclick = () => {
        this.venster.d.close();
        zelf ? op.bouwen() : op.winkel(naam);
      };
    tekst(rij, 'button', t('Verder lopen'), PR.sandbox ? 'ja' : 'licht').onclick = () => this.venster.d.close();
  }
}
