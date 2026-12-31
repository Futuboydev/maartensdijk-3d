// De gids die onderweg vertelt: hardop met de stem van je eigen apparaat, en als tekst in beeld. Allebei kun je uitzetten. Er gaan
// geen geluidsbestanden mee; heeft je apparaat geen stem in deze taal, dan blijft de tekst altijd staan.
import { huidig, t } from './taal.js';
import { duur } from './rondvlucht.js';

const spraak = () => window.speechSynthesis;

export class Verteller {
  /** op = { bewaar, geluid() = staat het geluid aan, zacht(aan) = de motor zachter } */
  constructor(vak, op) {
    Object.assign(this, { vak, op });
    const $ = (s) => vak.querySelector(s);
    this.e = { naam: $('h2'), tekst: $('.tekst'), bron: $('.bron'), stem: $('.stem'), onder: $('.onder') };
    this.stemAan = op.bewaar.lees('gidsstem', true);
    this.tekstAan = op.bewaar.lees('gidstekst', true);
    this.e.stem.onclick = () => this.zet('stemAan', 'gidsstem');
    this.e.onder.onclick = () => this.zet('tekstAan', 'gidstekst');
    this.over = 0;
    document.addEventListener('visibilitychange', () => document.hidden && this.stil());
  }
  zet(wat, naam) {
    this[wat] = !this[wat];
    this.op.bewaar.zet(naam, this[wat]);
    if (wat === 'stemAan') this.stemAan && this.halte ? this.zeg(this.halte) : this.stil();
    this.toon();
  }
  /** de stem in de taal van het spel, liefst een die op het apparaat zelf staat */
  get stem() {
    const L = (spraak()?.getVoices() || []).filter((v) =>
      v.lang.toLowerCase().startsWith(huidig() === 'en' ? 'en' : 'nl'),
    );
    return L.find((v) => v.localService) || L[0] || null;
  }
  /** op een telefoon mag geluid pas na een tik: roep dit aan als iemand op Start drukt */
  wek() {
    if (!this.stem || !window.SpeechSynthesisUtterance) return;
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    spraak().speak(u);
  }
  /** begin een verhaal: { naam, tekst, bron }; duur = eventueel zelf hoeveel seconden het duurt */
  vertel(halte) {
    this.stil();
    this.halte = halte;
    this.over = halte.duur ?? duur(t(halte.tekst));
    this.toon();
    if (this.stemAan) this.zeg(halte);
  }
  zeg({ naam, tekst }) {
    const { stem } = this;
    if (!stem || !this.op.geluid() || !window.SpeechSynthesisUtterance) return;
    const u = new SpeechSynthesisUtterance(t(naam) + '. ' + t(tekst));
    u.voice = stem;
    u.lang = stem.lang;
    u.rate = 0.96;
    this.zin = u; // anders ruimt de browser hem op en komt onend nooit
    u.onend = u.onerror = () => {
      if (this.zin !== u) return;
      this.zin = null;
      this.op.zacht(false);
      this.over = Math.min(this.over, 2);
    };
    this.op.zacht(true);
    spraak().cancel();
    spraak().speak(u);
  }
  stil() {
    if (!this.zin) return;
    this.zin = null;
    spraak()?.cancel();
    this.op.zacht(false);
  }
  get bezig() {
    return this.over > 0;
  }
  tik(dt) {
    if (!this.halte) return;
    this.over -= dt;
    // de stem praat soms langzamer dan gedacht, maar wacht niet eeuwig
    if (this.zin && this.over < 0.5 && this.over > -12) return;
    if (this.over < -3) this.weg();
  }
  weg() {
    this.stil();
    this.halte = null;
    this.over = 0;
    this.toon();
  }
  toon() {
    const { vak, e, halte: h } = this,
      kan = !!this.stem,
      lees = this.tekstAan || !kan;
    vak.hidden = !h;
    document.body.classList.toggle('verteld', !!h);
    if (!h) return;
    e.naam.textContent = t(h.naam);
    e.tekst.textContent = t(h.tekst);
    e.tekst.hidden = !lees;
    e.bron.hidden = !lees || !h.bron;
    e.bron.replaceChildren(
      t('Bron') + ': ',
      ...(h.bron || []).flatMap(([naam, href], i) => {
        const a = Object.assign(document.createElement('a'), {
          href,
          target: '_blank',
          rel: 'noopener',
          textContent: naam,
        });
        return i ? [', ', a] : [a];
      }),
    );
    e.stem.parentNode.hidden = !kan;
    e.stem.textContent = t('Stem');
    e.onder.textContent = t('Tekst');
    e.stem.setAttribute('aria-pressed', this.stemAan);
    e.onder.setAttribute('aria-pressed', this.tekstAan);
  }
}
