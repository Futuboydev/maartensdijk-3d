// Munda op de grote kaart. De gewone borden en de route blijven bewaard zolang je de panden bekijkt.
import { t } from './taal.js';

export class Pandenkaart {
  constructor(kaart, panden) {
    this.kaart = kaart;
    this.panden = panden;
    this.lijst = document.querySelector('#plekken');
    this.spelden = document.querySelector('#spelden');
    this.zij = document.querySelector('#kaart aside');
    const k = (this.knop = document.createElement('button'));
    k.id = 'k_pandenkaart';
    k.className = 'kaal';
    k.setAttribute('aria-controls', 'plekken spelden');
    k.onclick = () => this.wissel();
    kaart.vlak.append(k);
  }
  begin() {
    if (this.vorig) {
      this.zij.querySelector('h2').textContent = this.vorig.titel;
      document.querySelector('#kaarthulp').textContent = this.vorig.hulp;
    }
    this.aan = false;
    this.vorig = this.punten = null;
    this.schaal = null;
    this.knop.hidden = !this.kaart.begonnen() || !this.panden().length;
    this.knop.textContent = t('Munda');
    this.kaart.venster.classList.remove('panden');
  }
  wissel() {
    const k = this.kaart;
    k.keuze = null;
    if (this.aan) {
      const { borden, spelden, x, y, s, boven, kx, ky } = this.vorig;
      this.begin();
      this.lijst.replaceChildren(...borden);
      this.spelden.replaceChildren(...spelden);
      this.zij.scrollTop = boven;
      k.wijs(kx, ky);
      k.x = x;
      k.y = y;
      k.s = Math.max(s, k.min);
      k.zet();
      return;
    }
    const panden = this.panden();
    if (!panden.length) return;
    this.vorig = {
      titel: this.zij.querySelector('h2').textContent,
      hulp: document.querySelector('#kaarthulp').textContent,
      borden: [...this.lijst.children],
      spelden: [...this.spelden.children],
      x: k.x,
      y: k.y,
      s: k.s,
      kx: k.kx,
      ky: k.ky,
      boven: this.zij.scrollTop,
    };
    this.aan = true;
    this.zij.querySelector('h2').textContent = t('Munda');
    document.querySelector('#kaarthulp').textContent = t('Kies een nummer of een bord om naar de voordeur te gaan.');
    k.venster.classList.add('panden');
    this.knop.textContent = t('Alle plekken');
    this.lijst.replaceChildren();
    this.spelden.replaceChildren();
    this.zij.scrollTop = 0;
    this.punten = panden.map((p, i) => {
      const paar = k.speld(p),
        { bord, speld } = paar;
      for (const el of [bord, speld]) {
        el.classList.add('pand');
        el.dataset.pand = p.id;
        const nr = document.createElement('b');
        nr.textContent = i + 1;
        el.prepend(nr);
      }
      const merk = document.createElement('small');
      bord.querySelector('span').append(merk);
      return { ...paar, merk };
    });
    this.ververs(panden);
    this.pas();
  }
  /** Een verkoop tijdens het kijken mag de focus of de kaart niet verplaatsen. */
  ververs(panden) {
    if (!this.aan || !this.kaart.isOpen) return;
    (panden || this.panden()).forEach(({ naam, status, kleur }, i) => {
      const { bord, speld, merk } = this.punten[i];
      merk.textContent = status;
      speld.title = naam + ' · ' + status;
      speld.setAttribute('aria-label', speld.title);
      for (const el of [bord, speld]) el.style.setProperty('--pandkleur', kleur || 'var(--bord)');
    });
  }
  /** Pas ook het bedrijfspand aan de Industrieweg in het beeld. */
  pas() {
    const k = this.kaart,
      { width, height } = k.vlak.getBoundingClientRect(),
      rand = (as) => {
        const waarden = this.punten.map((p) => p[as]);
        return [Math.min(...waarden), Math.max(...waarden)];
      },
      [l, r] = rand('x'),
      [b, o] = rand('y');
    k.s = Math.max(k.min, Math.min(4, (width - 72) / (r - l), (height - 164) / (o - b)));
    k.x = (width - (l + r) * k.s) / 2;
    k.y = (height + 104 - (b + o) * k.s) / 2;
    k.zet();
  }
  /** Schuif naburige spelden omhoog en houd het uiteinde van het lijntje op de voordeur. */
  schik() {
    const s = this.kaart.s;
    if (!this.aan || s === this.schaal) return;
    this.schaal = s;
    const gezet = [];
    for (const { x, y, speld } of [...this.punten].sort((a, b) => b.y - a.y)) {
      let top = y * s;
      for (const p of gezet) {
        if (Math.abs(x - p.x) * s < 36 && Math.abs(top - p.top) < 38) top = p.top - 38;
      }
      // Een lang lijntje hoort achter de lager gelegen nummers te blijven.
      speld.style.zIndex = this.punten.length - gezet.length;
      gezet.push({ x, top });
      speld.hoger = y * s - top;
      speld.style.setProperty('--hoger', speld.hoger + 'px');
    }
  }
}
