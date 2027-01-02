// Het tabblad Beleggen in Munda: de tien koersen, een grafiek per bedrijf, kopen en verkopen, en wat je ermee verdiende. Het kasboek
// (progressie.js) beslist of iets kan; de koersen komen uit beurs.js.
import {
  BEDRIJVEN,
  beurswaarde,
  DAG,
  klokgoed,
  koers,
  koopprijs,
  MEEST,
  opbrengst,
  reeks,
  TIK,
  tikNu,
  uitkeringen,
} from './beurs.js';
import { NIEUWS } from './beursnieuws.js';
import { huidig, t } from './taal.js';

const SPAN = {
    uur: [60, () => t('Uur')],
    dag: [DAG, () => t('Dag')],
    week: [7 * DAG, () => t('Week')],
    maand: [30 * DAG, () => t('Maand')],
  },
  AANTAL = 121, // punten in de grafiek
  HOOG = 190,
  VERS = 15000,
  SVG = 'http://www.w3.org/2000/svg',
  taal = () => (huidig() === 'en' ? 'en-GB' : 'nl-NL'),
  maak = (soort, ouder, klas, tekst) => {
    const el = document.createElement(soort);
    if (klas) el.className = klas;
    if (tekst != null) el.textContent = tekst;
    ouder?.append(el);
    return el;
  },
  vorm = (soort, ouder, eigen) => {
    const el = document.createElementNS(SVG, soort);
    for (const [k, v] of Object.entries(eigen)) el.setAttribute(k, v);
    ouder.append(el);
    return el;
  },
  lijn = (punten) => 'M' + punten.map((p) => p.map((q) => q.toFixed(1)).join(' ')).join('L'),
  prijs = (cent) => '€' + (cent / 100).toLocaleString(taal(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  euro = (n) => (n < 0 ? '-€' : '€') + Math.abs(n).toLocaleString(taal()),
  metPlus = (n) => (n > 0 ? '+' : '') + euro(n),
  toen = (tik, lang) =>
    new Date(tik * TIK).toLocaleString(
      taal(),
      lang > 2 * DAG ? { day: 'numeric', month: 'short' } : { hour: '2-digit', minute: '2-digit' },
    ),
  // een ronde stap, zodat er twee tot vijf lijnen staan
  stapje = (ruimte) => {
    const macht = 10 ** Math.floor(Math.log10(ruimte / 3));
    return macht * [1, 2, 5, 10].find((n) => ruimte / (n * macht) <= 5);
  };

export class Beursscherm {
  /** ouder = waar het in komt, op = { gekocht() = het saldo is anders, zeg(tekst), titel(naam of niets) } */
  constructor(kas, ouder, op) {
    Object.assign(this, { kas, op });
    this.el = maak('section', ouder);
    this.el.id = 'beurs';
    this.el.hidden = true;
    this.id = null; // welk bedrijf je groot ziet
    this.span = 'dag';
    this.n = 1;
  }
  get tik() {
    return Math.max(tikNu(), this.kas.staat.beurs.tot);
  }
  toon() {
    this.el.hidden = false;
    const erbij = this.kas.dividend();
    this.ververs();
    if (erbij) {
      this.op.zeg(t('Je kreeg {0} dividend.', euro(erbij)));
      this.op.gekocht();
    }
    clearInterval(this.klok);
    this.klok = setInterval(() => {
      // niet onder je vinger vandaan tekenen
      if (this.el.isConnected && !this.el.hidden && !document.hidden && !this.wijst) this.toon();
    }, VERS);
  }
  weg() {
    clearInterval(this.klok);
    this.el.hidden = true;
    this.id = null;
    this.wijst = false;
  }
  /** terug naar de lijst; geeft of er iets te sluiten was */
  terug() {
    if (!this.id) return false;
    const { id } = this;
    this.kies(null);
    this.el.querySelector(`[data-bedrijf=${id}]`)?.focus();
    return true;
  }
  kies(id) {
    this.id = id;
    this.n = 1;
    this.wijst = false;
    this.op.zeg('');
    this.ververs();
    this.el.closest('dialog').scrollTop = 0;
  }
  ververs() {
    const focus = this.el.contains(document.activeElement) && document.activeElement.dataset.f,
      open = [...this.el.querySelectorAll('details[open]')].map((d) => d.dataset.f);
    this.op.titel(this.id && t(BEDRIJVEN[this.id].naam));
    this.el.replaceChildren();
    if (!klokgoed(this.kas.staat.beurs, tikNu()))
      maak('p', this.el, 'let', t('De klok van je apparaat loopt terug. De beurs staat even stil.'));
    if (this.id) this.groot(this.id);
    else this.lijst();
    for (const d of this.el.querySelectorAll('details')) d.open = open.includes(d.dataset.f);
    if (focus) this.el.querySelector(`[data-f="${focus}"]`)?.focus();
  }
  cijfers(L) {
    const d = maak('dl', this.el, 'cijfers');
    for (const [naam, wat, uitleg] of L) {
      const r = maak('div', d);
      maak('dt', r, null, naam);
      maak('dd', r, null, wat);
      if (uitleg) maak('dd', r, 'klein', uitleg);
    }
  }
  /** hoeveel hij in deze tijd steeg of daalde: teken, pijl en kleur zeggen hetzelfde */
  verschil(ouder, id, lang) {
    const nu = koers(id, this.tik),
      was = koers(id, this.tik - lang),
      p = (nu / was - 1) * 100,
      stil = Math.abs(p) < 0.05,
      tekst = Math.abs(p).toLocaleString(taal(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%',
      el = maak('span', ouder, 'verschil ' + (stil ? 'gelijk' : p > 0 ? 'op' : 'neer'));
    maak('i', el, null, stil ? '=' : p > 0 ? '▲' : '▼').ariaHidden = true;
    el.append((stil ? '' : p > 0 ? '+' : '-') + tekst);
    return el;
  }
  lijst() {
    const { kas, el, tik } = this,
      B = kas.staat.beurs,
      waarde = beurswaarde(B, tik),
      inleg = Object.values(B.bezit).reduce((s, b) => s + b.inleg, 0);
    this.cijfers([
      [t('Je aandelen'), euro(waarde)],
      [t('Winst nu'), metPlus(waarde - inleg)],
      [t('Winst uit verkoop'), metPlus(B.winst)],
      [t('Dividend'), euro(B.dividend)],
    ]);
    const rij = maak('div', el, 'koersen');
    for (const [id, b] of Object.entries(BEDRIJVEN)) {
      const k = maak('button', rij, 'koers'),
        naam = maak('span', k, 'wie'),
        eigen = B.bezit[id]?.n;
      k.dataset.bedrijf = k.dataset.f = id;
      k.onclick = () => {
        this.kies(id);
        el.querySelector('.spans button[aria-pressed=true]').focus();
      };
      maak('b', naam, null, t(b.naam));
      maak('small', naam, null, eigen ? t('{0} van jou', eigen) : t(b.tak));
      const R = reeks(id, tik - DAG, tik, 49).map((q) => q.cent),
        [laag, hoog] = [Math.min(...R), Math.max(...R)],
        g = vorm('svg', k, { viewBox: '0 0 84 30', 'aria-hidden': 'true' });
      vorm('path', g, { d: lijn(R.map((c, i) => [2 + (i / 48) * 80, 27 - ((c - laag) / (hoog - laag || 1)) * 24])) });
      const geld = maak('span', k, 'geld');
      maak('b', geld, null, prijs(R.at(-1)));
      this.verschil(geld, id, DAG);
    }
    this.boek();
    maak(
      'p',
      el,
      'uitleg',
      t(
        'Beleggen is een spel. De koersen zijn verzonnen en gaan niet over echte bedrijven. Werk in het dorp steunt een koers, brand en schade drukken hem. Na een dag is dat weg.',
      ),
    );
  }
  /** wat je deed en wat je kreeg */
  boek() {
    const { log } = this.kas.staat.beurs;
    if (!log.length) return;
    const d = maak('details', this.el);
    d.dataset.f = 'boek';
    maak('summary', d, null, t('Wat je deed'));
    const WAT = {
      koop: (n) => t('{0} gekocht', n),
      verkoop: (n) => t('{0} verkocht', n),
      dividend: (n) => t('dividend over {0}', n),
    };
    this.tabel(
      d,
      [t('Wanneer'), t('Bedrijf'), t('Wat'), t('Geld')],
      [...log].reverse().map(([tik, wat, id, n, geld]) => [
        new Date(tik * TIK).toLocaleString(taal(), {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        t(BEDRIJVEN[id].naam),
        WAT[wat](n),
        metPlus(wat === 'koop' ? -geld : geld),
      ]),
    );
  }
  tabel(ouder, kop, rijen) {
    const T = maak('table', maak('div', ouder, 'tabel')),
      h = maak('tr', maak('thead', T)),
      b = maak('tbody', T);
    for (const k of kop) maak('th', h, null, k).scope = 'col';
    for (const r of rijen) {
      const tr = maak('tr', b);
      for (const c of r) maak('td', tr, null, c);
    }
  }
  groot(id) {
    const { kas, el, tik } = this,
      B = kas.staat.beurs,
      { tak } = BEDRIJVEN[id],
      b = B.bezit[id],
      [lang] = SPAN[this.span];
    const kop = maak('div', el, 'koerskop');
    maak('b', kop, null, prijs(koers(id, tik)));
    this.verschil(kop, id, lang);
    maak('small', kop, null, t(tak));
    const rij = maak('div', el, 'spans');
    for (const [k, [, naam]] of Object.entries(SPAN)) {
      const q = maak('button', rij, null, naam());
      q.dataset.f = 'span' + k;
      q.setAttribute('aria-pressed', this.span === k);
      q.onclick = () => {
        this.span = k;
        this.ververs();
      };
    }
    this.nieuws(id);
    this.grafiek(id, lang);
    const waarde = b ? opbrengst(id, b.n, tik) : 0,
      volgende = uitkeringen(id, tik - 7 * DAG, tik);
    this.cijfers([
      [t('Van jou'), t('{0} aandelen', b?.n || 0), b && t('kostten {0}', euro(b.inleg))],
      [t('Nu waard'), euro(waarde), b && metPlus(waarde - b.inleg)],
      [
        t('Dividend, laatste 7 dagen'),
        prijs(volgende.reduce((s, u) => s + u.cent, 0)),
        t('{0} keer, per aandeel', volgende.length),
      ],
    ]);
    this.handel(id);
    this.boek();
    maak(
      'p',
      el,
      'uitleg',
      t(
        'Dividend komt een keer per dag, maar niet altijd. De koers zakt dan even zoveel als je krijgt. Bij kopen en verkopen gaat er 1% af.',
      ),
    );
  }
  /** wat er in het dorp gebeurde en wat dat met de koers doet */
  nieuws(id) {
    const { werk, schade } = NIEUWS.stand(id, this.tik),
      deel = (n) => n.toLocaleString(taal(), { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }),
      zeg = (klas, tekst) => maak('p', this.el, 'nieuws ' + klas, tekst);
    if (schade > 0.0005)
      zeg(
        'neer',
        t(
          'Brand of schade drukt de koers met {0}. Kopen kan alleen tegen de prijs zonder schade.',
          deel(1 - Math.exp(-schade)),
        ),
      );
    if (werk > 0.0005) zeg('op', t('Hard werken steunt de koers met {0}.', deel(Math.exp(werk) - 1)));
  }
  handel(id) {
    const { kas, tik } = this,
      van = kas.staat.beurs.bezit[id]?.n || 0,
      vak = maak('div', this.el, 'handel'),
      aantal = maak('div', vak, 'aantal'),
      minder = maak('button', aantal, null, '−'),
      veld = maak('input', aantal),
      meer = maak('button', aantal, null, '+');
    minder.dataset.f = 'minder';
    meer.dataset.f = 'meer';
    minder.setAttribute('aria-label', t('Een minder'));
    meer.setAttribute('aria-label', t('Een meer'));
    Object.assign(veld, { type: 'text', inputMode: 'numeric', maxLength: 3, value: this.n });
    veld.dataset.f = 'aantal';
    veld.setAttribute('aria-label', t('Hoeveel aandelen'));
    const koop = maak('button', null, 'koop'),
      verkoop = maak('button', null, 'verkoop'),
      zet = (n, schrijf = true) => {
        this.n = Math.max(1, Math.min(MEEST, Math.floor(n) || 1));
        if (schrijf) veld.value = this.n;
        const kost = kas.sandbox ? 0 : koopprijs(id, this.n, tik),
          goed = klokgoed(kas.staat.beurs, tikNu());
        koop.textContent = t('Koop voor {0}', euro(kost));
        koop.disabled = !goed || kost > kas.geld || van + this.n > MEEST;
        verkoop.textContent = t('Verkoop voor {0}', euro(kas.sandbox ? 0 : opbrengst(id, this.n, tik)));
        verkoop.disabled = !goed || this.n > van;
      };
    for (const n of [10, 50]) {
      const q = maak('button', aantal, null, String(n));
      q.dataset.f = 'n' + n;
      q.onclick = () => zet(n);
    }
    if (van) {
      const q = maak('button', aantal, null, t('Alles'));
      q.dataset.f = 'alles';
      q.onclick = () => zet(van);
    }
    minder.onclick = () => zet(this.n - 1);
    meer.onclick = () => zet(this.n + 1);
    veld.oninput = () => zet(+veld.value.replace(/\D/g, ''), false);
    veld.onchange = () => zet(this.n);
    vak.append(koop, verkoop);
    koop.dataset.f = 'koop';
    verkoop.dataset.f = 'verkoop';
    koop.onclick = () => this.doe(id, this.n);
    verkoop.onclick = () => this.doe(id, -this.n);
    zet(this.n);
    if (!kas.sandbox) maak('small', vak, null, t('Je hebt {0}.', euro(kas.geld)));
  }
  doe(id, n) {
    const geld = this.kas.handel(id, n),
      naam = t(BEDRIJVEN[id].naam);
    this.ververs();
    this.op.zeg(
      geld === null
        ? t('Dat lukt niet. Heb je genoeg geld?')
        : n > 0
          ? t('{0} aandelen {1} gekocht voor {2}.', n, naam, euro(-geld))
          : t('{0} aandelen {1} verkocht voor {2}.', -n, naam, euro(geld)),
    );
    if (geld !== null) this.op.gekocht();
  }
  /** een lijn met het verloop; wijs aan of gebruik de pijltjes voor een koers, en eronder staat het als tabel */
  grafiek(id, lang) {
    const { tik, el } = this,
      R = reeks(id, tik - lang, tik, Math.min(AANTAL, lang + 1)),
      U = uitkeringen(id, tik - lang, tik),
      vak = maak('div', el, 'grafiek'),
      breed = Math.max(240, vak.clientWidth || 460),
      [L, r, boven, onder] = [6, 54, 12, 24],
      c = R.map((q) => q.cent),
      [laag, hoog] = [Math.min(...c), Math.max(...c)],
      rand = Math.max((hoog - laag) * 0.08, 2),
      x = (n) => L + ((n - (tik - lang)) / lang) * (breed - L - r),
      y = (n) => boven + (1 - (n - laag + rand) / (hoog - laag + 2 * rand)) * (HOOG - boven - onder),
      g = vorm('svg', vak, { viewBox: `0 0 ${breed} ${HOOG}`, width: breed, height: HOOG, role: 'img', tabindex: 0 });
    g.dataset.f = 'grafiek';
    g.setAttribute(
      'aria-label',
      t(
        'Koers van {0}: van {1} naar {2}, laagst {3}, hoogst {4}.',
        t(BEDRIJVEN[id].naam),
        prijs(c[0]),
        prijs(c.at(-1)),
        prijs(laag),
        prijs(hoog),
      ),
    );
    const stap = stapje(hoog - laag + 2 * rand);
    for (let n = Math.ceil((laag - rand) / stap) * stap; n <= hoog + rand; n += stap) {
      vorm('line', g, { x1: L, x2: breed - r, y1: y(n), y2: y(n), class: 'rooster' });
      vorm('text', g, { x: breed - r + 6, y: y(n) + 4 }).textContent = prijs(n);
    }
    [0, 0.5, 1].forEach((d, i) => {
      const n = tik - lang * (1 - d);
      vorm('text', g, { x: x(n), y: HOOG - 6, 'text-anchor': ['start', 'middle', 'end'][i] }).textContent = toen(
        n,
        lang,
      );
    });
    vorm('path', g, { d: lijn(R.map((q) => [x(q.tik), y(q.cent)])), class: 'verloop' });
    // op de lijn zelf, dus tussen de twee punten waar het tussen valt
    const op = (n) => {
      const i = Math.min(R.length - 2, Math.max(0, Math.floor(((n - R[0].tik) / lang) * (R.length - 1)))),
        d = (n - R[i].tik) / (R[i + 1].tik - R[i].tik);
      return R[i].cent + (R[i + 1].cent - R[i].cent) * d;
    };
    for (const u of U) vorm('circle', g, { cx: x(u.tik), cy: y(op(u.tik)), r: 4.5, class: 'uitkering' });
    if (U.length) {
      const uit = maak('p', vak, 'sleutel');
      maak('i', uit).ariaHidden = true;
      uit.append(t('dividend uitgekeerd'));
    }
    const wijs = vorm('g', g, { class: 'wijs', visibility: 'hidden' }),
      haar = vorm('line', wijs, { y1: boven, y2: HOOG - onder }),
      stip = vorm('circle', wijs, { r: 4.5 }),
      bord = maak('div', vak, 'koerstip');
    bord.hidden = true;
    let nu = R.length - 1;
    const toon = (i) => {
        nu = Math.max(0, Math.min(R.length - 1, i));
        const q = R[nu],
          X = x(q.tik),
          u = U.find((w) => Math.abs(w.tik - q.tik) <= lang / (R.length - 1) / 2);
        wijs.setAttribute('visibility', 'visible');
        haar.setAttribute('x1', X);
        haar.setAttribute('x2', X);
        stip.setAttribute('cx', X);
        stip.setAttribute('cy', y(q.cent));
        bord.hidden = false;
        bord.replaceChildren();
        maak('b', bord, null, prijs(q.cent));
        maak(
          'span',
          bord,
          null,
          new Date(q.tik * TIK).toLocaleString(taal(), {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }),
        );
        if (u) maak('span', bord, null, t('{0} dividend', prijs(u.cent)));
        bord.style.left = Math.max(0, Math.min(breed - bord.offsetWidth, X - bord.offsetWidth / 2)) + 'px';
        this.wijst = true;
      },
      weg = () => {
        wijs.setAttribute('visibility', 'hidden');
        bord.hidden = true;
        this.wijst = false;
      };
    g.onpointermove = g.onpointerdown = (e) => {
      const k = g.getBoundingClientRect();
      toon(Math.round((((e.clientX - k.left) / k.width) * breed - L) / ((breed - L - r) / (R.length - 1))));
    };
    g.onpointerleave = g.onpointercancel = weg;
    g.onblur = weg;
    g.onkeydown = (e) => {
      const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      toon(this.wijst ? nu + d * (e.shiftKey ? 10 : 1) : nu);
    };
    const d = maak('details', el);
    d.dataset.f = 'tabel';
    maak('summary', d, null, t('Koersen als tabel'));
    const n = 12;
    this.tabel(
      d,
      [t('Wanneer'), t('Koers')],
      Array.from({ length: n + 1 }, (_, i) => Math.round(tik - (lang * i) / n)).map((q) => [
        new Date(q * TIK).toLocaleString(taal(), {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        prijs(koers(id, q)),
      ]),
    );
  }
}
