// Beeldkwaliteit bij de start, een eigen keuze in het menu en tijdens het spelen automatisch bijstellen.
import { geheugen, Regelaar } from './soepel.js';
import { STAND_NAAM } from './meting.js';
import { t } from './taal.js';
import { startproef } from './startproef.js';

export function beeldkeuze({ bewaar, tik, motor, maat, melding }) {
  const gekozen = bewaar.lees('kw', null); // wat de speler zelf koos, anders niets
  const proef = startproef(bewaar);
  let kwal = gekozen ?? 'auto',
    // wie nog niets koos begint op elk apparaat op de hoogste stand, tenzij dat eerder niet goed ging
    hoogste = gekozen === null && !proef.teZwaar();
  function stand(n, { schaal = null, krimp = 1 } = {}) {
    const M = motor();
    M.kwaliteit(n);
    M.krimp = krimp;
    if (schaal) M.B.schaal = Math.min(M.s.in, schaal);
    maat();
    meet.reset();
  }
  /** de stand waarmee je begint bij deze keuze */
  const beginStand = () => (kwal !== 'auto' ? kwal : (lukte.lees() ?? (hoogste ? 'ultra' : tik ? 'laag' : 'midden')));
  // ---- automatische kwaliteit ----
  const lukte = geheugen(bewaar), // wat deze computer de vorige keer aankon
    onthoud = () => lukte.zet(motor().stand, motor().B.schaal, motor().krimp),
    wissel = (n) => {
      stand(n);
      onthoud();
    },
    start = () => {
      const n = beginStand();
      stand(n, kwal === 'auto' ? lukte.fijn(n) : undefined);
    };
  let traag = 0, // zoveel metingen op rij hapert een zelf gekozen stand
    gezegd = false;
  const REGEL = new Regelaar();
  const meet = {
    regel: REGEL,
    begin() {
      if (hoogste) proef.begin();
      start();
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
          Math.round(B.schaal * M.krimp * 100),
        );
      if (kwal !== 'auto') {
        // een eigen keuze blijft staan, maar zeg het wel als die te zwaar is
        traag = m > 45 ? traag + 1 : 0;
        // een keer per bezoek, en nooit over een melding van het spel heen
        if (traag >= 4 && !gezegd && !document.querySelector('#melding.aan')) {
          gezegd = true;
          melding(
            t('Het beeld hapert op deze beeldkwaliteit. Kies bij Instellingen, Beeldkwaliteit: Automatisch.'),
            9000,
          );
        }
        return;
      }
      // eerst de berekende resolutie laten meebewegen (onzichtbaar door het optellen), pas daarna de stand
      const q = REGEL.oordeel(nu, { stand: M.stand, schaal: B.schaal, top: M.s.in, tik, krimp: M.krimp });
      if (q?.schaal) B.schaal = q.schaal;
      if (q?.krimp) {
        M.krimp = q.krimp;
        maat();
      }
      // ook dit onthouden, dan hapert de volgende start niet opnieuw
      if ((q?.schaal || q?.krimp) && lukte.lees() === M.stand) onthoud();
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
      traag = 0;
      gezegd = false;
      start();
    };
  });
  return meet;
}
