// Alleen voor deze kamer. Zet tekst als tekst op het scherm en bewaar niets op schijf.
import { KLEUREN } from './samen.js';
import { t } from './taal.js';
import { Dorpsvenster, tekst, zoek } from './dorpsvenster.js';
export class Groepschat extends Dorpsvenster {
  constructor(spel, naam, open) {
    super(open);
    Object.assign(this, { spel, naam });
    this.d.id = 'groepschat';
    this.knop = zoek('#k_chat');
    this.knop.onclick = () => {
      if (!this.spel()?.aan || this.d.open) return;
      const d = this.toon(t('Groepschat'));
      this.nieuw(false);
      this.scores = tekst(d, 'p', null, 'saldi');
      d.append(this.log);
      const f = tekst(d, 'form'),
        invoer = (this.invoer = tekst(f, 'input'));
      invoer.maxLength = 300;
      invoer.required = true;
      invoer.placeholder = t('Typ een bericht');
      invoer.setAttribute('aria-label', t('Bericht'));
      tekst(f, 'button', t('Verstuur'), 'keus');
      f.onsubmit = (e) => {
        e.preventDefault();
        const s = this.spel(),
          zin = invoer.value.trim();
        if (s?.lijn.stuurChat(zin)) {
          this.ontvang(s.id, zin);
          invoer.value = '';
          invoer.focus();
        }
      };
      this.bij();
      this.log.scrollTop = this.log.scrollHeight;
      invoer.focus();
    };
    this.log = document.createElement('div');
    this.log.setAttribute('role', 'log');
    this.log.setAttribute('aria-live', 'polite');
    for (const soort of ['keydown', 'keyup']) this.d.addEventListener(soort, (e) => e.stopPropagation());
  }
  bij() {
    const s = this.spel(),
      // met alleen robots heeft de kamer geen code
      code = s?.aan ? s.code || 'dorp' : null;
    if (code !== this.code) {
      this.code = code;
      this.log.replaceChildren();
      if (this.invoer) this.invoer.value = '';
      this.nieuw(false);
      if (this.d.open) this.d.close();
    }
    this.knop.hidden = !code;
    if (code && this.d.open)
      this.scores.textContent = s.spelers
        .map((p) => this.naam(p.id) + ' ' + (!p.saldo ? '—' : p.saldo.sandbox ? t('Sandbox') : '€' + p.saldo.geld))
        .join(' · ');
  }
  ontvang(id, zin) {
    this.bij();
    if (!this.code) return;
    const p = tekst(this.log, 'p');
    tekst(p, 'b', this.naam(id) + ' · ').style.setProperty('--k', KLEUREN[id][1]);
    p.append(zin);
    while (this.log.children.length > 100) this.log.firstChild.remove();
    this.log.scrollTop = this.log.scrollHeight;
    if (!this.d.open) this.nieuw(true);
  }
  /** een stip op de knop als er iets gezegd is dat je nog niet las */
  nieuw(is) {
    this.knop.classList.toggle('nieuw', is);
    this.knop.setAttribute('aria-label', t(is ? 'Groepschat, nieuw bericht' : 'Groepschat'));
  }
}
