import { t } from './taal.js';
import { KLEUREN, PLEK } from './samen.js';
import { Dorpsvenster, knop, tekst, zoek } from './dorpsvenster.js';
import {
  RONDEN,
  DOEL,
  BOUW,
  woonhuur,
  WIJKEN,
  GEBOUW,
  PRIJS,
  partij,
  stand,
  leesPartij,
  ronde,
  beurt,
  prijs,
  levering,
  huur,
  overname,
  vermogen,
  totaal,
  opties,
  zet,
  denk,
} from './strategie.js';

const naam = (id) => t(KLEUREN[id][0]);
const acties = {
  park: 'Park',
  werk: 'Werken',
  oogst: 'Oogsten',
  maak: 'Produceren',
  lever: 'Bezorgen',
  woon: 'Woningen',
  akker: 'Boerderij',
  bouw: 'Fabriek',
  groei: 'Uitbreiden',
  koop: 'Overnemen',
  sper: 'Blokkeren',
  help: 'Geld geven',
  deel: 'Krat geven',
  samen: 'Samen leveren',
};
const terrein = [...BOUW, 'groei', 'koop'],
  overleg = ['help', 'deel', 'sper', 'samen'];

// Een rij huisjes, akkers, loodsen of bomen per wijk. Alleen eigen tekenvormen.
function wijkbeeld(el, w) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 90 32');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('bouwbeeld');
  const boom =
    '<path fill="#775644" d="M12 19h3v10h-3z"/><path fill="#357554" d="M13 1C-1 16 3 26 13 24C24 26 26 16 13 1"/><path fill="#6ba862" d="M13 1Q7 17 13 24C3 26-1 16 13 1"/>';
  const huis =
    '<path fill="#f3e5b7" d="M2 28V15l9-10 9 10v13z"/><path fill="#ab8961" d="M20 28V15l8-5v14z"/><path fill="currentColor" d="M0 16L10 4l9-3 11 10-10 6-10-9-8 9z"/><path fill="#234a56" d="M6 22v-5h4v5zm6 6V17h5v11zm10-6v-5l4-2v5z"/>';
  const molen =
    '<path fill="#daa345" d="M0 22l13-6 17 5-11 9z"/><path stroke="#905a30" d="M6 24l12-6M11 26l12-6m-7 8 11-7"/><path fill="#fcf1d6" d="M4 20l5-14h7l4 14z"/><path fill="currentColor" d="M6 7l7-7 6 7z"/><path stroke="#234a56" stroke-width="2.4" d="M5 2l16 16M5 18L21 2"/>';
  const loods =
    '<path fill="#a4573c" d="M20 23V2h5v21z"/><path fill="#426073" d="M20 6h5v2h-5z"/><path fill="currentColor" d="M1 28V16l9-6v6l9-6v6l9-6v18z"/><path fill="#f5efc9" d="M4 24v-5h4v5zm9 0v-5h4v5zm9 0v-5h4v5z"/>';
  const tekening = [huis, molen, loods, boom][w.type];
  svg.innerHTML =
    '<ellipse cx="45" cy="27" rx="' +
    w.laag * 14 +
    '" ry="3" fill="#204b3a" opacity=".17"/>' +
    Array.from(
      { length: w.laag },
      (_, j) => '<g transform="translate(' + (30 + (j - (w.laag - 1) / 2) * 29) + ' 0)">' + tekening + '</g>',
    ).join('');
  el.append(svg);
}
export class Dorpsraad extends Dorpsvenster {
  constructor({ SM, open, melding, chat }) {
    super(open);
    Object.assign(this, { SM, melding, chat });
    this.d.id = 'dorpsraad';
    this.aantal = 1;
    this.samen = false;
    this.vak = 5;
    this.nummer = 0;
  }
  get ik() {
    return this.SM.aan ? this.SM.id : 0;
  }
  get ids() {
    return this.SM.aan ? this.SM.spelers.map((p) => p.id) : [0];
  }
  bij() {
    const code = this.SM.aan ? this.SM.code : null;
    if (this.code !== code) {
      this.g = null;
      this.code = code;
      zoek('#sm_raad').textContent = t('Dorpsraad');
      this.laatste = null;
      if (this.d.open) this.d.close();
    }
    const ids = this.ids.join();
    if (ids !== this.laatste) {
      this.laatste = ids;
      if (!this.ik && this.g) this.verder();
      else if (this.d.open) this.start();
    }
  }
  hart() {
    if (!this.ik && this.g && this.SM.aan) {
      this.SM.lijn.stuurZet(stand(this.g));
      if (beurt(this.g)?.id && performance.now() - this.sinds > 45000 && !this.magHelpen) {
        this.magHelpen = true;
        if (this.d.open) this.start();
      }
    }
  }
  hoor(id, b) {
    if (!this.SM.aan) return;
    if (!this.ik) {
      const g = this.g;
      if (g && b.length === 4 && b[0] === g.nummer && b[1] === g.zetten.length && zet(g, id, b[2], b[3])) this.verder();
      return;
    }
    if (
      id !== 0 ||
      b.length !== 5 ||
      (this.g && (b[0] < this.g.nummer || (b[0] === this.g.nummer && b[4].length <= this.g.zetten.length)))
    )
      return;
    const g = leesPartij(b);
    if (!g) return;
    this.g = g;
    this.nieuw();
  }
  nieuw() {
    const aanZet = beurt(this.g)?.id === this.ik;
    zoek('#sm_raad').textContent = aanZet ? t('Dorpsraad · jouw beurt') : t('Dorpsraad');
    if (this.d.open) this.start();
    else if (aanZet || !beurt(this.g))
      this.melding(aanZet ? t('Jouw beurt! Open Dorp → Dorpsraad.') : t('Eindstand in de Dorpsraad'), 4800);
  }
  verder() {
    const g = this.g,
      ids = this.ids;
    // Bij vertrek valt een robot in. Ook tijdens het wachten kan iedereen het bord sluiten.
    while (beurt(g) && (!ids.includes(beurt(g).id) || beurt(g).robot)) {
      const p = beurt(g);
      if (!zet(g, p.id, ...denk(g))) break;
    }
    this.sinds = performance.now();
    this.magHelpen = false;
    if (this.SM.aan) this.SM.lijn.stuurZet(stand(g));
    this.nieuw();
  }
  doe(actie, i) {
    const g = this.g;
    if (this.ik) this.SM.lijn.stuurZet([g.nummer, g.zetten.length, actie, i]);
    else if (zet(g, 0, actie, i)) this.verder();
  }
  start() {
    const d = this.toon(t('Dorpsraad'));
    if (this.g) return this.bord(d, this.g);
    const ids = this.ids,
      ruimte = PLEK - ids.length;
    tekst(d, 'h3', t('Bouw je eigen Maartensdijk'));
    tekst(
      d,
      'p',
      t('14 rondes · €500 startgeld per speler. De wedstrijd heeft een eigen kas en verandert je spaargeld niet.'),
    );
    if (this.ik) {
      tekst(d, 'p', t('De kamermaker kiest de spelvorm en start het spel.'));
      return;
    }
    this.aantal = Math.min(ruimte, Math.max(ids.length === 1 ? 1 : 0, this.aantal));
    const groep = tekst(d, 'div', null, 'keuzes');
    for (const s of [false, true]) {
      const k = knop(
        groep,
        s ? t('Samenwerken') : t('Tegen elkaar'),
        () => {
          this.samen = s;
          this.start();
        },
        s
          ? t('Haal samen gemiddeld €{0} vermogen per speler.', DOEL)
          : t('Het hoogste vermogen wint. Neem buurwijken over of blokkeer een levering.'),
      );
      k.setAttribute('aria-pressed', String(s === this.samen));
    }
    tekst(d, 'h3', t('Spelers: {0} · Robots: {1}', ids.length, this.aantal));
    const rij = tekst(d, 'div', null, 'aantallen');
    for (let i = ids.length === 1 ? 1 : 0; i <= ruimte; i++) {
      const k = knop(rij, i, () => {
        this.aantal = i;
        this.start();
      });
      k.setAttribute('aria-pressed', String(i === this.aantal));
    }
    tekst(
      d,
      'p',
      t(
        'Robots kiezen zelf tussen vastgoed, landbouw en handel. In een kamer speelt iedereen mee die bij de start aanwezig is.',
      ),
    );
    knop(d, t('Partij starten'), () => {
      this.g = partij((this.nummer = Math.max(Date.now(), this.nummer + 1)), this.ids, this.aantal, this.samen);
      if (this.g) this.verder();
      else this.start();
    }).id = 'raad_start';
  }
  bord(d, g) {
    const aan = beurt(g),
      ik = g.mensen.find((p) => p.id === this.ik && !p.robot),
      mag = aan && aan === ik;
    const rang = g.mensen.slice().sort((a, b) => vermogen(g, b) - vermogen(g, a));
    const doel = DOEL * rang.length;
    let uitslag;
    if (!aan)
      uitslag = g.samen
        ? totaal(g) >= doel
          ? t('Samen gewonnen!')
          : t('Doel niet gehaald')
        : t(
            'Winnaar: {0}',
            rang
              .filter((p) => vermogen(g, p) === vermogen(g, rang[0]))
              .map((p) => naam(p.id))
              .join(' + '),
          );
    this.titel.setAttribute('aria-live', 'polite');
    this.titel.textContent = aan
      ? t('Ronde {0} van {1} · {2}', ronde(g), RONDEN, mag ? t('Jouw beurt') : naam(aan.id))
      : uitslag;
    const doelrij = tekst(d, 'div', null, 'doelrij');
    tekst(doelrij, 'b', g.samen ? t('Samen €{0} van €{1}', totaal(g), doel) : t('Hoogste vermogen wint'));
    tekst(doelrij, 'b', t('Markt · €{0} per krat', prijs(g)));
    if (this.SM.aan) knop(doelrij, t('Groepschat'), () => this.chat.knop.click());
    const spelers = tekst(d, 'div', null, 'raadspelers');
    for (const p of rang) {
      const el = tekst(spelers, 'section');
      el.style.setProperty('--kleur', KLEUREN[p.id][1]);
      tekst(el, 'b', naam(p.id) + (p.robot ? t(' (robot)') : p === ik ? t(' (jij)') : '') + ' · €' + vermogen(g, p));
      tekst(
        el,
        'small',
        t('Kas €{0} · Oogst {1} · Kratten {2}', p.geld, p.oogst, p.krat) + (p.dicht ? ' · ' + t('Geblokkeerd') : ''),
      );
    }
    if (!aan && !this.ik)
      knop(d, t('Opnieuw spelen'), () => {
        this.g = null;
        this.start();
      });
    const uitleg = tekst(d, 'details');
    tekst(uitleg, 'summary', t('Hoe speel je?'));
    tekst(
      uitleg,
      'p',
      t(
        'Kies één actie per beurt. Bouw eerst waar je wilt en daarna naast je eigen wijk. Elke ronde leveren woningen huur, boerderijen oogst en fabrieken maken van één oogst één krat per niveau. Ook met de hand kun je produceren en bezorgen.',
      ),
    );
    tekst(
      uitleg,
      'p',
      t(
        'Een extra niveau kost €120. Woningen krijgen per niveau €23 plus €6 per eigen buurwijk. Je vermogen is kas, gebouwen, oogst (€25) en kratten (€70) bij elkaar.',
      ),
    );
    tekst(
      uitleg,
      'p',
      t(
        'Een park naast woningen verhoogt de huur met €14 per niveau. Een fabriek verlaagt die met €8. Dat geldt ook over de wijkgrens van je tegenstander.',
      ),
    );
    if (g.samen)
      tekst(
        uitleg,
        'p',
        t(
          'Lever samen evenveel kratten, maximaal drie per persoon. Jullie krijgen allebei de marktprijs plus €25 per krat.',
        ),
      );
    else
      tekst(
        uitleg,
        'p',
        t(
          'Neem een buurwijk over voor de bouwsom plus €80 en €40 per verdedigende buur. De eigenaar krijgt de bouwsom terug en houdt altijd de laatste wijk. Een blokkade verhindert één beurt bezorgen.',
        ),
      );
    const vlak = tekst(d, 'div', null, 'raadvlak'),
      kaart = tekst(vlak, 'div', null, 'raadkaart'),
      vak = tekst(vlak, 'div', null, 'raadacties');
    const kies = opties(g);
    g.kaart.forEach((w, i) => {
      const vrij = w.eigenaar < 0;
      const k = knop(
        kaart,
        WIJKEN[i].replace(/(Achter|Maertens|Tolakker|Industrie|Bisschop|Dorps|Groene|Eycken|West)(?=\w)/, '$1\u00ad'),
        () => {
          this.vak = i;
          this.start();
        },
        vrij ? t('Vrij') : t(GEBOUW[w.type]) + ' ' + w.laag,
      );
      k.dataset.vak = i;
      k.setAttribute('aria-current', String(i === this.vak));
      if (!vrij) {
        k.style.setProperty('--kleur', KLEUREN[w.eigenaar][1]);
        tekst(k, 'small', naam(w.eigenaar) + (w.type === 0 ? ' +€' + huur(g, w) : ''));
        wijkbeeld(k, w);
      }
    });
    const bouw = kies.filter(([a, i]) => terrein.includes(a) && i === this.vak);
    tekst(vak, 'h3', WIJKEN[this.vak]);
    if (mag) {
      if (!bouw.length) tekst(vak, 'small', t('Kies een bereikbare wijk of verdien eerst geld.'));
      for (const [a, i] of bouw) {
        const prijs = a === 'koop' ? overname(g, i) : a === 'groei' ? 120 : PRIJS[terrein.indexOf(a)];
        const info = {
          park: t('+€14 huur ernaast'),
          woon: t('Huur per ronde') + ' · €' + woonhuur(g, i, ik.id),
          akker: t('+1 oogst per ronde'),
          bouw: t('1 oogst → 1 krat per ronde') + ' · ' + t('−€8 huur ernaast'),
          groei: t('+1 niveau'),
          koop: t('Neem deze wijk over'),
        };
        knop(vak, t(acties[a]) + ' · €' + prijs, () => this.doe(a, i), info[a]).dataset.zet = a;
      }
    } else if (aan) {
      tekst(vak, 'p', ik ? t('Wacht op {0}', naam(aan.id)) : t('Je kijkt mee tot de volgende partij.'));
      if (this.magHelpen && !this.ik)
        knop(vak, t('Laat een robot invallen'), () => {
          if (zet(g, aan.id, ...denk(g))) this.verder();
        });
    }
    if (mag) {
      const rij = tekst(d, 'div', null, 'keuzes werk');
      for (const [a, i] of kies) {
        if (terrein.includes(a) || overleg.includes(a)) continue;
        const uitleg = {
          werk: '+€110',
          oogst: t('+3 oogst'),
          maak: t('{0} kratten', Math.min(ik.oogst, 4)),
          lever: '+€' + prijs(g) * Math.min(ik.krat, 6),
        };
        knop(rij, t(acties[a]), () => this.doe(a, i), uitleg[a]).dataset.zet = a;
      }
      const samen = tekst(d, 'div', null, 'keuzes');
      for (const [a, i] of kies)
        if (overleg.includes(a)) {
          const { aantal, opbrengst } = levering(
            g,
            ik,
            g.mensen.find((p) => p.id === i),
          );
          knop(
            samen,
            t(acties[a]) + ' · ' + naam(i),
            () => this.doe(a, i),
            a === 'samen'
              ? t('{0} × · +€{1} per persoon', aantal, opbrengst)
              : a === 'sper'
                ? t('€35 · één beurt')
                : a === 'help'
                  ? '€100'
                  : t('1 krat'),
          ).dataset.zet = a;
        }
    }
    if (g.zetten.length) {
      const log = tekst(d, 'div', null, 'raadlog');
      for (let n = g.zetten.length - 1; n >= Math.max(0, g.zetten.length - g.mensen.length); n--) {
        const [a, i] = g.zetten[n];
        tekst(
          log,
          'small',
          naam(g.mensen[n % g.mensen.length].id) +
            ' · ' +
            t(acties[a]) +
            (terrein.includes(a) ? ' · ' + WIJKEN[i] : overleg.includes(a) ? ' → ' + naam(i) : ''),
        );
      }
    }
  }
}
