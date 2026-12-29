// Dorpsleven tijdens het vrij rondlopen. De Dorpsraad houdt zijn eigen wedstrijdkas bij.
import { Vector3 } from 'three';
import { t, bijTaal, huidig } from './taal.js';

import { beurt } from './strategie.js';
import { ingangen, FABRIEK } from './ingangen.js';
import { Dorpsvenster, knop, tekst, zoek } from './dorpsvenster.js';
import { Dorpsraad } from './dorpsraad.js';

const afstand = (v, p) => Math.hypot(v.x - p.x, v.z + p.y);
const bedrag = (n) => '€' + n.toLocaleString(huidig() === 'nl' ? 'nl-NL' : 'en-GB');
const werk = [
  ['Ossenworst', 65, ['Mengen', 'Vullen', 'Verpakken']],
  ['Paté', 80, ['Mengen', 'Malen', 'Portioneren', 'Verpakken']],
];
const kolommen = (d) => tekst(d, 'div', null, 'keuzes');

export class Dorp extends Dorpsvenster {
  constructor(op) {
    super(op.open);
    Object.assign(this, op);
    this.d.id = 'dorpsmenu';
    this.raad = new Dorpsraad(op);
    this.punt = new Vector3();
    this.vracht = zoek('#vracht');
    this.hoofd = zoek('#k_dorp');
    this.hoofd.onclick = () => this.menu();
    this.vracht.onclick = () => this.loket();

    this.wijzers = ingangen().map(() => tekst(zoek('#ingangen'), 'span', null, 'wegwijzer'));
    bijTaal(() => {
      this.deuren = ingangen();
      this.wijzers.forEach((b, i) => (b.textContent = t('Ingang · {0}', this.deuren[i].naam)));
      this.stand();
    });
  }
  stand() {
    const { PR } = this;
    this.saldo = PR.geld;
    this.aanZet = this.raad.g && this.SM.aan && beurt(this.raad.g)?.id === this.SM.id;
    this.hoofd.textContent = this.aanZet
      ? t('Dorp') + ' · ' + t('Jouw beurt')
      : t('Dorp') + ' · ' + (PR.sandbox ? t('Sandbox') : bedrag(PR.geld));
  }
  menu() {
    const d = this.toon(t('Dorp')),
      k = kolommen(d);
    const dan = (f) => () => {
      this.d.close();
      f();
    };
    knop(
      k,
      this.aanZet ? t('Dorpsraad · jouw beurt') : t('Dorpsraad'),
      dan(() => this.raad.start()),
      t('Strategie · met vrienden of robots'),
    ).id = 'naar_raad';
    knop(
      k,
      t('Munda · Vastgoed'),
      dan(() => zoek('#mundaknop').click()),
      t('Kopen, verhuren en verkopen'),
    ).id = 'naar_panden';
    knop(k, t('Ingangen'), () => this.gebouwen(), t('Ga naar een voordeur')).id = 'naar_deuren';
    knop(k, FABRIEK.naam, () => this.loket(), t('Industrieweg · Ossenworst en paté')).id = 'naar_werk';
    knop(
      k,
      t('Motorfiets'),
      dan(() => this.rijd('motorfiets')),
      this.PR.mag('motorfiets') ? t('Rijden') : '€110',
    ).id = 'naar_motor';
    knop(
      k,
      t('Vrachtwagen'),
      dan(() => this.rijd('vrachtwagen')),
      t('Gratis lenen · laden bij 1906'),
    ).id = 'naar_wagen';
    if (!this.PR.sandbox) knop(k, t('Voertuigshop'), dan(this.shop), t('Saldo: €{0}', this.PR.geld));
    if (this.SM.aan)
      knop(
        k,
        t('Groepschat'),
        dan(() => this.chat.knop.click()),
      );
    else knop(k, t('Samen spelen'), dan(this.samen));
  }
  gebouwen() {
    const d = this.toon(t('Ingangen'));
    tekst(d, 'p', t('Groene bordjes wijzen de deur aan. Ga te voet naar binnen.'));
    const k = kolommen(d);
    for (const p of this.deuren) knop(k, p.naam, () => this.naar(p), Math.round(afstand(this.S, p)) + ' m');
  }
  naar(p) {
    this.d.close();
    if (this.R.v?.lucht) return this.melding(t('Stap eerst uit.'), 3000);
    if (this.R.v) this.R.klaar();
    if (this.S.fiets) this.fiets(false);
    this.spring(p);
  }
  loon(som, wat) {
    if (!this.PR.sandbox) {
      this.PR.verdien(som);
      this.ververs();
      this.stand();
    }
    this.melding(wat + (this.PR.sandbox ? '' : ' · +' + bedrag(som)), 3500);
  }
  loket() {
    const v = this.R.v,
      r = this.rit;
    if (r) {
      if (
        v === r.wagen &&
        v.variant === 'vrachtwagen' &&
        afstand(v, r.doel) <= 32 &&
        Math.abs(v.v) < 1.2 &&
        r.afgelegd >= r.nodig
      ) {
        this.rit = null;
        this.d.close();
        this.loon(r.loon, t('Vracht bezorgd'));
      } else {
        const d = this.toon(t('Vrachtwagen'));
        tekst(
          d,
          'p',
          t('Rijd naar {0} en stop binnen 32 meter. Bij verplaatsen via de kaart vervalt de rit.', r.doel.naam),
        );
        knop(d, t('Verder rijden'), () => this.d.close());
        knop(d, t('Rit afbreken'), () => {
          this.onderbreek();
          this.d.close();
        });
      }
      return;
    }
    const d = this.toon(FABRIEK.naam);
    if (afstand(v || this.S, FABRIEK) > (v ? 32 : 19)) {
      tekst(d, 'p', t('Werk aan de productielijn of haal een vracht op bij het laadperron.'));
      knop(d, t('Ga naar de Industrieweg'), () => this.naar(FABRIEK)).id = 'naar_fabriek';
      return;
    }
    if (v) {
      if (v.variant !== 'vrachtwagen' || Math.abs(v.v) >= 1.2) {
        tekst(d, 'p', t('Stop met de vrachtwagen of stap uit om te werken.'));
        return;
      }
      tekst(
        d,
        'p',
        t('Kies een rit. Volg de pijl en stop bij de bestemming. Gebruik tijdens de rit geen kaartsprong.'),
      );
      for (const [naam, loon] of [
        ['Tolakkerweg', 55],
        ['Maertensplein', 200],
      ]) {
        const doel = this.plekken.find((p) => p.naam === naam);
        knop(
          d,
          naam,
          () => {
            this.rit = { wagen: v, doel, loon, x: v.x, z: v.z, nodig: afstand(v, doel) - 40, afgelegd: 0 };
            this.d.close();
          },
          Math.round(afstand(v, doel)) + ' m' + (this.PR.sandbox ? '' : ' · +' + bedrag(loon)),
        ).dataset.rit = naam;
      }
      return;
    }
    tekst(d, 'p', t('Kies je werk bij 1906'));
    for (const [i, [naam, loon, stappen]] of werk.entries())
      knop(
        d,
        t(naam),
        () => this.lijn(i, 0),
        stappen.map((s) => t(s)).join(' → ') + (this.PR.sandbox ? '' : ' · +' + bedrag(loon)),
      ).dataset.product = i;
    knop(d, t('Vrachtwagen lenen'), () => {
      this.d.close();
      this.rijd('vrachtwagen');
    }).id = 'leen_wagen';
  }
  lijn(i, n) {
    const [naam, loon, stappen] = werk[i];
    const d = this.toon(t(naam) + ' · ' + (n + 1) + ' / ' + stappen.length);
    const opgave = tekst(d, 'p', t('Volgende stap: {0}', t(stappen[n])));
    const k = kolommen(d),
      volgorde = [...stappen];
    for (let j = stappen.length - 1; j > 0; j--) {
      const r = Math.floor(Math.random() * (j + 1));
      [volgorde[j], volgorde[r]] = [volgorde[r], volgorde[j]];
    }
    for (const stap of volgorde)
      knop(k, t(stap), () => {
        if (!k.isConnected || !this.d.open || afstand(this.S, FABRIEK) > 19 || this.R.v) return;
        if (stap !== stappen[n]) {
          opgave.textContent = t('Probeer eerst {0}', t(stappen[n]).toLowerCase());
          return;
        }
        if (n + 1 < stappen.length) return this.lijn(i, n + 1);
        this.d.close();
        this.loon(loon, t('{0} is klaar!', t(naam)));
      }).dataset.stap = stap;
  }
  onderbreek() {
    if (!this.rit) return;
    this.rit = null;
    this.melding(t('Vrachtrit afgebroken'), 2600);
  }
  tik(dt, weg) {
    const { R, S, PR, vracht: b } = this,
      v = R.v,
      r = this.rit;
    this.hoofd.hidden = weg;
    if (this.saldo !== PR.geld || this.aanZet !== (this.raad.g && this.SM.aan && beurt(this.raad.g)?.id === this.SM.id))
      this.stand();
    b.hidden = true;
    if (r) {
      if (v !== r.wagen || v.variant !== 'vrachtwagen' || Math.hypot(v.x - r.x, v.z - r.z) > dt * 65 + 2)
        return this.onderbreek();
      r.afgelegd += Math.hypot(v.x - r.x, v.z - r.z);
      r.x = v.x;
      r.z = v.z;
      const h = Math.atan2(r.doel.x - v.x, r.doel.y + v.z) + v.kijk,
        ver = afstand(v, r.doel);
      b.textContent =
        ver <= 32
          ? Math.abs(v.v) < 1.2
            ? t('Lossen · E')
            : t('Rem af om te lossen')
          : '↑↗→↘↓↙←↖'[((Math.round((h * 4) / Math.PI) % 8) + 8) % 8] +
            ' ' +
            r.doel.naam +
            ' · ' +
            Math.round(ver) +
            ' m';
      b.hidden = weg;
    } else if (!weg && afstand(v || S, FABRIEK) <= (v ? 32 : 19)) {
      b.textContent = v ? t('1906 · Laden · E') : t('1906 · Werken · E');
      b.hidden = false;
    }
    const { cam, terrein } = this.M,
      onderdak = terrein?.hal?.binnen(cam.position.x, cam.position.z); // in de grote stal ben je al binnen
    for (let i = 0; i < this.deuren.length; i++) {
      const { plek } = this.deuren[i],
        bord = this.wijzers[i],
        d = Math.hypot(plek.x - cam.position.x, plek.z - cam.position.z);
      if (weg || onderdak || d > 90 || d < 1.4) {
        bord.hidden = true;
        continue;
      }
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      const p = this.punt.set(plek.x, Math.min(3.2, 1.7 + d * 0.09), plek.z).project(cam);
      bord.hidden = Math.abs(p.z) > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1;
      if (!bord.hidden) {
        bord.style.left = innerWidth * (1 + p.x) * 0.5 + 'px';
        bord.style.top = innerHeight * (1 - p.y) * 0.5 + 'px';
      }
    }
  }
}
