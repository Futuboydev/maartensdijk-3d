// De knoppen om iets te gaan doen, met icoon en naam. Ze klappen uit achter Menu, op de telefoon en op de computer. Alleen
// Camera en Uitstappen staan los in beeld. Wat een knop doet, weet app.js.
const zoek = (s) => document.querySelector(s);

export class Taakbalk {
  /** doe = { knop: functie }, uit() = uitstappen of afstappen, open() = het menu gaat open */
  constructor({ doe, uit, open }) {
    this.vak = zoek('#boven');
    this.knop = zoek('#k_alles');
    this.uit = zoek('#k_uit');
    this.opOpen = open;
    for (const [id, f] of Object.entries(doe)) zoek('#' + id).onclick = f;
    this.uit.onclick = uit;
    this.knop.onclick = () => this.zet(!this.isOpen);
    // kiezen klapt het menu weer dicht
    this.vak.addEventListener('click', (e) => {
      if (!e.target.closest('button')) return;
      this.zet(false);
      // met het toetsenbord kom je na een venster weer op de knop uit
      const venster = !e.detail && document.querySelector('dialog[open]');
      if (venster) venster.addEventListener('close', () => this.knop.focus(), { once: true });
    });
    // naast het menu tikken ook
    addEventListener(
      'pointerdown',
      (e) => this.isOpen && !e.target.closest('#boven, #k_alles') && this.zet(false),
      true,
    );
    addEventListener(
      'keydown',
      (e) => {
        if (e.code !== 'Escape' || !this.isOpen) return;
        e.stopPropagation();
        this.zet(false);
        this.knop.focus();
      },
      true,
    );
  }
  get isOpen() {
    return this.vak.classList.contains('open');
  }
  zet(open) {
    if (open === this.isOpen) return;
    this.vak.classList.toggle('open', open);
    this.knop.setAttribute('aria-expanded', open);
    if (!open) return;
    this.vak.scrollTop = 0;
    this.opOpen?.();
  }
  /** zit je ergens in of op, dan staat er een knop om uit te stappen */
  rit(soort) {
    this.uit.hidden = !soort;
  }
}
