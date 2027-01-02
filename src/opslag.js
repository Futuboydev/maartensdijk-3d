// Houd Sandbox en het gewone spel gescheiden, ook na opnieuw laden. Wat over het apparaat gaat is in allebei hetzelfde.
const APPARAAT = ['kw', 'soepel', 'zwaar', 'spelersnaam']; // beeldkwaliteit: zelf gekozen, wat de vorige keer lukte, en of zeer hoog misging

export function maakOpslag(sandbox = false, opslag, nul = false) {
  // Een Ground Zero-kamer krijgt een eigen geheugen. Bij verlaten verdwijnt dit hele spel.
  const tijdelijk = new Map(),
    apart = (k) => nul && !APPARAAT.includes(k);
  const naam = (k) => (sandbox && !APPARAAT.includes(k) ? 'md_sandbox_' : 'md_') + k;
  return {
    sandbox,
    nul,
    lees(k, d) {
      try {
        const v = apart(k) ? (tijdelijk.get(k) ?? null) : (opslag ?? globalThis.localStorage).getItem(naam(k));
        return v === null ? d : JSON.parse(v);
      } catch {
        return d;
      }
    },
    zet(k, v) {
      try {
        if (apart(k)) return tijdelijk.set(k, JSON.stringify(v));
        (opslag ?? globalThis.localStorage).setItem(naam(k), JSON.stringify(v));
      } catch {}
    },
  };
}
