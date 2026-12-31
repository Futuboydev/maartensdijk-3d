// De slagerij van 1906 in en uit lopen en er zelf worst of paté maken: knoopt slagerij.js, het beeld, het geluid, de knop, de
// meter en het loon aan elkaar. Zet ook de buitenkant in het dorp.
import { bijTaal, getal, t } from './taal.js';
import { AANTAL, naarDorp, Slagerij, STAPTAL, stoepVast } from './slagerij.js';
import { Slagerijbeeld } from './slagerijbeeld.js';
import { kruidnaam, productnaam } from './slagerijplaat.js';
import { laadModel } from './voertuig.js';

const SLEUTEL = 'md_slagerij',
  pate = (W) => W.p === 1;

/** wat je nu moet doen, per fase uit slagerij.js */
const ZIN = {
  jas: () => t('Trek een schone jas en een haarnet aan.'),
  was: () => t('Was je handen bij de wasbak.'),
  wast: () => t('Goed inzepen.'),
  kies: () => t('Kies op het scherm wat je maakt.'),
  krat: (W) =>
    pate(W)
      ? t('Haal een blauw krat met varkensvlees uit de koelcel.')
      : t('Haal een rood krat met rundvlees uit de koelcel.'),
  molen: () => t('Leg het vlees in de gehaktmolen.'),
  maalt: () => t('De molen maalt het vlees.'),
  bak: () => t('Pak de bak met gehakt.'),
  stort: () => t('Rijd de bak naar de Tumbler.'),
  kruid: (W) => t('Pak de kruiden van het recept. Nog {0}.', W.product.kruiden.length - W.in.length),
  start: () => t('Zet de Tumbler aan.'),
  mengt: () => t('Stop de Tumbler als de wijzer in het groen staat.'),
  leegt: () => t('De Tumbler loopt leeg.'),
  bak2: () => t('Pak de bak weer.'),
  vuller: () => t('Rijd de bak naar de vulmachine.'),
  vul: (W) =>
    pate(W)
      ? t('Vul bakje {0} van de {1}.', W.maten.length + 1, AANTAL)
      : t('Vul worst {0} van de {1}.', W.maten.length + 1, AANTAL),
  vult: () => t('Stop als de wijzer in het groen staat.'),
  rek: (W) => (pate(W) ? t('Pak het blad met bakjes.') : t('Pak de stok met worsten.')),
  hang: (W) => (pate(W) ? t('Zet de paté in de oven.') : t('Hang de worsten in de rookkast.')),
  rookt: () => t('Haal ze eruit als de wijzer in het groen staat.'),
  snij: () => t('Breng ze naar de snijmachine.'),
  snijdt: () => t('De machine snijdt plakken.'),
  sluit: () => t('Sluit het deksel van de vacuümmachine.'),
  zuigt: () => t('De lucht gaat eruit.'),
  doos: () => t('Pak de doos.'),
  zet: () => t('Zet de doos op de pallet bij de grote deur.'),
};
const KNOP = {
  jas: () => t('Trek de jas aan'),
  was: () => t('Was je handen'),
  kies: (W, i) => t('Maak {0}', productnaam(i).toLowerCase()),
  krat: (W, v) => (v === 'rund' ? t('Pak rundvlees') : t('Pak varkensvlees')),
  molen: () => t('Leg het vlees erin'),
  bak: () => t('Pak de bak'),
  stort: () => t('Vul de Tumbler'),
  kruid: (W, k) => t('Pak {0}', kruidnaam(k).toLowerCase()),
  start: () => t('Start de Tumbler'),
  stop: () => t('Stop!'),
  vuller: () => t('Vul de machine'),
  vul: () => t('Begin met vullen'),
  knip: () => t('Stop!'),
  rek: (W) => (pate(W) ? t('Pak de bakjes') : t('Pak de worsten')),
  hang: (W) => (pate(W) ? t('Zet ze erin') : t('Hang ze erin')),
  haal: () => t('Haal ze eruit!'),
  snij: () => t('Snijd ze'),
  sluit: () => t('Sluit het deksel'),
  doos: () => t('Pak de doos'),
  zet: () => t('Zet de doos neer'),
};
/** naam en stand van de meter: [naam, tekst bij wijzer m] */
const METER = {
  mengt: () => [t('Tumbler · temperatuur'), (m) => getal(-1 + 9 * m, 1) + ' °C'],
  worst: () => [t('Lengte'), (m) => Math.round(78 * m) + ' cm'],
  vorm: () => [t('Vulling'), (m) => Math.round(108 * m) + ' %'],
  roken: () => [t('Rook'), (m) => Math.round(100 * m) + ' %'],
  garen: () => [t('In het midden'), (m) => Math.round(6 + 92 * m) + ' °C'],
};
/** waar het gebeurt, in maten van de hal: naar binnen, naar rechts en hoogte. Begint er iets, dan draai je daar rustig heen */
const BLIK = {
  wast: [1.7, 2.7, 1.05],
  maalt: [10.3, -1.8, 1.05],
  kruid: [13.55, -2.3, 1.4],
  mengt: [13.45, -1.78, 1],
  leegt: [12.9, -1.3, 0.95],
  vult: [14.75, 4.35, 0.98],
  rookt: [14.5, 10.1, 1.45],
  snijdt: [10.3, 10.5, 1.05],
  sluit: [8.6, 10.5, 1.05],
  doos: [8.05, 10.45, 1],
};

export class Slagerijbezoek {
  /** op = { melding(tekst, ms), deur(plek, binnen), fietsWeg(), knop: element, vrij(), loon(som, tekst), missie(id) } */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    this.K = new Slagerij();
    this.meter = document.querySelector('#werkmeter');
    [this.kop, this.balk] = this.meter.children;
    [this.vak, this.naald] = this.balk.children;
    this.klok = 0;
    try {
      this.sleutel = op.bewaar?.sandbox ? SLEUTEL.replace('md_', 'md_sandbox_') : SLEUTEL;
      const oud = JSON.parse(localStorage.getItem(this.sleutel));
      if (Array.isArray(oud)) this.K.best = [0, 1].map((i) => Math.max(0, Math.min(4, Number(oud[i]) || 0)));
    } catch {}
    this.buiten();
    bijTaal(() => {
      this.wat = null;
      this.beeld?.taal();
    });
  }
  /** de gevel aan de Industrieweg; het land buiten het dorp komt pas later binnen */
  async buiten() {
    const { M } = this;
    try {
      const { delen } = await M.L.json('slagerij.json');
      for (const b of await M.L.bin('slagerij.bin', delen)) M.blok(b);
      const was = M.muurBij;
      M.muurBij = (x, z, h) => was?.call(M, x, z, h) || stoepVast(x, z, h);
    } catch (e) {
      console.error(e);
    }
  }
  get binnen() {
    return this.K.binnen;
  }
  zin() {
    return ZIN[this.K.fase](this.K);
  }
  /** voor het kaartje van de missie: wat je nu moet doen en waar */
  missie() {
    const [l, r] = this.K.doel,
      [x, z] = naarDorp(l, r);
    return { zin: this.zin(), naar: { x, z }, stap: [this.K.stap - 1, STAPTAL], dichtbij: true };
  }
  /** de knop in beeld, of de toets E; geeft of er iets gebeurde */
  doe() {
    const { K, S, G, op } = this;
    if (!op.vrij()) return false;
    const w = K.doe(S);
    if (!w) return false;
    const [wat, keuze] = w;
    G.slagerij?.(wat, keuze);
    if (wat === 'verkeerd')
      op.melding(
        keuze === 'rund'
          ? t('Dat is rundvlees. Voor paté heb je varkensvlees nodig, in het blauwe krat.')
          : t('Dat is varkensvlees. Voor ossenworst heb je rundvlees nodig, in het rode krat.'),
        3600,
      );
    else if (wat === 'fout')
      op.melding(t('{0} hoort er niet in. Kijk op het scherm wat er wel in moet.', kruidnaam(keuze)), 3600);
    else if (wat === 'stop' || wat === 'knip' || wat === 'haal') this.oordeel(wat, keuze);
    else if (wat === 'zet') this.klaar(...w.slice(1));
    this.knopBij();
    return true;
  }
  oordeel(wat, punt) {
    const { K, op } = this,
      laat = (wat === 'stop' ? K.meter : wat === 'knip' ? K.maten.at(-1) : K.gaar) > 0.66;
    if (punt === 1) return op.melding(t('Precies goed!'), 1500);
    const zin = {
      stop: [t('Te vroeg: het is nog niet goed gemengd.'), t('Te laat: het vet wordt zacht.')],
      knip: pate(K)
        ? [t('Dat bakje is niet vol.'), t('Dat bakje loopt over.')]
        : [t('Die worst is te kort.'), t('Die worst is te lang.')],
      haal: pate(K)
        ? [t('Nog niet helemaal gaar.'), t('Iets te lang in de oven.')]
        : [t('Nog wat bleek.'), t('Iets te lang gerookt.')],
    }[wat][laat ? 1 : 0];
    op.melding(punt ? t('Bijna goed. {0}', zin) : zin, 2600);
  }
  in() {
    const { K, M, S, op } = this;
    try {
      this.beeld ||= new Slagerijbeeld(M, K, S, () => this.zin());
    } catch (e) {
      // lukt de binnenkant niet, dan blijft de deur gewoon dicht
      console.error(e);
      this.kapot = true;
      return;
    }
    this.volk();
    if (S.fiets) op.fietsWeg();
    K.binnen = true;
    M.zaal = this.beeld;
    S.zaal = K.vast;
    this.beeld.tik(0.01);
    op.deur(K.bijDeur(true), true);
    op.missie?.('werk');
    this.G.deur?.();
    op.melding(t('Welkom bij 1906. Trek eerst een schone jas aan. De groene ring op de vloer wijst je de weg.'), 6000);
  }
  /** de collega's komen er later bij; lukt dat niet, dan werk je alleen */
  async volk() {
    if (this.haalt) return;
    this.haalt = true;
    try {
      this.beeld.volk(await laadModel(this.M.L, 'speler'));
    } catch (e) {
      console.error(e);
    }
  }
  /** meteen naar buiten, zonder verplaatsen: ook als je via de kaart weggaat */
  uit() {
    if (!this.K.binnen) return;
    const { K } = this;
    K.binnen = K.schoon = false;
    K.open = K.perron = K.wacht = 0;
    K.opnieuw();
    this.G.slagerijMotor?.(0);
    this.M.zaal = this.S.zaal = null;
    this.M.belVers = true;
    this.op.knop.hidden = this.meter.hidden = true;
  }
  naarBuiten() {
    if (!this.K.binnen) return;
    const bezig = this.K.stap > 2;
    this.uit();
    this.op.deur(this.K.bijDeur(false), false);
    this.G.deur?.();
    if (bezig) this.op.melding(t('Je bent weggelopen. De volgende keer begin je opnieuw.'), 3000);
  }
  tik(dt) {
    const { K, S, G, op } = this;
    if (this.kapot || (!K.binnen && !op.vrij())) return;
    for (const w of K.tik(dt, S)) {
      if (w === 'in') this.in();
      else if (w === 'uit') return this.naarBuiten();
      else if (w[0] === 'telaat') this.oordeel({ meng: 'stop', vul: 'knip', kast: 'haal' }[w[1]], w[2]);
      else G.slagerij?.(w);
    }
    if (!K.binnen) {
      if (!this.gezien && K.dichtbij(S.x, S.z)) {
        this.gezien = true;
        op.melding(t('Nummer 40, de slagerij van 1906. Loop door de glazen deur naar binnen.'), 4200);
      }
      return;
    }
    // wat je hoort draaien: de molen laag, de Tumbler hoog, de rest zacht
    const draait = { maalt: [0.9, 58], mengt: [1, 118], leegt: [0.4, 70], snijdt: [0.55, 96], vult: [0.4, 46] }[K.fase];
    G.slagerijMotor?.(...(draait || [0.08, 50]));
    if ((this.klok += dt) > 0.24) {
      this.klok = 0;
      if (['wast', 'zuigt', 'rookt', 'snijdt', 'maalt'].includes(K.fase)) G.slagerij?.('_' + K.fase);
    }
    this.meekijken(dt);
    this.beeld.tik(dt);
    this.knopBij();
  }
  /** draai naar wat er begint, tot je zelf rondkijkt of wegloopt */
  meekijken(dt) {
    const { K, S } = this,
      punt = BLIK[K.fase];
    if (K.fase !== this.fase) {
      this.fase = K.fase;
      this.blik = punt && { nog: 1 };
    }
    const b = this.blik;
    if (!b) return;
    const zelf = b.kijk !== undefined && Math.abs(S.kijk - b.kijk) + Math.abs(S.hoogte - b.hoogte) > 0.01,
      [x, z] = naarDorp(punt[0], punt[1]),
      [dx, dz] = [x - S.x, z - S.z],
      ver = Math.hypot(dx, dz);
    if ((b.nog -= dt) < 0 || zelf || Math.hypot(S.vx, S.vz) > 0.4 || ver < 0.3 || ver > 3.5) {
      this.blik = null;
      return;
    }
    const om = Math.atan2(-dx, -dz) - S.kijk,
      deel = 1 - Math.exp(-6 * dt);
    S.kijk += deel * Math.atan2(Math.sin(om), Math.cos(om));
    S.hoogte += deel * (Math.atan2(punt[2] - S.oog, ver) - S.hoogte);
    [b.kijk, b.hoogte] = [S.kijk, S.hoogte];
  }
  klaar(p, punten, som, record) {
    const { K, op } = this,
      sterren = 1 + Math.round(punten);
    op.loon?.(som, t('{0} met {1} van de 5 sterren', productnaam(p), sterren));
    if (!op.loon) op.melding(t('{0} met {1} van de 5 sterren', productnaam(p), sterren), 5000);
    if (!record) return;
    try {
      localStorage.setItem(this.sleutel, JSON.stringify(K.best));
    } catch {}
  }
  knopBij() {
    const { K, S, op, meter } = this,
      w = op.vrij() ? K.kan(S) : null,
      wat = w && w.join() + K.p;
    if (op.knop.hidden !== !w) op.knop.hidden = !w;
    if (w && this.wat !== wat) op.knop.firstElementChild.textContent = KNOP[w[0]](K, w[1]);
    this.wat = wat;
    const loopt = ['mengt', 'vult', 'rookt'].includes(K.fase);
    if (meter.hidden === loopt) meter.hidden = !loopt;
    if (!loopt) return;
    const soort =
        K.fase === 'mengt' ? 'mengt' : K.fase === 'vult' ? (pate(K) ? 'vorm' : 'worst') : pate(K) ? 'garen' : 'roken',
      [naam, tekst] = METER[soort](),
      [a, b] = K.groen;
    this.kop.textContent = naam + ' · ' + tekst(K.meter);
    this.vak.style.left = a * 100 + '%';
    this.vak.style.width = (b - a) * 100 + '%';
    this.naald.style.left = K.meter * 100 + '%';
  }
}
