// Beeldkwaliteit bij de start, een eigen keuze in het menu en tijdens het spelen automatisch bijstellen.
import { geheugen, Regelaar } from './soepel.js';
import { STAND_NAAM } from './meting.js';
import { t } from './taal.js';
import { startproef } from './startproef.js';

export function beeldkeuze({ bewaar, tik, motor, maat }) {
  const gekozen = bewaar.lees('kw', null); // wat de speler zelf koos, anders niets
  const proef = startproef(bewaar);
  let kwal = gekozen ?? 'auto',
    // wie nog niets koos begint op elk apparaat op de hoogste stand, tenzij dat eerder niet goed ging
    hoogste = gekozen === null && !proef.teZwaar();
  function stand(n) {
    motor().kwaliteit(n);
    maat();
    meet.reset();
  }
  /** de stand waarmee je begint bij deze keuze */
  const beginStand = () => (kwal !== 'auto' ? kwal : (lukte.lees() ?? (hoogste ? 'ultra' : tik ? 'laag' : 'midden')));
  // ---- automatische kwaliteit ----
  const lukte = geheugen(bewaar), // wat deze computer de vorige keer aankon
    wissel = (n) => {
      stand(n);
      lukte.zet(n);
    };
  const REGEL = new Regelaar();
  const meet = {
    regel: REGEL,
    begin() {
      if (hoogste) proef.begin();
      stand(beginStand());
    },
    mislukt: proef.mislukt,
    get automatisch() {
      return kwal === 'auto';
    },
    reset: () => REGEL.nieuw(performance.now()),
    voeg(dt, nu) {
      const M = motor(),
        B = M.B,
        m = document.hidden ? 0 : REGEL.voeg(dt, nu, M.stand);
      if (!m) return;
      this.ms = m;
      const el = document.querySelector('#meting');
      if (el)
        el.textContent = t(
          'Nu: {0} beelden per seconde op {1}, stand {2}, rekent {3}%.',
          Math.round(1000 / m),
          `${M.b} × ${M.h}`,
          t(STAND_NAAM[M.stand]),
          Math.round(B.schaal * 100),
        );
      if (kwal !== 'auto') return;
      // eerst de berekende resolutie laten meebewegen (onzichtbaar door het optellen), pas daarna de stand
      const q = REGEL.oordeel(nu, { stand: M.stand, schaal: B.schaal, top: M.s.in, tik });
      if (q?.schaal) B.schaal = q.schaal;
      if (q?.stand) wissel(q.stand);
    },
  };
  document.querySelectorAll('[name=kw]').forEach((r) => {
    r.checked = r.value === kwal;
    r.onchange = () => {
      kwal = r.value;
      hoogste = false;
      bewaar.zet('kw', kwal);
      REGEL.hoger = true;
      stand(beginStand());
    };
  });
  return meet;
}
