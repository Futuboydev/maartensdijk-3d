import { t, getal } from './taal.js';
import { KLEUREN } from './samen.js';
import { Tikkertje, meespeel } from './tikkertje.js';

const $ = (id) => document.getElementById(id);
export class Tikscherm {
  constructor(venster, naam) {
    this.venster = venster;
    this.sm = venster.spel;
    this.naam = naam;
    this.plekken = new Map();
    this.tijd = 0;
    $('tik_knop').onclick = () => this.kies();
    $('tik_klok').onclick = () => venster.toon();
    this.sm.lijn.seintjes.tikspel = (s) => this.toon(s);
    this.sm.wisTik = () => this.wis();
  }
  wis() {
    if (this.spel) this.spel.klaar = true;
    this.spel = null;
    this.sm.tikt = false;
    this.toon(null);
  }
  lopers() {
    const { S, R, weg } = this.sm.lees(),
      m = this.plekken;
    m.clear();
    if (!weg && !S.fiets && !R.v) m.set(0, { x: S.x, z: S.z, y: S.h });
    for (const [id, p] of this.sm.lijn.laatste)
      if (p[0] === 1 && this.sm.saldi.get(id)?.tikt) m.set(id, { x: p[2], y: p[3], z: p[4] });
    for (const r of this.venster.robots?.R || []) if (!r.los && !r.R.bezig) m.set(r.id, r);
    return m;
  }
  kies() {
    const { sm, venster: v } = this;
    if (sm.id !== 0) {
      sm.tikt = !sm.tikt;
      sm.lijn.stuurSaldo(sm.lees().saldo);
      this.bij();
      return;
    }
    if (this.actief) {
      this.spel.klaar = true;
      this.stuur();
      return;
    }
    if (!sm.aan) return;
    v.binnen();
    const m = this.lopers();
    if (!m.has(0) || m.size < 2) return this.bij();
    this.spel = new Tikkertje([...m.keys()]);
    this.tijd = 0;
    const ik = m.get(0);
    for (const r of v.robots?.R || [])
      if (m.has(r.id)) {
        let plek = ik;
        for (let i = 0; i < 16; i++) {
          const a = r.id * 2.4 + i * 0.4,
            x = ik.x + Math.sin(a) * 6,
            z = ik.z + Math.cos(a) * 6;
          if (!r.W.vast(x, z)) {
            plek = { x, z };
            break;
          }
        }
        r.begin(meespeel(r, this.spel, m, plek));
      }
    v.d.close();
    this.stuur();
  }
  stuur() {
    const stand = this.spel.stand;
    this.toon(stand);
    this.sm.lijn.stuurTik(stand);
  }
  tik(dt) {
    if (!this.spel || !this.sm.aan || this.sm.id !== 0) return;
    const { spel } = this;
    if (spel.klaar && this.einde && performance.now() > this.einde) {
      $('tik_klok').hidden = true;
      this.spel = null;
      return;
    }
    if (!spel.klaar) spel.tik(dt, this.lopers());
    this.tijd += dt;
    if (this.tijd >= 0.5 || this.stand.tikker !== (spel.klaar ? -1 : spel.tikker)) {
      this.tijd = 0;
      this.stuur();
    }
  }
  toon(s) {
    const gestopt = this.actief && s?.tikker === -1;
    this.stand = s;
    this.actief = !!s && s.tikker >= 0;
    if (this.actief) this.einde = 0;
    const klok = $('tik_klok'),
      ik = this.sm.id;
    for (const [id, g] of this.sm.gasten.G) g.bord.classList.toggle('tikker', s?.tikker === id);
    klok.hidden = !s;
    if (s) {
      const mijn = s.score.find(([id]) => id === ik);
      const tikker =
        s.tikker === ik ? t('Jij bent de tikker') : t('{0} is de tikker', this.naam(s.tikker < 0 ? 0 : s.tikker));
      const win = s.score.filter(([, tijd]) => tijd === s.score[0][1]).map(([id]) => this.naam(id));
      klok.textContent = this.actief
        ? t('Ronde {0}/3 · {1} s · {2}', s.ronde, s.over, tikker)
        : s.score.length < 2 || s.over > 0
          ? t('Tikkertje gestopt')
          : t('Gewonnen door {0}', win.join(', '));
      klok.classList.toggle('aanbeurt', s.tikker === ik);
      if (!this.actief || !mijn) {
        if (this.sm.tikt && (gestopt || this.actief)) {
          this.sm.tikt = false;
          this.sm.lijn.stuurSaldo(this.sm.lees().saldo);
        }
        if (!this.actief && !this.einde) {
          this.einde = performance.now() + 8000;
          clearTimeout(this.timer);
          this.timer = setTimeout(() => {
            if (!this.actief) klok.hidden = true;
          }, 8000);
        }
        if (!this.actief && performance.now() > this.einde) klok.hidden = true;
      } else this.einde = 0;
    } else this.einde = 0;
    if (this.venster.d.open) this.bij();
  }
  bij() {
    const { sm, stand: s, actief } = this,
      baas = sm.id === 0;
    $('sm_tik').hidden = !sm.aan;
    const k = $('tik_knop');
    k.textContent = baas
      ? actief
        ? t('Tikkertje stoppen')
        : t('Tikkertje starten')
      : sm.tikt
        ? t('Afmelden')
        : t('Meedoen met tikkertje');
    const lopers = baas && !actief ? this.lopers() : null;
    k.disabled = baas ? !actief && (!lopers.has(0) || lopers.size < 2 || sm.race.bezig) : !sm.tikt && actief;
    $('tik_info').textContent = actief
      ? $('tik_klok').textContent
      : baas
        ? t('Drie rondes van 30 seconden. Speel te voet met aangemelde spelers of voeg een robot toe.')
        : sm.tikt
          ? t('Aangemeld. Wacht te voet op de start.')
          : t('Meld je aan en ga te voet naar de maker van de kamer.');
    $('tik_score').replaceChildren(
      ...(s?.score || []).map(([id, n]) => {
        const li = document.createElement('li');
        li.textContent = this.naam(id) + ' · ' + getal(n / 10, 1) + ' s';
        li.style.setProperty('--k', KLEUREN[id][1]);
        return li;
      }),
    );
  }
}
