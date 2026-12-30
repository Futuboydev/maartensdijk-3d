// Wat er bij een missie hoort: je naar het begin brengen, en zeggen wat je nu moet doen en waarheen. Het venster en het kaartje
// in beeld staan in missies.js.
import { LOSPLEK } from './baalopslag.js';
import { START as ERF, MACHINES } from './erf.js';
import { FABRIEK } from './ingangen.js';
import { DEUR } from './slagerij.js';
import { t } from './taal.js';

const plaats = ({ x, y }) => ({ x, z: -y }),
  FABRIEKSDEUR = plaats(FABRIEK),
  OP_HET_ERF = { x: ERF[0], z: ERF[1] },
  RUIM = 6; // meters naast het weiland tellen nog mee

export class Missiewerk {
  /**
   * app = { M, R, S, BK, PR, tik, melding, waas, stapIn(soort), rijd(soort), dorp(), vrij(), afstappen(), stopTocht(), race(),
   * ringen(), trein(), munda() }, tik = bediening met je duim
   */
  constructor(app) {
    this.app = app;
  }
  /** zet je neer waar een missie begint */
  async begin(id) {
    const { app } = this,
      dorp = app.dorp();
    if (MACHINES.includes(id)) return this.naarErf(id);
    if (['race', 'ringen', 'trein'].includes(id)) return app[id]();
    if (id === 'huur') return app.munda();
    if (id === 'werk') return dorp?.naar(FABRIEK);
    if (id !== 'vracht' || !dorp || dorp.rit) return;
    const vrachtwagen = () => app.R.v?.variant === 'vrachtwagen';
    dorp.naar(FABRIEK);
    // eerst staan, dan instappen
    await new Promise((klaar) => setTimeout(klaar, 700));
    if (!vrachtwagen()) await app.rijd('vrachtwagen');
    if (vrachtwagen()) dorp.loket();
  }
  /** met de trekker op het erf, en deze machine erachter */
  async naarErf(machine) {
    const { M, R, S, BK, melding, waas, stapIn, vrij, afstappen, stopTocht } = this.app,
      { EK } = BK;
    if (!vrij()) return;
    if (!EK.klaar || !EK.machine(machine))
      return melding(t('De machines worden nog klaargezet. Probeer het zo nog een keer.'), 3200);
    stopTocht();
    if (R.v && R.v.soort !== 'trekker') R.klaar();
    afstappen();
    if (!R.v) {
      S.zet(...ERF);
      if (!(await stapIn('trekker'))) return;
    }
    const { v } = R,
      had = EK.machines.find((m) => EK.machine(m).trekker === v);
    if (had === machine) return;
    if (had) EK.los(v);
    v.v = 0;
    v.neerzetten(...ERF);
    EK.verteld = true; // je hebt al gekozen
    EK.kies(machine);
    R.R.begin(v);
    waas();
    M.belVers = true;
  }
  /** wat je nu moet doen: { zin, naar }, met naar = { x, z } als je ergens heen moet */
  stap(id) {
    const { R, PR, tik } = this.app,
      { rit } = this.app.dorp() || {};
    switch (id) {
      case 'lopen': {
        const nog = Math.ceil(100 - PR.stand.lopen);
        return {
          zin:
            nog > 0
              ? t(tik ? 'Sleep links over het scherm. Nog {0} meter.' : 'Loop met W A S D. Nog {0} meter.', nog)
              : t('Klaar! Kies je volgende missie.'),
        };
      }
      case 'race':
        return { zin: t('Kies een parcours en kom als eerste over de streep.') };
      case 'ringen':
        return { zin: t('Kies een level en vlieg door de ringen.') };
      case 'trein':
        return { zin: t('Kies een rit en vertrek op tijd.') };
      case 'huur':
        return { zin: t('Open Munda en koop een pand.') };
      case 'werk':
        return { zin: t('Loop bij nummer 40 door de glazen deur naar binnen.'), naar: { x: DEUR.x, z: DEUR.z } };
      case 'vracht':
        if (rit) return { zin: t('Breng de lading naar {0}.', rit.doel.naam), naar: plaats(rit.doel) };
        return {
          zin: t(
            R.v?.variant === 'vrachtwagen' ? 'Rijd naar 1906 en laad de vrachtwagen.' : 'Leen de vrachtwagen bij 1906.',
          ),
          naar: FABRIEKSDEUR,
        };
    }
    return this.boeren(id);
  }
  /** de volgende stap van het werk met de trekker */
  boeren(id) {
    const { M, BK, tik } = this.app,
      { EK, trekker: v, B } = BK;
    if (!EK.klaar || !v || EK.machine(id)?.trekker !== v)
      return { zin: t('Haal de machine op het erf.'), naar: OP_HET_ERF };
    if (id === 'giertank') return { zin: BK.TK.missie.textContent };
    if (id === 'gelekipper') return { zin: BK.GK.missie.textContent };
    if (id === 'balen') {
      if (B.aantal) return { zin: t('Breng de balen naar de groene schuur en los ze daar.'), naar: LOSPLEK };
      const ver = (p) => Math.hypot(p.x - v.x, p.z - v.z),
        [naar] = B.L.filter((b) => b.waar === 'ligt' && !b.laag && !B.thuis(b))
          .map((b) => b.p)
          .sort((a, b) => ver(a) - ver(b));
      return { zin: t(tik ? 'Rijd naast een baal en tik op de kraan.' : 'Rijd naast een baal en druk op E.'), naar };
    }
    const land = M.weiland,
      [dwars, langs] = land.naar(v.x, v.z),
      erop = dwars > -RUIM && langs > -RUIM && dwars < land.breed + RUIM && langs < land.lang + RUIM,
      naar = { x: land.x, z: land.z };
    if (id === 'kipper') {
      if (BK.KK.W.vol < 0.02) return { zin: t('De bak is leeg. Kies hem opnieuw op het erf.'), naar: OP_HET_ERF };
      return erop
        ? { zin: t(tik ? 'Sta stil en tik op de bak om te kiepen.' : 'Sta stil en druk op E om te kiepen.') }
        : { zin: t('Rijd met de volle bak naar het weiland.'), naar };
    }
    if (!erop) return { zin: t('Rijd naar het groene weiland op de kaart.'), naar };
    const werkt = { maaier: BK.MK, hark: BK.HK, pers: BK.PK }[id].W.wil;
    if (id === 'maaier')
      return {
        zin: werkt ? t('Maai het hoge gras') : t(tik ? 'Tik op de schijven om te maaien' : 'Druk op E om te maaien'),
      };
    if (id === 'hark')
      return {
        zin: werkt
          ? t('Rijd over het gemaaide gras')
          : t(tik ? 'Tik op de hark om te harken' : 'Druk op E om te harken'),
      };
    return {
      zin: werkt ? t('Rijd over de rijen hooi') : t(tik ? 'Tik op de pers om te persen' : 'Druk op E om te persen'),
    };
  }
}
