// De knoppen om iets te gaan doen. Op de computer staan ze met icoon en naam in een balk onderin, op de telefoon klappen ze
// samen met alle andere knoppen uit achter Menu. Wat een knop doet, weet app.js.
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
    this.vak.addEventListener('click', (e) => e.target.closest('button') && this.zet(false));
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
