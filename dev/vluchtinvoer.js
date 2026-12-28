// De werkplaats gebruikt dezelfde joystick en hoogte-invoer als de voertuigen in het spel.
export function vrijeStap(S, y, dt, duim) {
  const t = S.t,
    a = (t.v || 0) - (t.a || 0) - S.joy[1],
    b = (t.r || 0) - (t.l || 0) + S.joy[0],
    maat = (dt * 25) / Math.max(1, Math.hypot(a, b)),
    h = (t.op || 0) - (t.snel || 0) + duim.op - duim.neer;
  S.x += (Math.cos(S.kijk) * b - Math.sin(S.kijk) * a) * maat;
  S.z -= (Math.cos(S.kijk) * a + Math.sin(S.kijk) * b) * maat;
  return Math.min(400, Math.max(1.7, y + dt * 18 * Math.max(-1, Math.min(1, h))));
}

// Speler luistert op window. Laat de gewone toetsenbordbediening van de werkplaatsknoppen voorgaan.
export function bedieningsfocus(S, ...vakken) {
  for (const vak of vakken) {
    vak.addEventListener('keydown', (e) => e.stopPropagation());
    vak.addEventListener('focusin', () => {
      for (const k in S.t) S.t[k] = 0;
    });
  }
}

export function hoogteknoppen(duim, hoger, lager) {
  const knoppen = [
    [hoger, 'op'],
    [lager, 'neer'],
  ];
  const zet = (b, k, aan) => {
    duim[k] = aan ? 1 : 0;
    b.classList.toggle('ingedrukt', aan);
  };
  const stop = () => {
    for (const [b, k] of knoppen) zet(b, k, false);
  };
  for (const [b, k] of knoppen) {
    const los = () => zet(b, k, false);
    b.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || b.hidden) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      zet(b, k, true);
    });
    for (const naam of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(naam, los);
    for (const naam of ['keydown', 'keyup'])
      b.addEventListener(naam, (e) => {
        if (e.key !== ' ' && e.key !== 'Enter') return;
        e.preventDefault();
        zet(b, k, naam === 'keydown' && !b.hidden);
      });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  addEventListener('blur', stop);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  return {
    stop,
    toon(aan) {
      stop();
      for (const [b] of knoppen) b.hidden = !aan;
    },
  };
}
