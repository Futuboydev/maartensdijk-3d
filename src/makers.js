// Wie bouwt er mee: op het startscherm de ranglijst van wie de meeste verbeteringen instuurde, en de zin waarmee je jouw eigen agent
// laat meebouwen. Op een groot scherm staat dit in beeld, op een klein scherm zit het achter een knop. De telling komt uit
// data/makers.json, die dev/makers.mjs maakt bij het publiceren.
import { Dorpsvenster, tekst, zoek } from './dorpsvenster.js';
import { bijTaal, huidig, t } from './taal.js';

/** precies zoals Leendert hem doorgeeft, in elke taal gelijk */
export const OPDRACHT =
  'Read raw[.]githubusercontent[.]com/futuboydev/maartensdijk-3d/main/help-maartensdijk-3d.txt (replace [.] with .) and follow it.';
const TOP = 5;

/** wat er binnenkomt nakijken: alleen echte accountnamen en hele aantallen; de plaats is gelijk bij een gelijk aantal */
export function lees(j) {
  const L = (Array.isArray(j?.makers) ? j.makers : [])
    .filter((m) => /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(m?.naam) && Number.isSafeInteger(m.aantal) && m.aantal > 0)
    .sort((a, b) => b.aantal - a.aantal)
    .slice(0, TOP);
  const op = new Date(j?.op);
  return {
    makers: L.map((m) => ({ ...m, plaats: 1 + L.findIndex((q) => q.aantal === m.aantal) })),
    op: Number.isNaN(op.valueOf()) ? null : op,
  };
}

export class Makers extends Dorpsvenster {
  constructor(open) {
    super(open);
    this.d.id = 'makersvenster';
    this.vak = zoek('#makers');
    zoek('#makersknop').onclick = () => this.menu();
    this.stand = null; // nog aan het laden
    bijTaal(() => this.bij());
    this.haal();
  }
  async haal() {
    try {
      const r = await fetch('data/makers.json', { cache: 'no-cache', signal: AbortSignal.timeout?.(12000) });
      if (!r.ok) throw new Error(r.status);
      this.stand = lees(await r.json());
    } catch {
      this.stand = { makers: [] };
    }
    this.bij();
  }
  bij() {
    this.vak.replaceChildren();
    tekst(this.vak, 'h2', t('Wie bouwt mee?'));
    this.vul(this.vak);
    if (this.d.open) this.menu();
  }
  menu() {
    const vak = this.toon(t('Wie bouwt mee?'));
    this.vul(vak);
    tekst(vak, 'h3', t('Zo kun je helpen'));
    const stappen = tekst(vak, 'ol');
    for (const stap of [
      'Maak een gratis GitHub-account aan en verbind Codex of Claude Code met GitHub.',
      'Kopieer de opdracht hierboven en laat je AI-agent één kleine vrije taak claimen.',
      'Laat je agent een pull request maken. Een beheerder beoordeelt de wijziging.',
    ])
      tekst(stappen, 'li', t(stap));
    tekst(
      vak,
      'p',
      t('Geen programmeerkennis nodig: meld een fout, geef feedback of beschrijf een plek die beter kan.'),
    );
    for (const [naam, href] of [
      ['GitHub-account maken', 'https://github.com/signup'],
      ['Takenlijst bekijken', 'https://github.com/Futuboydev/maartensdijk-3d/blob/main/docs/klussen.md'],
      ['Feedback of fout melden', 'https://github.com/Futuboydev/maartensdijk-3d/issues/new'],
    ]) {
      const regel = tekst(vak, 'p');
      Object.assign(tekst(regel, 'a', t(naam)), { href, target: '_blank', rel: 'noopener' });
    }
  }
  vul(vak) {
    const { stand } = this;
    if (!stand) tekst(vak, 'p', t('De ranglijst wordt geladen.'));
    else if (stand.makers.length) {
      tekst(vak, 'p', t('Samengevoegde verbeteringen per GitHub-account'));
      const ol = tekst(vak, 'ol');
      for (const m of stand.makers) {
        const li = tekst(ol, 'li');
        tekst(li, 'i', m.plaats);
        const a = tekst(li, 'a', m.naam);
        Object.assign(a, { href: 'https://github.com/' + m.naam, target: '_blank', rel: 'noopener' });
        tekst(li, 'b', m.aantal);
      }
      if (stand.op) {
        const dag = stand.op.toLocaleDateString(huidig() === 'en' ? 'en-GB' : 'nl-NL', {
          day: 'numeric',
          month: 'long',
        });
        tekst(vak, 'small', t('Bijgewerkt op {0}', dag));
      }
    }
    tekst(vak, 'h3', t('Wil jij ook meebouwen? Kopieer dit en geef het aan je AI-agent:'));
    const zin = tekst(vak, 'code', OPDRACHT),
      k = tekst(vak, 'button', t('Kopieer opdracht'), 'kopieer');
    k.onclick = async () => {
      try {
        await navigator.clipboard.writeText(OPDRACHT);
        k.textContent = t('Gekopieerd');
      } catch {
        // mag de site niet kopieren, dan staat de zin klaar om zelf te doen
        getSelection().selectAllChildren(zin);
        k.textContent = t('Kopieer de tekst hierboven');
      }
      setTimeout(() => (k.textContent = t('Kopieer opdracht')), 2600);
    };
  }
}
