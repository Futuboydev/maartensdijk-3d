// De industriële missie bij 1906 Makers: een korte, begrijpelijke productielus.
// Elke productie telt mee in de gewone geld- en missievoortgang.
const maak = (tag, ouder) => {
  const el = document.createElement(tag);
  ouder?.append(el);
  return el;
};

export class Industrieklus {
  constructor({ PR, openVenster, melding }) {
    this.PR = PR;
    this.melding = melding;
    const venster = (this.venster = maak('dialog'));
    venster.id = 'industrie';
    venster.setAttribute('aria-labelledby', 'industrietitel');
    const kop = maak('header', venster);
    this.titel = maak('h2', kop);
    this.titel.id = 'industrietitel';
    const dicht = maak('button', kop);
    dicht.className = 'kaal';
    dicht.textContent = 'Sluiten';
    dicht.onclick = () => venster.close();
    const uitleg = maak('p', venster);
    uitleg.textContent =
      '1906 Makers · Produceer charcuterie, ossenworst en paté. Iedere productie telt mee voor de missie.';
    this.status = maak('p', venster);
    this.status.setAttribute('aria-live', 'polite');
    const rij = maak('div', venster);
    rij.className = 'rij';
    for (const product of ['charcuterie', 'ossenworst', 'paté']) {
      const knop = maak('button', rij);
      knop.className = 'kaal';
      knop.textContent = 'Produceer ' + product;
      knop.onclick = () => this.produceer(product);
    }
    const knop = (this.knop = maak('button'));
    knop.id = 'industriek knop'.replace(' ', '');
    knop.className = 'kaal';
    knop.textContent = '1906 Makers – Industrie';
    knop.setAttribute('aria-haspopup', 'dialog');
    knop.onclick = () => {
      this.ververs();
      const menu = document.querySelector('#menu');
      if (menu?.open) menu.close();
      openVenster(venster);
    };
    document.body.append(venster);
    document.querySelector('#mundaknop')?.after(knop);
  }
  ververs() {
    const n = this.PR.stand.charcuterie || 0;
    this.titel.textContent = '1906 Makers – Industrie';
    this.status.textContent = `Producties: ${n}. Volgende missiebeloning na ${3 - (n % 3 || 3)} producties.`;
  }
  produceer(product) {
    const oud = this.PR.stand.charcuterie || 0;
    this.PR.tel('charcuterie', oud + 1);
    const nieuw = this.PR.stand.charcuterie || 0;
    this.ververs();
    this.melding(
      nieuw >= 3 && nieuw % 3 === 0
        ? 'Missie voltooid: 1906 Makers betaalt €300.'
        : product + ' geproduceerd bij 1906 Makers.',
    );
  }
}
