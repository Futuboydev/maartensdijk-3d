// Houd Sandbox en het gewone spel gescheiden, ook na opnieuw laden. Wat over het apparaat gaat is in allebei hetzelfde.
const APPARAAT = ['kw', 'soepel', 'zwaar']; // beeldkwaliteit: zelf gekozen, wat de vorige keer lukte, en of zeer hoog misging

export function maakOpslag(sandbox = false, opslag) {
  const naam = (k) => (sandbox && !APPARAAT.includes(k) ? 'md_sandbox_' : 'md_') + k;
  return {
    sandbox,
    lees(k, d) {
      try {
        const v = (opslag ?? globalThis.localStorage).getItem(naam(k));
        return v === null ? d : JSON.parse(v);
      } catch {
        return d;
      }
    },
    zet(k, v) {
      try {
        (opslag ?? globalThis.localStorage).setItem(naam(k), JSON.stringify(v));
      } catch {}
    },
  };
}
