// Branden blussen in het spel: de melding, met de brandweerwagen erheen, de slang, het water en de beloning. Het vuur en het water
// rekent blus.js uit, hoe het eruitziet staat in blusbeeld.js.
import { BIJ, Blus, daken, PAND } from './blus.js';
import { Blusbeeld } from './blusbeeld.js';
import { DEUR, KIJK } from './brandweer.js';
import { laadBrandwagen } from './brandwagen.js';
import { bedrag } from './saldobalk.js';
import { t } from './taal.js';

const EERST = [240, 420], // na zoveel seconden spelen breekt er vanzelf brand uit
  DAARNA = [540, 900],
  OUD = 900, // en zo lang blijft hij branden als je niet komt
  AANKOMST = 42, // meter: de sirene gaat uit
  MELD = [1, 5, 15, PAND.meest], // bij zoveel gebouwen klinkt het alarm
  BLUSBAAR = 34, // zo ver van de wagen mag het vuur zijn
  BIJ_KAZERNE = 16,
  HIELP = 0.15; // zoveel vuur moet je zelf uit hebben gemaakt voor het geld

const KNOP = {
    neem: () => t('Rijd de brandweerwagen'),
    instap: () => t('Stap in'),
    slang: () => t('Pak de slang'),
    open: () => t('Water aan'),
    dicht: () => t('Water uit'),
  },
  WAT = {
    container: () => t('een container'),
    stro: () => t('een stapel stro'),
    hout: () => t('een stapel hout'),
    auto: () => t('een oude auto'),
    schuur: () => t('een schuurtje'),
  };

export class Blusklus {
  /**
   * op = { R, knop, melding, vrij() = te voet en nergens binnen, bezig() = race of rondvlucht,
   * vrijRijden() = mag de wagen ook zonder brand mee, lever() = uitstappen en de wagen inleveren, stapIn(), uitVoertuig(),
   * bord() = het snelheidsbord bijwerken, zak() = de volgende stap als je met de waterzak onder de Chinook vliegt,
   * missie(id) = kaartje in beeld, loon(sterren) = wat je verdient, terug(euro) = een boete terug }
   */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    // het vuur gaat door het gras: nooit binnen negen meter van een huis, over straat of een erf, op het water of onder de wagen of jouw voeten
    // zonder de kaart van de daken weten we niet waar de huizen staan: dan breidt niets uit
    const gras = (x, z) =>
      !!M.dak &&
      ![0, 1, 7, 9].includes(M.bodem(x, z)) &&
      !M.vast(x, z) &&
      !M.dakhoogte(x, z) &&
      Array.from({ length: 36 }, (_, i) => [(i % 12) * 0.5236, 3 * (1 + Math.floor(i / 12))]).every(
        ([h, r]) => !M.dakhoogte(x + Math.cos(h) * r, z + Math.sin(h) * r),
      ) &&
      Math.hypot(x - S.x, z - S.z) > 2.5 &&
      !(this.wagen && Math.hypot(x - this.wagen.x, z - this.wagen.z) < 5.5);
    this.K = this.W = new Blus(Math.random, gras, (plek, straal) => (M.dak ? daken(M, plek, straal) : null));
    this.wacht = this.over(EERST);
    this.klok = this.maat = 0;
  }
  // geen gebouw waar je in kunt, maar de knop werkt hetzelfde
  binnen = false;
  uit() {}
  naarBuiten() {}
  over([a, b]) {
    return a + Math.random() * (b - a);
  }
  /** de auto, als die nu een brandweerwagen is */
  get wagen() {
    const v = this.op.R.vloot.auto;
    return v?.variant === 'brandwagen' && v.g.visible ? v : null;
  }
  get rijdt() {
    const { v } = this.op.R;
    return v && v === this.wagen ? v : null;
  }
  brand(nr) {
    this.gedeeld = false; // er blust een ander mee, zie samenblus.js
    this.boete = null; // wat je betaalde omdat je deze brand zelf veroorzaakte, zie verdwaald.js
    const { W, M, S, op } = this;
    laadBrandwagen(M).catch((e) => console.error(e));
    M.laadDak?.()?.catch((e) => console.error(e));
    try {
      this.beeld ||= new Blusbeeld(M, W, S, () => this.wagen);
    } catch (e) {
      // lukt het beeld niet, dan breekt er geen brand uit
      console.error(e);
      this.kapot = true;
      return false;
    }
    W.steekAan(op.R.v || S, nr);
    this.gemeld = 0;
    this.beeld.zet();
    this.G.brandweer?.('alarm');
    op.melding(t('Brand! In het dorp staat {0} in brand. Ga naar de brandweerkazerne.', WAT[W.plek.soort]()), 7000);
    return true;
  }
  weg() {
    this.W.rust();
    this.beeld?.zet();
    this.wacht = this.over(DAARNA);
    if (this.wagen) this.zetSirene(this.wagen, false);
    this.leverIn();
  }
  /** is er geen brand meer, dan gaat de wagen terug: je mag er niet mee blijven rondrijden */
  leverIn() {
    if (this.op.vrijRijden()) return;
    if (this.rijdt) this.op.lever();
    else this.wagen?.toon(false);
  }
  /** wat de knop hier doet */
  kan() {
    const { W, S, op } = this,
      { wagen, rijdt } = this;
    if (W.slang) return W.klaar ? null : W.water ? 'dicht' : 'open';
    if (rijdt) return W.brandt && Math.abs(rijdt.v) < 1.2 && this.dichtbij(rijdt) ? 'slang' : null;
    if (!op.vrij()) return null;
    const bij = wagen && this.vanWagen(wagen) < BIJ;
    if (bij) return W.brandt && this.dichtbij(wagen) ? 'slang' : W.brandt || op.vrijRijden() ? 'instap' : null;
    return W.brandt && Math.hypot(S.x - DEUR.x, S.z - DEUR.z) < BIJ_KAZERNE ? 'neem' : null;
  }
  /** brandt er iets waar de slang vanaf deze wagen bij kan? */
  dichtbij({ x, z }) {
    return this.W.naaste(x, z).ver < BLUSBAAR;
  }
  /** hoe ver sta je van de zijkant van de wagen? */
  vanWagen(v) {
    const { S } = this,
      s = Math.sin(v.kijk),
      c = Math.cos(v.kijk),
      dx = S.x - v.x,
      dz = S.z - v.z,
      [b, l] = v.voet;
    return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b), Math.max(0, Math.abs(dx * s + dz * c) - l)) + 2;
  }
  doe() {
    const wat = this.op.R.wacht ? null : this.kan(),
      { W, S, G, op } = this;
    if (!wat) return false;
    if (wat === 'neem' || wat === 'instap') this.stapIn();
    else if (wat === 'slang') {
      const { x, z } = W.naaste(S.x, S.z);
      if (this.rijdt) op.uitVoertuig();
      W.slang = true;
      // meteen de goede kant op kijken
      S.zet(S.x, S.z, Math.atan2(S.x - x, S.z - z), S.h);
      op.melding(t('Richt op het vuur en zet het water aan.'), 3500);
      G.brandweer?.('slang');
    } else {
      W.water = wat === 'open';
      G.brandweer?.(wat);
    }
    this.knopBij();
    return true;
  }
  /** achter het stuur, met zwaailicht en sirene als er brand is */
  async stapIn() {
    if (this.W.brandt) this.op.missie('brand');
    const v = await this.op.stapIn();
    if (v) this.zetSirene(v, this.W.brandt);
    return v;
  }
  /** een missie: is er geen brand, dan breekt er nu een uit; en je zit meteen in de wagen bij de kazerne */
  async begin() {
    const { W, S, op } = this;
    if (!op.R.vloot || this.kapot) return;
    if (!W.brandt && !this.brand()) return;
    if (this.rijdt) return;
    if (op.R.v && !op.uitVoertuig()) return;
    if (!op.vrij()) return;
    // de wagen staat voor de deur klaar, ook als hij net nog ergens anders stond
    this.wagen?.toon(false);
    S.zet(DEUR.x - DEUR.u[0] * 4, DEUR.z - DEUR.u[1] * 4, KIJK + Math.PI);
    await this.stapIn();
  }
  /** bij de brand gaat de sirene uit, maar blijven de lampen aan */
  zetSirene(v, aan) {
    v.sirene = aan;
    v.zwaai = aan || (this.W.brandt && this.W.naaste(v.x, v.z).ver < AANKOMST);
    this.op.bord();
  }
  sirene() {
    const v = this.rijdt;
    if (!v) return false;
    this.zetSirene(v, !v.sirene);
    return true;
  }
  /** voor het kaartje in beeld */
  stap() {
    const { W, S, op, rijdt, wagen } = this;
    if (!W.brandt)
      return { zin: t(W.plek ? 'Brand meester!' : 'Er is nu geen brand. Kies de missie om uit te rukken.') };
    // met de Chinook ga je water halen
    const zak = op.zak?.();
    if (zak) return zak;
    const hier = rijdt || (W.slang ? S : W.plek),
      vuur = W.naaste(hier.x, hier.z),
      naar = { x: vuur.x, z: vuur.z };
    if (W.slang)
      return {
        zin: t(W.water ? 'Richt op het vuur tot het uit is.' : 'Richt op het vuur en zet het water aan.'),
        naar,
        stap: [W.vuur.length - W.branden, W.vuur.length],
      };
    if (rijdt)
      return this.dichtbij(rijdt)
        ? { zin: t('Stop hier en pak de slang.'), naar }
        : { zin: t('Rijd naar de brand. De rook wijst je de weg.'), naar };
    if (wagen && this.dichtbij(wagen))
      return { zin: t('Pak de slang bij de brandweerwagen.'), naar: { x: wagen.x, z: wagen.z } };
    if (wagen && Math.hypot(S.x - wagen.x, S.z - wagen.z) < 60)
      return { zin: t('Stap in de brandweerwagen.'), naar: { x: wagen.x, z: wagen.z } };
    return { zin: t('Haal de brandweerwagen bij de kazerne.'), naar: { x: DEUR.x, z: DEUR.z } };
  }
  tik(dt) {
    const { W, S, G, op } = this,
      v = op.R.v;
    this.beeld?.schroei(dt);
    if (!W.plek) {
      if (this.rijdt) this.leverIn();
      if (this.kapot || op.bezig() || !(op.vrij() || v)) return;
      this.wacht -= dt;
      if (this.wacht < 0 && op.R.vloot.auto) this.brand();
      return this.knopBij();
    }
    // in een ander voertuig of binnen kun je geen slang vasthouden
    if (W.slang && (v || !op.vrij())) W.slang = W.water = false;
    const { wagen, rijdt } = this;
    for (const w of W.tik(dt, S, wagen)) {
      if (w[0] === 'raak') {
        this.beeld.stoom(w[1], w[2], w[3]);
        if (Math.random() < 0.3) G.brandweer?.('sis');
      } else if (w[0] === 'uitgeblust') G.brandweer?.('raam');
      else if (w[0] === 'groter') this.groter(w[1]);
      else if (w[0] === 'strak') op.melding(t('De slang is niet langer. Zet de wagen dichterbij.'), 3500);
      else if (w[0] === 'klaar') this.klaar(w[1]);
    }
    // ook wie met de brand van een ander meedoet hoort dit
    const n = W.panden.length;
    if (n > this.gemeld) for (const k of MELD) if (k > this.gemeld && k <= n) this.pand(k);
    this.gemeld = n;
    if (rijdt) {
      const er = W.naaste(rijdt.x, rijdt.z).ver < AANKOMST;
      if (er && !this.er && rijdt.sirene) this.zetSirene(rijdt, false);
      this.er = er;
    }
    this.geluid(dt);
    this.beeld.tik(dt);
    // het ding wordt weggehaald als jij uit de buurt bent
    const ver = W.ver(v?.x ?? S.x, v?.z ?? S.z);
    if ((W.klaar && ver > 160) || (!W.klaar && W.tijd > OUD && ver > 400 && !rijdt)) this.weg();
    this.knopBij();
  }
  /** het vuur heeft er een stuk gras bij; alleen wie ermee bezig is hoort het */
  groter(n) {
    const { W, S, G, op } = this,
      { x, z } = op.R.v || S;
    if (![1, 8].includes(n) || !(this.wagen || W.ver(x, z) < 150)) return;
    op.melding(
      n === 1
        ? t('Het gras vat vlam! Blus snel, het vuur breidt zich uit.')
        : t('De brand is nu veel groter. Schiet op!'),
      5000,
    );
    G.brandweer?.('alarm');
  }
  /** het vuur sloeg over op een gebouw: dat gaat het hele dorp aan */
  pand(n) {
    const { G, op } = this,
      zin = {
        1: t('Het vuur slaat over op een gebouw! Blus het met de brandweerwagen of de Chinook.'),
        5: t('Al vijf gebouwen in brand. Elke druppel water houdt het vuur tegen.'),
        15: t('Een hele buurt staat in brand! Haal water met de Chinook.'),
        [PAND.meest]: t('Een groot deel van het dorp staat in brand!'),
      }[n];
    if (!zin || op.bezig()) return;
    op.melding(zin, 6000);
    G.brandweer?.('alarm');
  }
  geluid(dt) {
    const { W, S, G, wagen, rijdt } = this;
    this.klok += dt;
    if (this.klok < 0.2) return;
    this.klok = 0;
    this.maat = (this.maat + 1) % 8;
    if (this.maat % 4 === 0 && wagen?.sirene && rijdt) G.brandweer?.(this.maat ? 'laag' : 'hoog');
    if (W.water) G.brandweer?.('straal');
    if (W.branden && W.ver(S.x, S.z) < 32 && Math.random() < 0.6) G.brandweer?.('knetter');
  }
  klaar(sterren) {
    const { W, G, op } = this;
    W.slang = W.water = false;
    if (this.wagen) this.zetSirene(this.wagen, false);
    G.brandweer?.('klaar');
    const eigen = this.boete !== null,
      // in een kamer kan een ander hem hebben geblust, dan verdien jij niets
      hielp = !(W.gast || this.gedeeld) || W.vuur.reduce((s, f) => s + f.weg, 0) > HIELP,
      geld = !hielp ? 0 : eigen ? op.terug(this.boete) : op.loon(sterren),
      zin = '★'.repeat(sterren) + '☆'.repeat(3 - sterren) + ' ' + t('Brand meester!');
    this.boete = null;
    op.melding(
      geld ? zin + ' ' + t(eigen ? 'Je krijgt je boete van {0} terug.' : 'Je verdient {0}.', bedrag(geld)) : zin,
      6000,
    );
  }
  knopBij() {
    const { op } = this,
      wat = op.R.wacht || op.bezig() ? null : this.kan();
    if (op.knop.hidden !== !wat) op.knop.hidden = !wat;
    if (wat && this.wat !== wat) op.knop.firstElementChild.textContent = KNOP[wat]();
    this.wat = wat;
  }
}
