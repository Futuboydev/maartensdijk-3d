// Houd Sandbox en het gewone spel gescheiden, ook na opnieuw laden.
export function maakOpslag(sandbox = false, opslag) {
  const prefix = sandbox ? 'md_sandbox_' : 'md_';
  return {
    sandbox,
    lees(k, d) {
      try {
        const v = (opslag ?? globalThis.localStorage).getItem(prefix + k);
        return v === null ? d : JSON.parse(v);
      } catch {
        return d;
      }
    },
    zet(k, v) {
      try {
        (opslag ?? globalThis.localStorage).setItem(prefix + k, JSON.stringify(v));
      } catch {}
    },
  };
}
