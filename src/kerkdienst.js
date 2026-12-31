// De zondagse kerkdienst in de Dorpskerk: knoopt zondag.js, de mensen, de stem van de dominee, het orgel, de collecte en de knoppen
// aan elkaar. Alles is spelgeld. De geboden zijn kort en in eigen woorden naverteld.
import { DEUR, PREEK, naarDorp, naarKerk } from './kerk.js';
import { frequentie, Orgelspel, REGISTERS } from './orgel.js';
import { bedrag } from './saldobalk.js';
import { t } from './taal.js';
import { Dienst, PLAATS, Week } from './zondag.js';

const GEBODEN = [
    [() => t('Het eerste gebod'), () => t('Vereer geen andere goden. Er is er maar één.')],
    [() => t('Het tweede gebod'), () => t('Maak geen beeld van God om voor te knielen.')],
    [() => t('Het derde gebod'), () => t('Gebruik de naam van God niet zomaar.')],
    [() => t('Het vierde gebod'), () => t('Werk zes dagen. De zevende dag is om te rusten.')],
    [() => t('Het vijfde gebod'), () => t('Heb respect voor je vader en je moeder.')],
    [() => t('Het zesde gebod'), () => t('Je zult niet doden.')],
    [() => t('Het zevende gebod'), () => t('Blijf trouw aan degene met wie je getrouwd bent.')],
    [() => t('Het achtste gebod'), () => t('Je zult niet stelen.')],
    [() => t('Het negende gebod'), () => t('Vertel geen leugens over een ander.')],
    [() => t('Het tiende gebod'), () => t('Wees niet jaloers op wat een ander heeft.')],
  ],
  OOG = 1.27,
  SPEELT = REGISTERS.filter((r) => ['prestant', 'fluit'].includes(r.id));

export class Kerkdienst {
  /**
   * op = { bewaar, kas = Progressie, gids = Verteller, G, S, melding, klok() = Dagklok, binnen() = ben je in de kerk,
   * rustig() = je speelt geen orgel, mensen() = belofte van een Kerkgangers, missies(), dag() = de dag in beeld, stil() = de melding weg, ververs(), balk = element, knop = element }
   */
  constructor(op) {
    this.op = op;
    this.week = new Week(op.bewaar.lees('week', null), (s) => op.bewaar.zet('week', s));
    this.D = new Dienst();
    this.dag = this.speelt = this.sinds = 0;
    [this.vraag, this.geef, this.niets] = ['output', '.geef', '.niets'].map((s) => op.balk.querySelector(s));
    this.geef.onclick = () => this.antwoord(true);
    this.niets.onclick = () => this.antwoord(false);
    this.spel = new Orgelspel({
      aan: (n, laag) => op.G.orgelAan('dienst' + laag + n, frequentie(n), SPEELT),
      uit: (n, laag) => op.G.orgelUit('dienst' + laag + n),
      wijs() {},
      klaar() {},
    });
  }
  get zit() {
    return this.D.zit;
  }
  /** is er vandaag een dienst waar je nu heen kunt */
  get open() {
    return this.week.open(this.op.klok());
  }
  opStoel() {
    const [x, z] = naarDorp(PLAATS.l + 0.04, PLAATS.r);
    return { x, y: OOG, z };
  }
  /** wat het missiekaartje zegt */
  stap() {
    const { week } = this;
    if (this.open) return { zin: t('Het is zondag. Ga naar de kerk.'), naar: { x: DEUR.x, z: DEUR.z } };
    if (week.zondag) return { zin: t('Het is zondag. De kerk is open van 7 tot 22 uur.') };
    return {
      zin:
        week.nog === 1
          ? t('Morgen is het zondag.')
          : t('Vandaag is het {0}. Nog {1} dagen tot zondag.', t(week.naam), week.nog),
    };
  }
  /** de kerk uit: de dienst is voorbij, en de volgende keer begint hij opnieuw */
  uit() {
    const { D, op } = this;
    this.stilte();
    D.stop();
    this.volk?.toon(false);
    op.balk.hidden = op.knop.hidden = true;
    document.body.classList.remove('dienst');
  }
  stilte() {
    this.op.gids.weg();
    this.spel.stop();
  }
  /** knop of toets E; geeft of er iets gebeurde */
  doe() {
    const { D, op } = this;
    if (!op.binnen() || !op.rustig()) return false;
    if (D.fase === 'vraag') return this.antwoord(true);
    if (D.zit) {
      D.opstaan();
      this.stilte();
      op.S.zet(...naarDorp(PLAATS.l, 0), op.S.kijk);
    } else {
      if (!D.mag(...naarKerk(op.S.x, op.S.z))) return false;
      op.S.stop();
      op.gids.wek();
      const [a, b] = naarDorp(PREEK.l, PREEK.r),
        q = this.opStoel();
      op.S.kijk = Math.atan2(q.x - a, q.z - b);
      op.S.hoogte = 0.06;
      op.stil();
      D.zitten();
    }
    this.knoppen();
    return true;
  }
  toets(code) {
    if (this.D.fase !== 'vraag' || (code !== 'KeyE' && code !== 'KeyQ')) return false;
    this.antwoord(code === 'KeyE');
    return true;
  }
  antwoord(ja) {
    const { D, op } = this,
      { kas } = op;
    // wie net op E drukte om iets anders te doen, geeft niet per ongeluk
    if (D.fase !== 'vraag' || (ja && this.sinds < 0.8)) return true;
    if (ja) {
      const n = kas.sandbox ? 0 : kas.collecte(this.dag, this.som);
      op.ververs();
      op.melding(n ? t('Dank je wel! Je gaf {0}.', bedrag(n)) : t('Dank je wel!'), 3200);
      if (n) op.G.munt?.();
    }
    D.antwoord();
    this.knoppen();
    return true;
  }
  knoppen() {
    const { D, op } = this,
      vraagt = D.fase === 'vraag',
      mag = op.binnen() && op.rustig() && (D.zit || D.mag(...naarKerk(op.S.x, op.S.z)));
    op.knop.hidden = !mag || vraagt;
    if (mag) op.knop.firstElementChild.textContent = D.zit ? t('Sta op') : t('Ga zitten');
    op.balk.hidden = !vraagt;
    document.body.classList.toggle('dienst', D.zit);
  }
  vol() {
    if (this.haalt) return;
    this.haalt = true;
    this.op
      .mensen()
      .then((v) => (this.volk = v))
      // zonder mensen is er gewoon geen dienst
      .catch((e) => console.error(e));
  }
  tik(dt) {
    const { D, op, week, spel } = this,
      { gids } = op;
    if (week.tik(dt, op.klok()) || this.naam !== week.naam) {
      this.naam = week.naam;
      op.dag();
    }
    const { open } = this;
    // even wachten na het begin, anders valt de melding weg achter de uitleg bij het begin
    if ((this.speelt += dt) > 5 && open !== this.was) {
      if (open) this.roep();
      else if (this.was) this.stilaan();
      this.was = open;
    }
    if (!op.binnen()) return;
    if (D.fase === 'leeg') {
      if (!open || !op.rustig()) return;
      if (!this.volk) return this.vol();
      D.begin();
      this.dag = week.dag;
      this.volk.toon(true);
      op.melding(t('De dienst begint zo. Rechts van het pad is nog een plek vrij.'), 5200);
    }
    if (D.zit) {
      gids.tik(dt);
      spel.tik(dt);
    }
    const praat = !!gids.halte && gids.over > 0;
    this.gebeurt(D.tik(dt, !praat && !gids.zin));
    if (D.zit && D.zak && !spel.bezig) spel.begin('vreugde', 'voor');
    if (!D.zak && spel.bezig) spel.stop();
    this.sinds += dt;
    this.volk.tik(dt, D, praat);
    this.knoppen();
  }
  gebeurt(w) {
    const { op, D } = this,
      { kas } = op;
    if (w === 'welkom')
      op.gids.vertel({
        naam: t('De dominee'),
        tekst: t('Goedemorgen allemaal, en welkom in de Dorpskerk. Ik lees de Tien Geboden.'),
        duur: 7,
      });
    else if (w === 'gebod') op.gids.vertel({ naam: GEBODEN[D.nr][0](), tekst: GEBODEN[D.nr][1](), duur: 5.5 });
    else if (w === 'collecte')
      op.gids.vertel({ naam: t('De dominee'), tekst: t('Dan nu de collecte. De collectezak komt langs.'), duur: 4 });
    else if (w === 'slot')
      op.gids.vertel({
        naam: t('De dominee'),
        tekst: t('Dank jullie wel. Ik wens iedereen een mooie zondag.'),
        duur: 5,
      });
    else if (w === 'na') op.melding(t('De dienst is afgelopen. Je mag opstaan en naar buiten lopen.'), 5200);
    else if (w === 'verder') op.melding(t('De collectezak gaat verder.'), 2400);
    else if (w === 'vraag') {
      op.gids.weg();
      this.sinds = 0;
      this.som = kas.collectegeld;
      const gaf = kas.gaf(this.dag);
      if (gaf || (!this.som && !kas.sandbox)) {
        op.melding(
          gaf ? t('Je hebt vandaag al gegeven. De zak gaat verder.') : t('Je hebt niets om te geven. Dat geeft niet.'),
          3600,
        );
        D.antwoord();
        return;
      }
      this.vraag.textContent = kas.sandbox
        ? t('In Sandbox kost geven niets.')
        : t('Je hebt {0} en houdt {1} over.', bedrag(kas.geld), bedrag(kas.geld - this.som));
      this.geef.firstElementChild.textContent = kas.sandbox ? t('Geef iets') : t('Geef {0}', bedrag(this.som));
    }
  }
  /** het is zondag: de klok luidt en je krijgt een route, als je niet al met iets bezig bent */
  roep() {
    const { op } = this,
      mi = op.missies();
    if (op.binnen()) return;
    op.melding(t('Het is zondag, ga naar de kerk'), 6500);
    op.G.klok?.(4, DEUR.x, DEUR.z);
    if (mi && (!mi.volgt || mi.klaar(mi.volgt))) {
      this.zelf = true;
      mi.volg('kerk', true);
    }
  }
  /** de zondag is om: het kaartje dat we zelf neerzetten gaat weer weg */
  stilaan() {
    const mi = this.op.missies();
    if (this.zelf && mi?.volgt === 'kerk') mi.volg(null, true);
    this.zelf = false;
  }
}
