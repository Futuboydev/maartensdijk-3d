// Het venster van samen spelen: wie er allemaal is, hoeveel robots er meedoen, een kamer maken en meedoen met een code.
import { t, bijTaal } from './taal.js';
import { PLEK, leesCode } from './samen.js';

const $ = (s) => document.querySelector(s),
  zet = (el, tekst) => el.textContent !== tekst && (el.textContent = tekst),
  REDEN = {
    onbekend: 'Deze kamer bestaat niet. Klopt de code?',
    vol: 'Deze kamer is vol.',
    weg: 'De kamer is gesloten of de verbinding is weg.',
    net: 'Verbinden lukt niet. Probeer het opnieuw, of gebruik een ander netwerk.',
  };

export class SamenScherm {
  /** spel = Samenspel, open = venster openen, afst(p) = hoe ver iemand is, naar(p) = erheen, binnen() = je zit in een kamer */
  constructor({ spel, open, afst, naar, binnen }) {
    Object.assign(this, { spel, open, afst, naar, binnen });
    this.d = $('#samen');
    $('#sm_maak').onclick = () => this.doe(() => spel.maak());
    $('#sm_code').oninput = () => ($('#sm_fout').textContent = '');
    $('#sm_vorm').onsubmit = (e) => {
      e.preventDefault();
      const code = leesCode($('#sm_code').value);
      if (code) this.doe(() => spel.kom(code));
      else this.fout(t('Een code heeft zes letters en cijfers.'));
    };
    $('#sm_af').onclick = () => spel.stop();
    $('#sm_weg').onclick = () => {
      spel.stop();
      $('#sm_maak').focus();
    };
    $('#sm_link').onclick = () => this.kopieer();
    this.robots = null; // Robots, zodra het dorp er staat
    for (const [k, n] of [
      ['#sm_min', -1],
      ['#sm_plus', 1],
    ])
      $(k).onclick = () => {
        this.robots.zet(this.robots.aantal + n);
        this.bij();
      };
    bijTaal(() => this.bij());
  }
  /** link waarmee een ander meteen in deze kamer komt */
  get link() {
    return location.origin + location.pathname + '#kamer=' + this.spel.code;
  }
  async kopieer() {
    const k = $('#sm_link');
    try {
      await navigator.clipboard.writeText(this.link);
      zet(k, t('Gekopieerd'));
    } catch {
      getSelection().selectAllChildren($('#sm_kamer'));
    }
    setTimeout(() => zet(k, t('Kopieer link')), 2200);
  }
  fout(tekst) {
    $('#sm_fout').textContent = tekst;
  }
  async doe(iets) {
    this.fout('');
    this.bezig = true;
    this.bij();
    try {
      await iets();
      this.bezig = false;
      this.bij();
      this.binnen();
      if (this.d.open) $('#sm_link').focus();
    } catch (e) {
      this.bezig = false;
      this.bij();
      if (e !== 'gestopt') {
        this.fout(t(REDEN[e] || REDEN.net));
        if (!REDEN[e]) console.error(e);
      }
    }
  }
  toon(code) {
    if (code) $('#sm_code').value = code;
    this.fout('');
    this.open(this.d);
    this.bij(); // na het openen: een dicht venster houdt zijn oude lijst
    if (code) $('#sm_mee').focus();
  }
  /** waarom je eruit ligt */
  eind(reden) {
    this.fout(t(REDEN[reden] || REDEN.weg));
  }
  bij() {
    const { spel, bezig, robots } = this,
      aan = spel.aan && !bezig,
      kamer = aan && !!spel.code,
      L = spel.spelers;
    $('#sm_begin').hidden = kamer || bezig;
    $('#sm_bezig').hidden = !bezig;
    $('#sm_in').hidden = $('#sm_weg').hidden = !kamer;
    // robots horen bij wie de kamer maakte
    const eigen = !!robots && !bezig && (!spel.aan || spel.id === 0);
    $('#sm_robots').hidden = !eigen;
    $('#sm_spelers').hidden = !aan && !eigen;
    $('#sm_chat').hidden = !aan;
    $('#k_samen').dataset.n = aan ? L.length : '';
    if (!this.d.open) return;
    if (eigen) {
      zet($('#sm_n'), String(robots.aantal));
      $('#sm_min').disabled = robots.aantal < 1;
      $('#sm_plus').disabled = robots.aantal >= PLEK - 1;
    }
    if (kamer) zet($('#sm_kamer'), spel.code);
    zet(
      $('#sm_aantal'),
      L.length < 2
        ? kamer
          ? t('Nog niemand. Geef de code of de link door.')
          : ''
        : t('{0} van {1} spelers', L.length, PLEK),
    );
    const lijst = $('#sm_wie');
    // bestaande regels bijwerken in plaats van vervangen, anders raakt een knop zijn focus kwijt
    const over = new Map([...lijst.children].map((li) => [+li.dataset.id, li]));
    for (const p of L) {
      let li = over.get(p.id);
      over.delete(p.id);
      if (!li) {
        li = document.createElement('li');
        li.dataset.id = p.id;
        li.style.setProperty('--k', p.kleur);
        li.append(document.createElement('b'), document.createElement('span'));
        for (const doe of [(q) => this.naar(q), (q) => this.robots?.roep(q.id)]) {
          const b = document.createElement('button');
          b.className = 'kaal';
          b.onclick = () => {
            const q = spel.spelers.find((s) => s.id === +li.dataset.id);
            if (q?.x === undefined) return;
            this.d.close();
            doe(q);
          };
          li.append(b);
        }
      }
      const [b, s, k, r] = li.children,
        ik = p.id === spel.id;
      zet(b, ik ? t('{0} (jij)', t(p.naam)) : p.robot ? t('Robot {0}', t(p.naam)) : t(p.naam));
      const afstand = ik || p.x === undefined ? '' : p.soort === 'weg' ? t('Even binnen') : this.afst(p);
      const saldo = p.saldo ? (p.saldo.sandbox ? 'Sandbox' : '€' + p.saldo.geld.toLocaleString('nl-NL')) : '—';
      zet(s, [afstand, saldo].filter(Boolean).join(' · '));
      zet(k, t('Ga erheen'));
      k.hidden = ik;
      k.disabled = p.x === undefined || p.soort === 'weg';
      zet(r, t('Laat komen'));
      r.hidden = !p.robot || !this.robots?.is(p.id);
      lijst.append(li);
    }
    for (const li of over.values()) li.remove();
  }
}
