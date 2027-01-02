// Dorpsleven tijdens het vrij rondlopen: het dorpsmenu, werken bij 1906, vrachtritten en de wegwijzers bij de deuren.
import { Vector3 } from 'three';
import { t, bijTaal, huidig } from './taal.js';

import { ingangen, FABRIEK } from './ingangen.js';
import { LOON } from './slagerij.js';
import { Dorpsvenster, knop, tekst, zoek } from './dorpsvenster.js';

const afstand = (v, p) => Math.hypot(v.x - p.x, v.z + p.y);
const bedrag = (n) => '€' + n.toLocaleString(huidig() === 'nl' ? 'nl-NL' : 'en-GB');
const kolommen = (d) => tekst(d, 'div', null, 'keuzes');

export class Dorp extends Dorpsvenster {
  constructor(op) {
    super(op.open);
    Object.assign(this, op);
    this.d.id = 'dorpsmenu';
    this.punt = new Vector3();
    this.vracht = zoek('#vracht');
    this.vracht.onclick = () => this.loket();

    this.wijzers = ingangen().map(() => tekst(zoek('#ingangen'), 'span', null, 'wegwijzer'));
    bijTaal(() => {
      this.deuren = ingangen();
      this.wijzers.forEach(
        (b, i) =>
          (b.textContent = this.deuren[i].buiten ? this.deuren[i].naam : t('Ingang · {0}', this.deuren[i].naam)),
      );
    });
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
  // Alleen een afgewerkte doos op de pallet telt. Een vrachtwagenrit betaalt apart.
  productie(som, wat) {
    this.loon(som, wat);
    if (!this.PR.sandbox) this.PR.tel('charcuterie', this.PR.stand.charcuterie + 1);
  }
  loon(som, wat) {
    if (!this.PR.sandbox) {
      this.PR.werkte('slagerij');
      this.PR.verdien(som);
      this.ververs();
    }
    this.melding(wat + (this.PR.sandbox ? '' : ' · +' + bedrag(som)), 3500);
  }
  /** met deze wagen kun je een vracht van 1906 rijden: hij heeft een dichte bak */
  past(v) {
    return v?.variant === 'vrachtwagen' || (v?.variant === 'bakwagen' && !!this.dicht?.());
  }
  /** eerst zelf een wagen met een dichte bak bouwen */
  eerstBouwen(d) {
    tekst(
      d,
      'p',
      t('Vrachten van 1906 mag je pas rijden als je zelf een vrachtwagen met een dichte bak hebt gebouwd.'),
    );
    knop(d, t('Naar de wagenbouw'), () => {
      this.d.close();
      this.bouwen();
    }).id = 'naar_bouw';
  }
  loket() {
    const v = this.R.v,
      r = this.rit;
    if (r) {
      if (v === r.wagen && this.past(v) && afstand(v, r.doel) <= 32 && Math.abs(v.v) < 1.2 && r.afgelegd >= r.nodig) {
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
      tekst(d, 'p', t('Maak zelf worst en paté in de slagerij, of haal een vracht op bij het laadperron.'));
      knop(d, t('Ga naar de Industrieweg'), () => this.naar(FABRIEK)).id = 'naar_fabriek';
      return;
    }
    if (v) {
      if (v.variant === 'bakwagen' && !this.past(v)) {
        tekst(d, 'p', t('Met een open bak kan het vlees niet mee. Kom terug met een dichte bak.'));
        return;
      }
      if (!this.past(v) || Math.abs(v.v) >= 1.2) {
        tekst(d, 'p', t('Stop met de vrachtwagen of stap uit om te werken.'));
        return;
      }
      if (!this.PR.vracht) return this.eerstBouwen(d);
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
    tekst(d, 'p', t('Maak binnen zelf ossenworst of paté, of bezorg een vracht met je eigen vrachtwagen.'));
    knop(
      d,
      t('Naar binnen'),
      () => {
        this.d.close();
        if (this.S.fiets) this.fiets(false);
        this.slagerij()?.in();
      },
      this.PR.sandbox ? '' : '+' + bedrag(LOON[0]) + ' – ' + bedrag(LOON[1]),
    ).id = 'naar_binnen';
    if (!this.PR.vracht) return this.eerstBouwen(d);
    knop(d, t('In je vrachtwagen'), () => {
      this.d.close();
      this.rijd('vrachtwagen', 'kast');
    }).id = 'neem_wagen';
  }
  onderbreek() {
    if (!this.rit) return;
    this.rit = null;
    this.melding(t('Vrachtrit afgebroken'), 2600);
  }
  tik(dt, weg) {
    const { R, S, vracht: b } = this,
      v = R.v,
      r = this.rit;
    // op de telefoon valt de toets weg, zie dorp.css
    const zeg = (tekst, toets) => {
      if (b.textContent !== tekst) b.textContent = tekst;
      b.className = toets ? 'toets' : '';
    };
    b.hidden = true;
    if (r) {
      if (v !== r.wagen || !this.past(v) || Math.hypot(v.x - r.x, v.z - r.z) > dt * 65 + 2) return this.onderbreek();
      r.afgelegd += Math.hypot(v.x - r.x, v.z - r.z);
      r.x = v.x;
      r.z = v.z;
      const h = Math.atan2(r.doel.x - v.x, r.doel.y + v.z) + v.kijk,
        ver = afstand(v, r.doel),
        pijl = '↑↗→↘↓↙←↖'[((Math.round((h * 4) / Math.PI) % 8) + 8) % 8];
      if (ver > 32) zeg(`${pijl} ${r.doel.naam} · ${Math.round(ver)} m`);
      else if (Math.abs(v.v) < 1.2) zeg(t('Lossen'), true);
      else zeg(t('Rem af om te lossen'));
      b.hidden = weg;
    } else if (!weg && afstand(v || S, FABRIEK) <= (v ? 32 : 19)) {
      zeg(v ? t('1906 · Laden') : t('1906 · Werken of rijden'), true);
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
