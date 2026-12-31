// Betaalde rondvluchten in het spel: twee mensen wachten bij een weiland, stappen elk door hun eigen deur in je helikopter, horen
// onderweg iets over wat ze zien en stappen op hetzelfde veld weer uit. Plekken, verhalen en geld staan in rondvlucht.js.
import * as T from 'three';
import { HELISTAP, naast, Passagier } from './passagier.js';
import { pad } from './robotweg.js';
import { BIJ, DICHTBIJ, LAAG, lijn, loon, Rustig, TOCHTEN, VELDEN } from './rondvlucht.js';
import { bedrag } from './saldobalk.js';
import { t } from './taal.js';
import { alsModel } from './valscherm.js';
import { Voertuig } from './voertuig.js';

const DEUR = 0.9, // seconden voor de deur
  STAP = 2.6, // en voor het in- en uitstappen
  RAND = 13, // zover van het midden van het veld wachten ze
  WEG = 40, // verder dan dit van jou verdwijnt wie is uitgestapt
  BUITEN = [1.38, 1.22], // hier doe je de deur open: rechts en naar achteren
  GAT = [1.4, 0.55]; // en hier stap je op
const A = new T.Vector3(),
  Q = new T.Quaternion(),
  vloei = (k) => k * k * (3 - 2 * k);

/** een passagier met zijn eigen deur; kant = 1 rechts of -1 links */
class Gast {
  constructor(wie, kant, klus) {
    Object.assign(this, { wie, kant, klus });
    this.zet('wacht');
  }
  zet(fase) {
    this.fase = fase;
    this.t = 0;
  }
  plek([x, z]) {
    return naast(this.klus.v, [x * this.kant, z]);
  }
  get deur() {
    return this.klus.v.deuren[this.kant > 0 ? 0 : 1];
  }
  get kijk() {
    return this.klus.v.kijk + (this.kant * Math.PI) / 2;
  }
  zit(dt, k, reik = 0) {
    this.wie.inAuto(dt, this.klus.v, k, reik, HELISTAP, this.kant);
  }
  tik(dt) {
    const { wie, klus } = this;
    this.t += dt;
    const k = Math.min(1, this.t / DEUR);
    switch (this.fase) {
      case 'wacht':
        wie.staat(dt, { zwaai: klus.nadert ? Math.min(1, this.t) : 0 });
        break;
      case 'loopt':
        if (wie.staat(dt)) this.zet('open');
        break;
      case 'open': {
        if (!this.deur.open) klus.G.deur?.();
        this.deur.open = Math.max(0.001, vloei(k));
        if (k > 0.8 && !this.gaat) {
          this.gaat = true;
          wie.loop([this.plek(GAT)], this.kijk);
        }
        const er = wie.staat(dt, { reik: 1 - Math.max(0, k - 0.7) / 0.3 });
        if (k === 1 && er) {
          this.gaat = false;
          this.zet('in');
        }
        break;
      }
      case 'in':
        this.zit(dt, Math.min(1, this.t / STAP));
        if (this.t > STAP) this.zet('dicht');
        break;
      case 'dicht':
        this.deur.open = 1 - k * k;
        this.zit(dt, 1, Math.sin(k * Math.PI));
        if (k === 1) this.dicht('zit');
        break;
      case 'zit':
        this.zit(dt, 1);
        break;
      case 'uitOpen':
        if (!this.deur.open) klus.G.deur?.();
        this.deur.open = Math.max(0.001, vloei(k));
        this.zit(dt, 1, Math.sin(k * Math.PI));
        if (k === 1) this.zet('uit');
        break;
      case 'uit':
        this.zit(dt, Math.max(0, 1 - this.t / STAP));
        if (this.t < STAP) break;
        wie.zet(...this.plek(GAT), this.kijk);
        wie.loop([this.plek(BUITEN)], this.kijk);
        this.zet('stapt');
        break;
      case 'stapt':
        if (wie.staat(dt)) this.zet('uitDicht');
        break;
      case 'uitDicht':
        this.deur.open = 1 - k * k;
        wie.staat(dt, { reik: Math.sin(k * Math.PI) });
        if (k === 1) this.dicht('buiten');
        break;
      case 'buiten':
        wie.staat(dt);
    }
  }
  dicht(fase) {
    this.deur.open = 0;
    this.klus.G.deur?.();
    this.zet(fase);
  }
}

export class Rondklus {
  /**
   * op = { melding, gevolgd() = staat de missie aan, heli() = de helikopter waar je in vliegt of niets, instappen(), wegen, stand() en
   * bewaar(n) = hoeveel tochten je al deed, betaal(euro) = bewaren, geeft wat je krijgt, verteller }
   */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    this.fase = 'geen'; // geen, wacht, in, vlucht, uit
    this.v = this.tocht = null;
    this.gasten = [];
    this.oud = []; // wie al is uitgestapt en nog wegloopt
    this.ritten = 0;
  }
  laad() {
    return (this.bezig ||= Promise.all([1, 2, 4, 5].map((n) => Passagier.laad(this.M, n)))
      .then((P) => {
        this.P = P;
        for (const p of P) p.tempo = 2; // onder een draaiende rotor loop je door
        // de plek waar je heen moet: een grote ring in de lucht, en een op het gras
        const ring = (r, d) => alsModel(new T.TorusGeometry(r, d, 8, 72).rotateX(Math.PI / 2), 'groen');
        const maak = (g) => {
          const V = new Voertuig(this.M, { delen: { ring: g } }, 0);
          V.deel('ring', null, { schaduw: false }).frustumCulled = false;
          V.toon(false);
          this.M.voertuigen.add(V.g);
          return V;
        };
        this.R = { lucht: maak(ring(17, 0.45)), grond: maak(ring(BIJ - 1.5, 0.12)) };
      })
      .catch((e) => {
        this.bezig = null;
        throw e;
      }));
  }
  async begin() {
    const { op } = this;
    op.verteller.wek();
    try {
      await this.laad();
    } catch (e) {
      console.error(e);
      return op.melding(t('Het laden is mislukt. Controleer je internetverbinding en probeer het opnieuw.'), 4500);
    }
    if (!op.heli()) await op.instappen();
    if (this.fase === 'geen' && op.gevolgd()) this.nieuw();
  }
  get veld() {
    return this.tocht && VELDEN[this.tocht.veld];
  }
  nieuw() {
    this.tocht = TOCHTEN[this.op.stand() % TOCHTEN.length];
    const { x, z } = this.veld,
      vrij = this.P.filter((p) => !this.oud.some((q) => q.wie === p)),
      // aan de kant van de straat, zover als er plek is
      kant = this.wachtkant(x, z);
    this.gasten = [1, -1].map((k, i) => {
      const wie = vrij[i] || this.oud.shift().wie,
        a = kant + k * 0.05,
        X = x + Math.sin(a) * RAND,
        Z = z + Math.cos(a) * RAND;
      wie.kleed(Math.floor(Math.random() * 3) * 2 + i);
      wie.zet(X, Z, a);
      wie.toon(true);
      return new Gast(wie, k, this);
    });
    this.v = null;
    this.over = [...this.tocht.haltes];
    this.rustig = new Rustig();
    this.afgebroken = this.volledig = false;
    this.fase = 'wacht';
    this.tijd = 0;
  }
  wachtkant(x, z) {
    for (let i = 0; i < 24; i++) {
      const a = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.26,
        vrij = [RAND - 1, RAND, RAND + 1].every((r) => !this.M.vast(x + Math.sin(a) * r, z + Math.cos(a) * r));
      if (vrij) return a;
    }
    return 0;
  }
  /** de tocht gaat niet door */
  stop() {
    for (const g of this.gasten) g.wie.toon(false);
    if (this.v) {
      for (const d of this.v.deuren) d.open = 0;
      this.v.wacht = false;
    }
    this.gasten = [];
    this.v = this.tocht = null;
    this.fase = 'geen';
    this.op.verteller.weg();
    this.ringen();
  }
  klap(k) {
    if (this.fase === 'vlucht') this.rustig.klap(k);
  }
  /** lopen om de helikopter heen, voor de neus langs: achteraan draait de staartrotor */
  weg(van, tot) {
    const { v } = this,
      s = Math.sin(v.kijk),
      c = Math.cos(v.kijk),
      vast = (X, Z) => {
        const dx = X - v.x,
          dz = Z - v.z,
          opzij = Math.abs(dx * c - dz * s),
          achter = dx * s + dz * c;
        return (
          (opzij < 1.25 && achter > -2.6 && achter < 2) ||
          (opzij < 1.9 && achter >= 2 && achter < 16) ||
          this.M.vast(X, Z)
        );
      },
      P = pad(vast, { x: van[0], z: van[1] }, { x: tot[0], z: tot[1] }, 10);
    return P && [...P.slice(1, -1).map((p) => [p.x, p.z]), tot];
  }
  tik(dt) {
    this.wegLopen(dt);
    const { op } = this;
    op.verteller.tik(dt);
    if (this.fase === 'geen' && this.P && op.gevolgd() && op.heli()) this.nieuw();
    if (this.fase === 'geen') return;
    const h = op.heli(),
      { v } = this;
    if (v && (!v.g.visible || this.gesprongen(v))) {
      const mee = this.fase !== 'wacht';
      this.stop();
      if (mee) op.melding(t('De rondvlucht is afgebroken. Je krijgt er niets voor.'), 4500);
      return;
    }
    if (!op.gevolgd() && this.fase === 'wacht') return this.stop();
    if (!op.gevolgd() && this.fase !== 'uit') this.afgebroken = true;
    this.tijd += dt;
    this[this.fase](dt, h);
    for (const g of this.gasten) g.tik(dt);
    this.ringen();
  }
  gesprongen(v) {
    const ver = this.was ? Math.hypot(v.x - this.was[0], v.z - this.was[1]) : 0;
    this.was = [v.x, v.z];
    return ver > 60;
  }
  staatOpVeld(h) {
    return !!h && h.staat && Math.hypot(h.x - this.veld.x, h.z - this.veld.z) < BIJ;
  }
  wacht(dt, h) {
    this.nadert = !!h && !h.staat && Math.hypot(h.x - this.veld.x, h.z - this.veld.z) < 90;
    if (!this.staatOpVeld(h) || this.tijd < 1) return;
    this.v = h;
    this.was = null;
    const W = this.gasten.map((g) => this.weg([g.wie.x, g.wie.z], g.plek(BUITEN)));
    if (W.some((P) => !P)) {
      this.v = null;
      this.tijd = -3;
      return this.op.melding(t('Hier kunnen je passagiers niet bij de deur. Land iets verder naar het midden.'), 3500);
    }
    this.gasten.forEach((g, i) => {
      g.wie.loop(W[i], g.kijk);
      g.zet('loopt');
    });
    this.fase = 'in';
  }
  in() {
    const { v, gasten } = this;
    if (!v.staat && gasten.every((g) => g.fase === 'loopt')) {
      // toch opgestegen: ze lopen terug
      const { x, z } = this.veld,
        a = this.wachtkant(x, z);
      gasten.forEach((g) => {
        g.wie.loop([[x + Math.sin(a + g.kant * 0.05) * RAND, z + Math.cos(a + g.kant * 0.05) * RAND]], a);
        g.zet('wacht');
      });
      this.v = null;
      this.fase = 'wacht';
      this.tijd = 0;
      return;
    }
    v.wacht = gasten.some((g) => g.fase !== 'loopt');
    if (gasten.some((g) => g.fase !== 'zit')) return;
    v.wacht = false;
    this.fase = 'vlucht';
    this.op.melding(t('{0}. Iedereen zit, stijg rustig op.', t(this.tocht.naam)), 4500);
  }
  vlucht(dt, h) {
    const { v, over, op, rustig } = this;
    if (h && !v.staat) rustig.tik(dt, Math.max(Math.abs(v.neig), Math.abs(v.rol)), -v.v.y);
    if (this.afgebroken) {
      op.verteller.weg();
      if (v.staat) this.uitstappen();
      return;
    }
    if (over.length) {
      const p = over[0];
      if (v.staat || op.verteller.bezig || Math.hypot(v.x - p.x, v.z - p.z) > DICHTBIJ) return;
      if (v.boven > LAAG) {
        if (this.tijd > 6) op.melding(t('Vlieg wat lager, dan zien je passagiers meer.'), 3000);
        this.tijd = Math.min(this.tijd, 6) % 6;
        return;
      }
      over.shift();
      op.verteller.vertel(p);
      return;
    }
    if (this.staatOpVeld(v)) {
      this.volledig = true;
      this.uitstappen();
    }
  }
  uitstappen() {
    this.v.wacht = true;
    this.fase = 'uit';
    for (const g of this.gasten) g.zet('uitOpen');
  }
  uit() {
    const { v, gasten, tocht, op, veld, rustig } = this;
    if (gasten.some((g) => g.fase !== 'buiten')) return;
    v.wacht = false;
    op.verteller.weg();
    for (const g of gasten) {
      const a = Math.atan2(g.wie.x - v.x, g.wie.z - v.z),
        naar = this.volledig
          ? [
              veld.x + Math.sin(this.wachtkant(veld.x, veld.z)) * RAND,
              veld.z + Math.cos(this.wachtkant(veld.x, veld.z)) * RAND,
            ]
          : [v.x + Math.sin(a) * 9, v.z + Math.cos(a) * 9];
      naar[0] += g.kant * 0.6;
      g.wie.loop(this.weg([g.wie.x, g.wie.z], naar) || [], undefined);
      this.oud.push({ wie: g.wie, t: 0 });
    }
    if (this.volledig) {
      const { rit, fooi } = loon(tocht, rustig.punten),
        geld = op.betaal(rit + fooi),
        n = rustig.sterren;
      this.ritten++;
      op.bewaar(op.stand() + 1);
      op.melding(
        '★'.repeat(n) +
          '☆'.repeat(5 - n) +
          ' ' +
          (geld
            ? fooi
              ? t('Je krijgt {0} en {1} fooi.', bedrag(rit), bedrag(fooi))
              : t('Je krijgt {0}. Vlieg rustiger voor een fooi.', bedrag(rit))
            : t('Je passagiers zijn weer terug.')),
        6000,
      );
    }
    this.gasten = [];
    this.v = this.tocht = null;
    this.fase = 'geen';
    this.ringen();
  }
  /** wie is uitgestapt loopt weg en verdwijnt als jij weg bent */
  wegLopen(dt) {
    this.oud = this.oud.filter((q) => {
      q.wie.staat(dt);
      q.t += dt;
      const blijft = Math.hypot(q.wie.x - this.S.x, q.wie.z - this.S.z) < WEG && q.t < 90;
      if (!blijft) q.wie.toon(false);
      return blijft;
    });
  }
  // ---- op het scherm ----
  /** waar je nu heen moet: een plek uit de tocht of het veld */
  get doel() {
    if (!this.tocht) return null;
    return this.fase === 'vlucht' && this.over.length ? this.over[0] : this.veld;
  }
  ringen() {
    if (!this.R) return;
    const { doel } = this,
      toon = (V, aan, y) => {
        if (V.g.visible !== aan) V.toon(aan);
        if (aan) V.zet(A.set(doel.x, (this.M.ophoging?.(doel.x, doel.z, 0) || 0) + y, doel.z), Q.identity());
      },
      lucht = !!doel?.hoog && !this.afgebroken;
    toon(this.R.lucht, lucht, doel?.hoog || 0);
    toon(this.R.grond, !!doel && !lucht && ['wacht', 'vlucht'].includes(this.fase) && !this.afgebroken, 0.14);
  }
  stap() {
    const { doel, fase, op, tocht } = this;
    if (!doel) return { zin: t('Kies Start om in je helikopter te stappen.') };
    const naar = { x: doel.x, z: doel.z };
    if (fase === 'wacht') {
      if (!op.heli()) return { zin: t('Stap in je helikopter: kies deze missie nog een keer.'), naar };
      return { zin: t('Er wachten twee mensen bij {0}. Land in de groene ring.', t(doel.naam)), naar, dichtbij: true };
    }
    if (fase === 'in') return { zin: t('Blijf staan, je passagiers stappen in.') };
    if (fase === 'uit') return { zin: t('Je passagiers stappen uit.') };
    if (this.afgebroken) return { zin: t('Land even, je passagiers stappen uit.') };
    if (!op.heli()) return { zin: t('Je passagiers wachten achterin. Stap weer in.'), naar };
    const af = tocht.haltes.length - this.over.length;
    return {
      zin: this.over.length
        ? t('Volgende: {0} ({1} van {2}).', t(doel.naam), af + 1, tocht.haltes.length)
        : t('Alles gezien. Land weer bij {0}.', t(doel.naam)),
      naar,
      dichtbij: true,
    };
  }
  stippen() {
    if (!this.op.gevolgd() || !this.tocht) return [];
    const L = this.fase === 'vlucht' ? [...this.over, this.veld] : [this.veld];
    return L.map((p) => [p.x, -p.z, 'pakje']);
  }
  get lijn() {
    return this.op.gevolgd() && this.fase === 'vlucht' ? lijn(this.tocht, this.over, this.v) : null;
  }
  mini(c, punt) {
    if (!this.op.gevolgd() || !this.doel) return;
    if (this.lijn) {
      c.beginPath();
      for (const [x, z] of this.lijn) c.lineTo(...punt(x, z));
      c.strokeStyle = '#14a04a';
      c.lineWidth = 7;
      c.setLineDash([16, 14]);
      c.stroke();
      c.setLineDash([]);
    }
    const [a, b] = punt(this.doel.x, this.doel.z),
      k = Math.max(1, Math.hypot(a - 168, b - 168) / 150);
    c.beginPath();
    c.arc(168 + (a - 168) / k, 168 + (b - 168) / k, 12, 0, 7);
    c.fillStyle = '#14a04a';
    c.strokeStyle = '#fff';
    c.lineWidth = 4;
    c.fill();
    c.stroke();
  }
}
