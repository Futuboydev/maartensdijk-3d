// Taxiritten in het spel: iemand wacht op de stoep, stapt echt achterin, rijdt mee en stapt weer uit. De plekken en het geld staan in
// taxi.js, het poppetje in passagier.js en de auto in taxiwagen.js.
import { Bezorgbeeld } from './bezorgbeeld.js';
import { DEURPLEK, GATPLEK, naast, Passagier } from './passagier.js';
import { pad, Robotwegen } from './robotweg.js';
import { bedrag } from './saldobalk.js';
import { t } from './taal.js';
import { BIJ, halte, lengte, loon, Netjes, nieuweRit, PLEKKEN, route, STIL } from './taxi.js';
import { Wandelnet } from './wandelaars.js';

const DEUR = 0.9, // seconden voor de deur
  STAP = 2.1, // en voor het in- en uitstappen
  WEG = 26; // verder dan dit van jou verdwijnt wie is uitgestapt

export class Taxiklus {
  /**
   * op = { melding, gevolgd() = staat de missie aan, wagen() = de taxi waar je in zit of niets, wegen() = belofte van de straten,
   * instappen() = zet je in je taxi, betaal(euro) = bewaren, geeft wat je krijgt }
   */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    this.fase = 'geen'; // geen, wacht, komt, open, in, dicht, rijdt, uitOpen, uit, uitDicht
    this.t = 0;
    this.rit = this.wie = this.netjes = null;
    this.gaat = []; // wie al is uitgestapt en nog wegloopt
    this.ritten = 0;
  }
  /** straten, haltes en een poppetje ophalen */
  laad() {
    return (this.bezig ||= Promise.all([
      this.op.wegen(),
      this.M.L.json('lopen.json'),
      Passagier.laad(this.M, 0),
      Passagier.laad(this.M, 3),
    ])
      .then(([wegen, lopen, ...P]) => {
        const { M } = this,
          net = new Wandelnet(lopen);
        this.W = new Robotwegen(wegen, (x, z) => M.vast(x, z));
        this.W.vrij = (x, z) => !M.vast(x, z) && M.bodem(x, z, 0) === 1;
        this.haltes = PLEKKEN.map((p) => halte(this.W, net, p)).filter(Boolean);
        this.P = P;
        this.beeld = new Bezorgbeeld(this.M);
      })
      .catch((e) => {
        this.bezig = null;
        throw e;
      }));
  }
  async begin() {
    try {
      await this.laad();
    } catch (e) {
      console.error(e);
      return this.op.melding(t('Het laden is mislukt. Controleer je internetverbinding en probeer het opnieuw.'), 4500);
    }
    if (!this.op.wagen()) await this.op.instappen();
    if (this.fase === 'geen') this.nieuw();
  }
  zet(fase) {
    this.fase = fase;
    this.t = 0;
  }
  nieuw() {
    const { S } = this;
    this.rit = nieuweRit(this.W, this.haltes, S.x, S.z, this.rit?.naar.naam);
    if (!this.rit) return this.zet('geen');
    // wie nog wegloopt is niet meteen de volgende klant
    this.wie = this.P.find((p) => !this.gaat.includes(p)) || this.gaat.shift();
    this.wie.kleed(Math.floor(Math.random() * 6));
    const { van } = this.rit;
    this.wie.zet(...van.stoep, van.kijk + Math.PI / 2);
    this.wie.toon(true);
    this.meters = lengte(this.rit.P);
    this.netjes = null;
    this.betaald = false;
    this.lijnT = 0;
    this.zet('wacht');
  }
  /** de rit gaat niet door */
  stop() {
    this.wie?.toon(false);
    if (this.auto) this.auto.deurOpen = 0;
    this.auto = this.wie = this.rit = null;
    this.zet('geen');
  }
  /** de auto kreeg een klap */
  klap(k) {
    if (this.fase === 'rijdt') this.netjes.klap(k);
  }
  /** staat er iets waar de deur opendraait of waar je uitstapt? */
  ruimte(v) {
    return [DEURPLEK, GATPLEK, [1.4, 0.7], [1.85, 0.9]].every((q) => !this.M.vast(...naast(v, q)));
  }
  /** lopen om de auto heen */
  weg(v, van, tot) {
    const s = Math.sin(v.kijk),
      c = Math.cos(v.kijk),
      [b, l] = v.voet,
      vast = (x, z) => {
        const dx = x - v.x,
          dz = z - v.z;
        return (Math.abs(dx * c - dz * s) < b + 0.12 && Math.abs(dx * s + dz * c) < l + 0.12) || this.M.vast(x, z);
      },
      P = pad(vast, { x: van[0], z: van[1] }, { x: tot[0], z: tot[1] }, 8);
    return P && [...P.slice(1, -1).map((p) => [p.x, p.z]), tot];
  }
  /** elk beeld, als de auto al gereden heeft */
  tik(dt) {
    this.wegLopen(dt);
    // na een afgebroken rit wacht de volgende
    if (this.fase === 'geen' && this.W && this.op.gevolgd()) this.nieuw();
    if (this.fase === 'geen' || !this.wie) return this.beeld?.weg();
    const { op, wie } = this,
      v = op.wagen();
    // midden in de rit een andere auto, of via de kaart gesprongen
    if (this.auto && (this.auto.variant !== 'taxi' || !this.auto.g.visible || this.gesprongen(this.auto))) {
      const mee = this.fase !== 'komt';
      this.stop();
      if (mee) op.melding(t('De rit is afgebroken. Je krijgt er niets voor.'), 4500);
      return this.beeld.weg();
    }
    if (!op.gevolgd() && !this.auto) return void (this.stop(), this.beeld.weg());
    this.t += dt;
    this[this.fase](dt, v, wie);
    this.ringen();
    this.beeld.tik(dt, this.S, null);
  }
  gesprongen(v) {
    const ver = this.was ? Math.hypot(v.x - this.was[0], v.z - this.was[1]) : 0;
    this.was = [v.x, v.z];
    return ver > 25;
  }
  /** de auto blijft staan zolang er iemand in- of uitstapt */
  houd() {
    const v = this.auto;
    v.v = v.vz = v.draai = 0;
    if (v.in) v.in.gas = v.in.rem = 0;
  }
  bij(v, h) {
    return !!v && v.snelheid < STIL && Math.hypot(v.x - h.x, v.z - h.z) < BIJ;
  }
  // ---- instappen ----
  wacht(dt, v, wie) {
    const { van } = this.rit,
      dicht = v && Math.hypot(v.x - van.x, v.z - van.z) < 45;
    wie.staat(dt, { zwaai: dicht && v.snelheid > STIL ? Math.min(1, this.t * 2) : 0 });
    if (!this.bij(v, van)) return;
    const P = this.ruimte(v) && this.weg(v, [wie.x, wie.z], naast(v, DEURPLEK));
    if (!P) return this.krap();
    this.auto = v;
    this.was = null;
    wie.loop(P, v.kijk + Math.PI / 2);
    this.zet('komt');
  }
  krap() {
    if (this.t < 1) return;
    this.t = 0;
    this.op.melding(t('Hier kan de deur niet open. Rijd een klein stukje door.'), 2500);
  }
  komt(dt, v, wie) {
    const { auto } = this;
    // wegrijden mag: dan loopt je passagier terug naar de stoep
    if (auto.snelheid > 1.2) {
      const { van } = this.rit;
      wie.loop([van.stoep], van.kijk + Math.PI / 2);
      this.auto = null;
      return this.zet('wacht');
    }
    if (wie.staat(dt)) this.zet('open');
  }
  open(dt, v, wie) {
    const k = Math.min(1, Math.max(0, this.t - 0.35) / DEUR),
      { auto } = this;
    this.houd();
    if (!auto.deurOpen && k) this.G.deur?.();
    auto.deurOpen = k * k * (3 - 2 * k);
    if (k > 0.75 && !wie.pad?.length) wie.loop([naast(auto, GATPLEK)], auto.kijk + Math.PI / 2);
    const er = wie.staat(dt, { reik: Math.min(1, this.t * 3) * (1 - Math.max(0, k - 0.7) / 0.3) });
    if (k === 1 && er) this.zet('in');
  }
  in(dt, v, wie) {
    this.houd();
    wie.inAuto(dt, this.auto, Math.min(1, this.t / STAP));
    if (this.t > STAP) this.zet('dicht');
  }
  dicht(dt, v, wie) {
    const k = Math.min(1, this.t / DEUR);
    this.houd();
    this.auto.deurOpen = 1 - k * k;
    wie.inAuto(dt, this.auto, 1, Math.sin(k * Math.PI));
    if (k < 1) return;
    this.klapDicht();
    this.netjes = new Netjes();
    this.zet('rijdt');
    this.op.melding(t('Naar {0}, alsjeblieft.', t(this.rit.naar.naam)), 4000);
  }
  klapDicht() {
    this.G.plof?.(0.35, this.auto.x, this.auto.z);
  }
  // ---- onderweg ----
  rijdt(dt, v, wie) {
    const { auto, rit, op } = this;
    wie.inAuto(dt, auto, 1);
    if (v) this.netjes.tik(dt, auto.v, auto.ruig);
    if (!op.gevolgd()) this.afgebroken = true;
    if (this.afgebroken) {
      // hij stapt pas uit als dat kan
      if (auto.snelheid < STIL && this.ruimte(auto)) this.zet('uitOpen');
      return;
    }
    if (this.bij(v, rit.naar)) {
      if (this.ruimte(v)) return this.zet('uitOpen');
      this.krap();
    }
    // de route opnieuw vanaf waar je nu bent
    this.lijnT -= dt;
    if (this.lijnT > 0) return;
    this.lijnT = 1.5;
    rit.P = route(this.W, { x: auto.x, z: auto.z }, rit.naar) || rit.P;
  }
  // ---- uitstappen ----
  uitOpen(dt, v, wie) {
    const k = Math.min(1, this.t / DEUR);
    this.houd();
    if (!this.auto.deurOpen) this.G.deur?.();
    this.auto.deurOpen = Math.max(0.001, k * k * (3 - 2 * k));
    wie.inAuto(dt, this.auto, 1, Math.sin(k * Math.PI));
    if (k === 1) this.zet('uit');
  }
  uit(dt, v, wie) {
    this.houd();
    wie.inAuto(dt, this.auto, Math.max(0, 1 - this.t / STAP));
    if (this.t < STAP) return;
    wie.zet(...naast(this.auto, GATPLEK), this.auto.kijk + Math.PI / 2);
    wie.loop([naast(this.auto, DEURPLEK)], this.auto.kijk + Math.PI / 2);
    this.zet('uitDicht');
  }
  uitDicht(dt, v, wie) {
    const er = wie.staat(dt, { reik: this.er ? Math.sin(Math.min(1, (this.t - this.er) / DEUR) * Math.PI) : 0 });
    this.houd();
    if (!er) return void (this.er = 0);
    this.er ||= this.t;
    const k = Math.min(1, (this.t - this.er) / DEUR);
    this.auto.deurOpen = 1 - k * k;
    if (k < 1) return;
    this.er = 0;
    this.klapDicht();
    this.klaar();
  }
  /** de deur is dicht: betalen, en je passagier loopt weg */
  klaar() {
    const { auto, wie, rit, op } = this,
      goed = !this.afgebroken;
    const stoep = goed ? rit.naar.stoep : [wie.x, wie.z],
      P = this.weg(auto, [wie.x, wie.z], stoep);
    wie.loop(P || [], undefined);
    this.gaat.push(wie);
    wie.klaarT = 0;
    if (goed) {
      const { rit: euro, fooi } = loon(this.meters, this.netjes.punten),
        geld = op.betaal(euro + fooi),
        n = this.netjes.sterren;
      this.ritten++;
      op.melding(
        '★'.repeat(n) +
          '☆'.repeat(5 - n) +
          ' ' +
          (geld
            ? fooi
              ? t('Je krijgt {0} en {1} fooi.', bedrag(euro), bedrag(fooi))
              : t('Je krijgt {0}. Rijd rustiger voor een fooi.', bedrag(euro))
            : t('Je passagier is er.')),
        6000,
      );
    }
    this.afgebroken = false;
    this.auto = this.wie = null;
    this.zet('geen');
    if (op.gevolgd()) this.nieuw();
  }
  /** wie is uitgestapt loopt naar de stoep, blijft daar even staan en verdwijnt als je weg bent */
  wegLopen(dt) {
    for (const p of this.gaat) {
      p.staat(dt);
      p.klaarT += dt;
    }
    this.gaat = this.gaat.filter((p) => {
      const blijft = Math.hypot(p.x - this.S.x, p.z - this.S.z) < WEG && p.klaarT < 90;
      if (!blijft) p.toon(false);
      return blijft;
    });
  }
  /** ben je met de missie bezig, dan is je auto de taxi */
  get aan() {
    return this.op.gevolgd() || !!this.auto;
  }
  // ---- op het scherm ----
  get doel() {
    if (!this.rit) return null;
    return ['wacht', 'komt', 'open', 'in', 'dicht'].includes(this.fase) ? this.rit.van : this.rit.naar;
  }
  ringen() {
    this.beeld.zet([], ['wacht', 'rijdt'].includes(this.fase) ? [this.doel] : []);
  }
  stap() {
    const { op, doel, rit } = this;
    if (!doel) return { zin: t('Kies Start om in je taxi te stappen.') };
    const naar = { x: doel.x, z: doel.z },
      naam = t(doel.naam);
    if (this.fase === 'wacht') {
      if (!op.wagen()) return { zin: t('Stap in je taxi: kies deze missie nog een keer.'), naar };
      return { zin: t('Er wacht iemand bij {0}. Stop in de groene ring.', naam), naar, dichtbij: true };
    }
    if (this.fase !== 'rijdt')
      return { zin: t(rit.naar === doel ? 'Je passagier stapt uit.' : 'Blijf staan, je passagier stapt in.'), naar };
    if (this.afgebroken) return { zin: t('Stop even, je passagier stapt uit.') };
    if (!op.wagen()) return { zin: t('Je passagier wacht achterin. Stap weer in.'), naar };
    const { rit: euro, fooi } = loon(this.meters, this.netjes.punten);
    return {
      zin: t('Breng je passagier naar {0}. Nu {1}.', naam, bedrag(euro + fooi)),
      naar,
      dichtbij: true,
    };
  }
  /** voor de grote kaart */
  stippen() {
    return this.op.gevolgd() && this.doel ? [[this.doel.x, -this.doel.z, 'pakje']] : [];
  }
  get lijn() {
    return this.op.gevolgd() && this.fase === 'rijdt' ? this.rit.P : null;
  }
  mini(c, punt) {
    if (!this.op.gevolgd() || !this.doel) return;
    if (this.lijn) {
      c.beginPath();
      for (const [x, z] of this.lijn) c.lineTo(...punt(x, z));
      c.strokeStyle = '#14a04a';
      c.lineWidth = 9;
      c.lineJoin = c.lineCap = 'round';
      c.stroke();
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
