// Het tabblad Bank in Munda: wat je schuldig bent, geld lenen en aflossen. En de bode, die elke speldag de termijn int en vertelt wat
// er gebeurde. Wat mag en wat het kost beslist bank.js.
import { BEDRIJVEN } from './beurs.js';
import { GEDULD, LOOPTIJD, plan, RENTE, termijn } from './bank.js';
import { VASTGOED, VOERTUIGEN } from './progressie.js';
import { bedrag } from './saldobalk.js';
import { t } from './taal.js';

const maak = (soort, ouder, klas, tekst) => {
    const el = document.createElement(soort);
    if (klas) el.className = klas;
    if (tekst != null) el.textContent = tekst;
    ouder?.append(el);
    return el;
  },
  procent = (r) => Math.round(r * 100) + '%',
  naam = (q) => (q.pand ? t('Hypotheek: {0}', t(VASTGOED[q.pand].naam)) : t('Lening'));

export class Bankscherm {
  /** op = { gekocht() = het saldo is anders, zeg(tekst) } */
  constructor(kas, ouder, op) {
    Object.assign(this, { kas, op });
    this.el = maak('section', ouder);
    this.el.id = 'bank';
    this.el.hidden = true;
  }
  toon() {
    this.el.hidden = false;
    this.ververs();
  }
  weg() {
    this.el.hidden = true;
  }
  ververs() {
    const { kas, el } = this,
      { bank } = kas;
    el.replaceChildren();
    if (kas.sandbox) return void maak('p', el, null, t('In Sandbox is alles gratis. Je hoeft niets te lenen.'));
    const d = maak('dl', el, 'cijfers');
    for (const [wat, som] of [
      [t('Je schuld'), bank.schuld],
      [t('Per speldag'), bank.lasten],
      [t('Nu te leen'), bank.ruimte],
    ]) {
      const r = maak('div', d);
      maak('dt', r, null, wat);
      maak('dd', r, null, bedrag(som));
    }
    for (const q of bank.B.lening) this.lening(q);
    this.nieuw();
    maak(
      'p',
      el,
      'uitleg',
      t(
        'Een speldag telt hier als een maand en duurt een kwartier spelen. Betaal je {0} keer niet, dan verkoopt de bank je bezit. Is dat niet genoeg, dan ben je failliet en begin je opnieuw.',
        GEDULD,
      ),
    );
  }
  lening(q) {
    const { kas, op } = this,
      vak = maak('div', this.el, 'lening'),
      tekst = maak('div', vak),
      { n } = plan(q);
    maak('b', tekst, null, naam(q));
    maak(
      'span',
      tekst,
      null,
      t('Nog {0}, {1} per speldag, {2} keer.', bedrag(q.rest), bedrag(Math.min(q.per, q.rest)), n),
    );
    if (q.achter) maak('span', tekst, 'let', t('Je loopt achter: er staat {0} open.', bedrag(q.open)));
    const k = maak('button', vak, null, t('Los af voor {0}', bedrag(q.rest)));
    k.dataset.doe = 'losaf';
    k.disabled = kas.geld < q.rest;
    k.onclick = () => {
      if (!kas.bank.losAf(q)) return;
      this.ververs();
      op.zeg(t('Afgelost! Je hebt nu geen schuld meer voor: {0}.', naam(q)));
      op.gekocht();
    };
  }
  nieuw() {
    const { kas, op, el } = this,
      { bank } = kas,
      { ruimte } = bank;
    if (bank.straf) return maak('p', el, null, t('Je was failliet. Over {0} speldagen kun je weer lenen.', bank.straf));
    if (bank.B.lening.some((q) => q.achter))
      return maak('p', el, null, t('Je loopt achter met betalen. Eerst dat, dan pas weer lenen.'));
    if (!ruimte)
      return maak('p', el, null, t('Je hebt al een lening. Los die eerst af, dan kun je daarna meer lenen.'));
    const vak = maak('div', el, 'leen'),
      [n] = LOOPTIJD.lening,
      label = maak('label', vak, null, t('Hoeveel wil je lenen?')),
      schuif = maak('input', label),
      som = maak('b', vak),
      uitleg = maak('span', vak),
      k = maak('button', vak, null, t('Leen dit bedrag'));
    Object.assign(schuif, { type: 'range', min: 10, max: ruimte, step: 10 });
    schuif.value = Math.min(ruimte, 100);
    k.dataset.doe = 'leen';
    const zet = () => {
      const per = termijn('lening', +schuif.value, n),
        { som: alles, n: keer } = plan({ soort: 'lening', rest: +schuif.value, per });
      som.textContent = bedrag(+schuif.value);
      uitleg.textContent = t(
        '{0} per speldag, {1} keer. Samen {2}, met {3} rente per jaar.',
        ...[bedrag(per), keer, bedrag(alles), procent(RENTE.lening)],
      );
    };
    schuif.oninput = zet;
    zet();
    k.onclick = () => {
      const euro = +schuif.value;
      if (!bank.leen(euro)) return;
      this.ververs();
      op.zeg(t('Je hebt {0} geleend. Morgen betaal je de eerste termijn.', bedrag(euro)));
      op.gekocht();
    };
    maak('p', el, null, t('Een huis kopen? Kies het pand bij Huizen, daar kun je een hypotheek nemen.'));
  }
}

const WAT = {
  pand: (id) => t(VASTGOED[id].naam),
  voertuig: (id) => t(VOERTUIGEN[id].naam),
  aandeel: (id) => t('aandelen {0}', t(BEDRIJVEN[id].naam)),
};
export class Bankbode {
  /** op = { melding, gekocht() = het saldo is anders, veranderd() = er is bezit weg, open(dialog), opnieuw() = het spel begint opnieuw } */
  constructor(kas, op) {
    Object.assign(this, { kas, op });
  }
  /** dag = de speldag van nu */
  tik(dag) {
    const { kas, op } = this;
    if (this.uit || !dag || kas.staat.bank.dag === dag) return;
    const L = kas.bank.dag(dag);
    if (!L.length) return;
    const zin = [];
    for (const [wat, x] of L) {
      if (wat === 'betaald') zin.push(t('Bank: {0} betaald.', bedrag(x)));
      else if (wat === 'klaar') zin.push(t('{0} is helemaal afgelost!', naam(x)));
      else if (wat === 'tekort')
        zin.push(
          x === 1
            ? t('Je kon de bank niet betalen. Lukt het morgen weer niet, dan verkoopt de bank je bezit.')
            : t('Je kon de bank niet betalen. Verdien geld, je hebt nog {0} dagen.', x),
        );
      else if (wat === 'verkocht') zin.push(t('De bank verkocht: {0}.', x.map((w) => WAT[w.soort](w.id)).join(', ')));
      else if (wat === 'failliet') this.failliet();
    }
    op.gekocht();
    if (L.some(([wat]) => wat === 'verkocht')) op.veranderd();
    if (zin.length) op.melding(zin.join(' '), L.length === 1 && L[0][0] === 'betaald' ? 3000 : 8000);
  }
  /** Game over: alles is al gewist, het spel begint opnieuw zodra je verder klikt */
  failliet() {
    this.uit = true;
    const d = maak('dialog', document.body);
    d.id = 'failliet';
    d.setAttribute('aria-labelledby', 'faillietkop');
    maak('h2', d, null, t('Game over')).id = 'faillietkop';
    maak('p', d, null, t('Je bent failliet. Je kon de bank niet betalen, en je bezit was niet genoeg.'));
    maak('p', d, null, t('Je begint opnieuw, zonder geld, voertuigen, panden en schuld. Je kleren mag je houden.'));
    const k = maak('button', d, null, t('Opnieuw beginnen'));
    k.onclick = () => this.op.opnieuw();
    d.addEventListener('cancel', (e) => e.preventDefault());
    document.querySelectorAll('dialog[open]').forEach((q) => q.close());
    this.op.open(d);
  }
}
