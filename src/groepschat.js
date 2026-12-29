// Tijdelijke kamerchat; berichten worden nooit in de spelopslag geschreven.
export class Groepschat {
  constructor(spel, naam) {
    Object.assign(this, { spel, naam });
    const knop = (this.knop = document.createElement('button'));
    knop.textContent = 'Chat';
    knop.hidden = true;
    Object.assign(knop.style, { position: 'fixed', right: '12px', top: '25%', zIndex: '20' });
    const d = (this.d = document.createElement('dialog'));
    d.style.width = 'min(420px, 90vw)';
    d.innerHTML =
      '<h2>Groepschat</h2><div role="log" aria-live="polite" style="height:180px;overflow:auto;overflow-wrap:anywhere"></div><form><input aria-label="Bericht" maxlength="300" required placeholder="Typ een bericht" style="max-width:65%"><button>Verstuur</button></form><button type="button">Sluiten</button>';
    this.log = d.querySelector('[role=log]');
    const input = d.querySelector('input');
    d.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      const s = this.spel(),
        tekst = input.value.trim();
      if (s?.lijn.stuurChat(tekst)) {
        this.ontvang(s.id, tekst);
        input.value = '';
      }
    };
    d.lastElementChild.onclick = () => d.close();
    for (const event of ['keydown', 'keyup']) d.addEventListener(event, (e) => e.stopPropagation());
    knop.onclick = () => {
      if (!this.spel()?.aan || d.open) return;
      document.exitPointerLock?.();
      knop.textContent = 'Chat';
      d.showModal();
      input.focus();
    };
    document.body.append(knop, d);
  }
  bij() {
    const s = this.spel(),
      code = s?.aan ? s.code : null;
    if (code !== this.code) {
      this.code = code;
      this.log.replaceChildren();
      this.knop.textContent = 'Chat';
      if (this.d.open) this.d.close();
    }
    this.knop.hidden = !code;
  }
  ontvang(id, tekst) {
    this.bij();
    if (!this.code) return;
    const p = document.createElement('p');
    p.textContent = this.naam(id) + ': ' + tekst;
    this.log.append(p);
    while (this.log.children.length > 100) this.log.firstChild.remove();
    this.log.scrollTop = this.log.scrollHeight;
    if (!this.d.open) this.knop.textContent = 'Chat • nieuw';
  }
}
