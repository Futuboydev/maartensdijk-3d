// Altijd bovenaan: jouw saldo, en daarnaast dat van alle andere spelers. Wie voor staat heeft een kroontje.
import { t, bijTaal, huidig } from './taal.js';
import { tekst, zoek } from './dorpsvenster.js';

const KROON = '<svg viewBox="0 0 24 18" aria-hidden="true"><path d="M2 16L1 4l6 5 5-8 5 8 6-5-1 12z"/></svg>',
  ROBOT =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500v4M5 6h14a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a2 2 0 0 1 2-2z"/><path class="oog" d="M8.500 11v2.500M15.500 11v2.500"/></svg>',
  TOON = 1700; // zo lang zie je wat er net bij kwam of af ging

export const bedrag = (n) => '€' + n.toLocaleString(huidig() === 'nl' ? 'nl-NL' : 'en-GB');
/** op een smal scherm past een groot bedrag niet: dan in duizenden */
const smal = matchMedia('(max-width: 760px)'),
  kort = (n) =>
    n < 10000
      ? bedrag(n)
      : '€' +
        (n / 1000).toLocaleString(huidig() === 'nl' ? 'nl-NL' : 'en-GB', { maximumFractionDigits: n < 1e5 ? 1 : 0 }) +
        'k';

export class Saldobalk {
  /** spelers() = [{ id, naam, kleur, robot, saldo: { geld, sandbox } }], jij eerst; open() = als je erop klikt */
  constructor({ spelers, open }) {
    this.spelers = spelers;
    this.el = zoek('#saldi');
    this.el.onclick = open;
    this.L = new Map(); // nummer -> zijn vakje
    // wat eronder staat schuift mee als de balk op een smal scherm twee rijen hoog wordt
    new ResizeObserver(() =>
      document.documentElement.style.setProperty('--saldi', this.el.offsetHeight + 'px'),
    ).observe(this.el);
    smal.addEventListener('change', () => (this.vorig = null));
    bijTaal(() => {
      this.vorig = null;
      this.bij();
    });
  }
  vak(p) {
    const el = document.createElement('span');
    el.className = 'speler';
    el.dataset.id = p.id;
    el.style.setProperty('--k', p.kleur);
    const stip = tekst(el, 'i', null, 'stip');
    if (p.robot) stip.innerHTML = ROBOT;
    const v = { el, naam: tekst(el, 'b'), geld: tekst(el, 'span', null, 'geld'), robot: p.robot };
    el.insertAdjacentHTML('beforeend', KROON);
    return v;
  }
  bij() {
    const S = this.spelers(),
      rijk = S.filter((p) => p.saldo && !p.saldo.sandbox).sort((a, b) => b.saldo.geld - a.saldo.geld),
      voor = rijk.length > 1 && rijk[0].saldo.geld > rijk[1].saldo.geld ? rijk[0].id : null,
      nu = JSON.stringify([S.map((p) => [p.id, p.naam, p.roepnaam, p.robot, p.saldo?.geld, p.saldo?.sandbox]), voor]);
    if (nu === this.vorig) return;
    this.vorig = nu;
    const over = new Map(this.L);
    S.forEach((p, i) => {
      let v = this.L.get(p.id);
      if (v && v.robot !== p.robot) {
        v.el.remove();
        v = null;
      }
      if (!v) this.L.set(p.id, (v = this.vak(p)));
      over.delete(p.id);
      if (this.el.children[i] !== v.el) this.el.insertBefore(v.el, this.el.children[i] || null);
      v.el.classList.toggle('jij', !i);
      v.el.classList.toggle('voor', p.id === voor);
      v.naam.textContent = p.roepnaam || (i ? t(p.naam) : t('Jij'));
      const { geld, sandbox } = p.saldo || {};
      v.geld.textContent = !p.saldo ? '…' : sandbox ? t('Sandbox') : (smal.matches ? kort : bedrag)(geld);
      if (v.was !== undefined && geld !== v.was && !sandbox) this.verschil(v, geld - v.was);
      v.was = sandbox ? undefined : geld;
    });
    for (const [id, v] of over) {
      v.el.remove();
      this.L.delete(id);
    }
    this.el.dataset.n = S.length;
    this.el.setAttribute(
      'aria-label',
      t('Saldo van alle spelers') +
        ': ' +
        S.map(
          (p, i) =>
            (p.roepnaam || (i ? t(p.naam) : t('Jij'))) +
            ' ' +
            (!p.saldo ? '…' : p.saldo.sandbox ? t('Sandbox') : bedrag(p.saldo.geld)),
        ).join(', '),
    );
  }
  /** even laten zien wat iemand verdiende of uitgaf */
  verschil(v, n) {
    v.el.querySelector('.verschil')?.remove();
    const q = tekst(v.el, 'em', (n > 0 ? '+' : '−') + bedrag(Math.abs(n)), 'verschil ' + (n > 0 ? 'erbij' : 'eraf'));
    setTimeout(() => q.remove(), TOON);
  }
}
