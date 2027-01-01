// Loonwerk: klussen die je aanneemt bij boeren in de buurt. Hier staat alleen het rekenwerk: welke klussen er op de lijst staan,
// hoe ver je bent, hoeveel sterren je krijgt en wat het oplevert. Het venster en de tellers staan in loonklus.js.
// De boeren zijn verzonnen; ze hebben daarom geen naam en geen adres.

/** wat = de machine, hoeveel = zo veel werk, loon in euro's, tijd = seconden voor drie sterren, vanaf dat je de klus aanneemt */
export const KLUSSEN = {
  maaier: { hoeveel: [600, 900], loon: 0.1, tijd: 270 },
  hark: { hoeveel: [600, 900], loon: 0.11, tijd: 270 },
  pers: { hoeveel: [2, 3], loon: 40, tijd: 330 },
  balen: { hoeveel: [3, 5], loon: 25, tijd: 480 },
  kipper: { hoeveel: [1], loon: 70, tijd: 300 },
  gelekipper: { hoeveel: [1], loon: 120, tijd: 480 },
  hakselaar: { hoeveel: [600, 900], loon: 0.16, tijd: 420 },
  opraapwagen: { hoeveel: [1], loon: 130, tijd: 480 },
  giertank: { hoeveel: [500, 800], loon: 0.13, tijd: 420 },
  voeren: { hoeveel: [1], loon: 110, tijd: 420 },
  ploeg: { hoeveel: [500, 800], loon: 0.13, tijd: 330 },
  kopeg: { hoeveel: [500, 800], loon: 0.12, tijd: 330 },
  zaaier: { hoeveel: [500, 800], loon: 0.14, tijd: 330 },
};
export const SOORTEN = Object.keys(KLUSSEN);
/** hoeveel klanten er zijn; hun omschrijving staat in loonklus.js */
export const KLANTEN = 6;
export const KEUS = 3; // zo veel klussen op de lijst
/** vanaf zo veel sterren krijg je een hoger tarief, elke trede een tiende erbij */
export const TREDEN = [0, 8, 20, 40];
const MINST = 60; // euro's, ook voor een kleine klus

const heel = (n, max = 1e6) => (Number.isSafeInteger(n) && n >= 0 && n <= max ? n : 0);
// steeds dezelfde lijst bij hetzelfde nummer, zodat hij niet verspringt als je het venster opnieuw opent
const worp = (nr, i) => {
  let h = (nr * 374761393 + i * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export class Loonwerk {
  /** oud = wat er de vorige keer bewaard is */
  constructor(oud) {
    this.gedaan = heel(oud?.gedaan);
    this.sterren = heel(oud?.sterren, this.gedaan * 3);
    this.nr = heel(oud?.nr);
    this.laatste = SOORTEN.includes(oud?.laatste) ? oud.laatste : null;
    this.klus = null;
  }
  schrijf() {
    const { gedaan, sterren, nr, laatste } = this;
    return { gedaan, sterren, nr, laatste };
  }
  get trede() {
    return TREDEN.findLastIndex((n) => this.sterren >= n);
  }
  /** zoveel sterren tot de volgende trede, of niets als je er bent */
  get nog() {
    const n = TREDEN[this.trede + 1];
    return n ? n - this.sterren : null;
  }
  loon(soort, hoeveel) {
    const n = KLUSSEN[soort].loon * hoeveel * (1 + this.trede / 10);
    return Math.max(MINST, Math.round(n / 5) * 5);
  }
  /** de klussen waar je nu uit kunt kiezen; kan(soort, hoeveel) = is daar nu genoeg werk voor? Of een lijst velden waar dat kan */
  aanbod(kan = () => true) {
    const { nr } = this,
      L = SOORTEN.map((soort, i) => {
        const keus = KLUSSEN[soort].hoeveel,
          hoeveel = keus[Math.floor(worp(nr, i + 50) * keus.length)],
          goed = kan(soort, hoeveel),
          waar = Array.isArray(goed);
        return {
          soort,
          hoeveel,
          kan: waar ? goed.length > 0 : goed,
          veld: waar ? goed[Math.floor(worp(nr, i + 150) * goed.length)] : '',
          klant: Math.floor(worp(nr, i + 100) * KLANTEN),
          // wat je net deed komt achteraan
          rang: worp(nr, i) + (soort === this.laatste ? 1 : 0),
        };
      })
        .filter((k) => k.kan)
        .sort((a, b) => a.rang - b.rang)
        .slice(0, KEUS);
    // drie klussen, drie verschillende boeren
    L.forEach((k, i) => {
      while (L.slice(0, i).some((q) => q.klant === k.klant)) k.klant = (k.klant + 1) % KLANTEN;
    });
    return L.map(({ soort, hoeveel, klant, veld }) => ({
      soort,
      hoeveel,
      klant,
      loon: this.loon(soort, hoeveel),
      ...(veld && { veld }),
    }));
  }
  /** stand = de teller van deze machine op dit moment */
  begin(klus, stand) {
    this.klus = { ...klus, was: stand, klaar: 0, tijd: 0 };
  }
  /** de klus teruggeven: er komt een nieuwe lijst, maar je verdient niets */
  stop() {
    if (!this.klus) return;
    this.laatste = this.klus.soort;
    this.klus = null;
    this.nr++;
  }
  /** sterren als je nu klaar zou zijn */
  get uitslag() {
    const { soort, tijd } = this.klus,
      t = KLUSSEN[soort].tijd;
    return tijd <= t ? 3 : tijd <= t * 2 ? 2 : 1;
  }
  /** seconden over voor drie sterren */
  get over() {
    return Math.max(0, KLUSSEN[this.klus.soort].tijd - this.klus.tijd);
  }
  /** elk beeld; geeft { sterren, geld, omhoog } als de klus klaar is. hier = je bent op het goede veld, anders telt het niet. Elke ster boven de eerste geeft een kwart extra */
  tik(dt, stand, hier = true) {
    const { klus } = this;
    if (!klus) return null;
    klus.tijd += dt;
    if (!hier || stand < klus.was) klus.was = stand - klus.klaar; // de teller begon opnieuw
    klus.klaar = Math.min(klus.hoeveel, Math.max(klus.klaar, stand - klus.was));
    if (klus.klaar < klus.hoeveel) return null;
    const sterren = this.uitslag,
      was = this.trede;
    this.gedaan++;
    this.sterren += sterren;
    this.laatste = klus.soort;
    this.nr++;
    this.klus = null;
    return {
      sterren,
      klus,
      geld: Math.round((klus.loon * (1 + (sterren - 1) / 4)) / 5) * 5,
      omhoog: this.trede > was,
    };
  }
}
