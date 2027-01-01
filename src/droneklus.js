// Drones onderscheppen met de F-35: de missie, de vuurknop, wat je in je helm ziet, de stippen op de kaart en de beloning. Hoe de
// drones vliegen en wanneer iets raak is rekent drones.js uit, en hoe het eruitziet staat in dronebeeld.js.
import { Dronebeeld } from './dronebeeld.js';
import { Drones, GOLVEN, WAPENS } from './drones.js';
import { bedrag } from './saldobalk.js';
import { t } from './taal.js';

const HOOG = 260, // zo hoog begin je
  AFSTAND = 1700, // en zo ver van de drones
  WEG = 25; // zo lang mag je uit het toestel zijn, in seconden
const $ = (q) => document.querySelector(q);

export class Droneklus {
  /**
   * op = { R, melding, tik = bediening met je duim, pad() = met een controller, bezig() = race, ringen of rondvlucht,
   * eigen() = heb je een F-35, mag() = hetzelfde maar dan gaat anders de winkel open, stapIn() = erin, loon(sterren) = wat je verdient, missie(id) = kaartje in beeld,
   * verdwaald = wat een gemist schot aanricht }
   */
  constructor(M, S, G, op) {
    Object.assign(this, { M, S, G, op });
    this.W = new Drones(Math.random, (x, z) => M.hoogte(x, z));
    this.vuur = false;
    this.uit = this.klok = 0;
    this.gezegd = {};
    const b = (this.knop = $('#d_vuur')),
      zet = (aan) => () => {
        this.trekker(aan);
        b.classList.toggle('in', aan);
      };
    b.addEventListener('pointerdown', (e) => {
      b.setPointerCapture(e.pointerId);
      zet(true)();
    });
    for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(e, zet(false));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  /** de F-35, als jij erin zit */
  get v() {
    const { v } = this.op.R;
    return v?.soort === 'f35' ? v : null;
  }
  get aan() {
    return !!this.v && this.W.aan && !this.op.bezig();
  }
  /** een missie: je hangt in de lucht met de drones voor je */
  async begin(nr) {
    const { M, W, S, op } = this;
    if (op.R.wacht || op.bezig() || !op.mag()) return;
    if (!this.v) {
      if (op.R.v && !op.uitVoertuig()) return;
      if (!(await op.stapIn())) return;
    }
    const { v } = this;
    if (!v) return;
    this.maakBeeld();
    // is een ander in je kamer al bezig, dan help je die
    const p = W.gast && W.aan && !W.klaar ? W.plek : W.start(nr),
      x = p.x,
      z = p.z + AFSTAND;
    this.gezegd = {};
    this.op.verdwaald?.begin();
    this.uit = 0;
    this.vuur = false;
    v.motor = true;
    v.inLucht({ x, y: Math.max(HOOG, M.hoogte(x, z) + 90), z, kijk: 0, vaart: 130 });
    S.zet(x, z, 0);
    op.R.R.begin(v);
    op.klaargezet();
    this.G.drone?.('golf');
    op.melding(t('Onbekende drones boven het dorp! Haal ze neer voor ze wegvliegen.'), 6000);
  }
  maakBeeld() {
    this.beeld ||= new Dronebeeld(this.M, this.W);
  }
  /** aan welk toestel de rook en brokstukken hangen: dat van jou, of van wie er vliegt */
  get rook() {
    return this.v || this.ander?.() || null;
  }
  weg() {
    this.W.rust();
    this.vuur = false;
    this.beeld?.tik(0, null);
  }
  /** de vuurknop in of los; geeft of dat hier iets betekent */
  trekker(aan) {
    this.vuur = !!aan && this.aan && !this.v.staat;
    if (aan && this.aan && this.v.staat) this.op.melding(t('Eerst opstijgen'), 1600);
    return this.aan;
  }
  /** de toets B: in de F-35 zonder drones begint de missie */
  toets(code) {
    if (code !== 'KeyB' || !this.v || this.op.bezig()) return false;
    if (this.aan) return this.trekker(true);
    this.op.missie('drones');
    this.begin().catch((e) => console.error(e));
    return true;
  }
  toetsUit(code) {
    if (code === 'KeyB') this.vuur = false;
  }
  get druk() {
    return this.op.tik ? t('Tik op het vizier') : this.op.pad() ? t('Druk op RB') : t('Druk op B');
  }
  /** voor het kaartje in beeld */
  stap() {
    const { W, v, op } = this;
    if (!op.eigen()) return { zin: t('Je hebt een eigen F-35 nodig. Die koop je in de shop.') };
    if (W.klaar)
      return { zin: t('Klaar! Je haalde {0} van de {1} drones neer.', W.neer, this.alle), stap: [W.neer, this.alle] };
    if (!W.aan) return { zin: t('Kies de missie opnieuw voor nieuwe drones.') };
    const stap = [W.neer, this.alle],
      naar = W.doel || W.drones[0] || W.plek;
    if (!v) return { zin: t(op.tik ? 'Stap in de F-35.' : 'Stap in de F-35 met J.'), stap };
    if (!W.drones.length) return { zin: t('Goed zo. Er komen er nog meer aan.'), stap };
    const over = t('Golf {0} van {1}, nog {2} s.', W.golf + 1, GOLVEN.length, Math.ceil(W.tijd));
    if (!W.tijd) return { zin: t('De drones vliegen weg!'), naar, stap };
    if (!W.doel || !W.lock) return { zin: over + ' ' + t('Draai je neus naar de drone.'), naar, stap };
    if (W.wapen === 'kanon' && W.afstand < WAPENS.kanon.ver)
      return {
        zin: over + ' ' + t(op.tik ? 'Houd het vizier vast.' : op.pad() ? 'Houd RB vast.' : 'Houd B vast.'),
        naar,
        stap,
      };
    if (W.vast) return { zin: over + ' ' + t('{0} om te schieten.', this.druk), naar, stap };
    return { zin: over + ' ' + t('Vlieg dichterbij.'), naar, stap };
  }
  get alle() {
    return GOLVEN.reduce((n, g) => n + g.drones, 0);
  }
  /** plek, vaart en neus van het toestel; en niets als het staat of als jij er niet in zit */
  toestel() {
    const { v } = this;
    if (!v || v.staat) return null;
    const n = v.v.clone().set(0, 0, -1).applyQuaternion(v.q);
    return { x: v.midden.x, y: v.midden.y, z: v.midden.z, vx: v.v.x, vy: v.v.y, vz: v.v.z, nx: n.x, ny: n.y, nz: n.z };
  }
  tik(dt) {
    const { W, op, beeld } = this,
      { v } = this,
      knop = this.knop,
      aan = this.aan;
    if (knop.hidden === aan) knop.hidden = !aan;
    if (!W.aan) return;
    // ringenspel, race of te lang weg: dan is het over
    this.uit = v || W.gast ? 0 : this.uit + dt;
    if (op.bezig() ? op.anders() : this.uit > WEG) return this.weg();
    if (!aan || v.staat) this.vuur = false;
    if (v?.staat && !v.motor) W.vul(); // op de grond wordt alles weer gevuld
    for (const e of W.tik(dt, this.toestel(), this.vuur)) this.gebeurt(e);
    beeld.tik(dt, v, this.rook);
    this.klok += dt;
    if (aan && W.lock > 0 && !W.vast && W.wapen !== 'kanon' && this.klok > 0.18) {
      this.klok = 0;
      this.G.drone?.('zoek');
    }
  }
  gebeurt([wat, d]) {
    const { G, op, v, beeld } = this,
      ver = d?.x === undefined || !v ? 0 : Math.hypot(d.x - v.x, d.z - v.z);
    if (wat === 'raak') {
      beeld.knal(d, this.rook);
      G.drone?.('raak', ver);
      if (this.W.drones.some((q) => !q.af)) op.melding(t('Raak!'), 900);
    } else if (wat === 'ander') {
      // een ander had hem; d kan hier al weg zijn
      beeld.knal(d, this.rook);
      if (v) G.drone?.('raak', ver);
    } else if (wat === 'treffer') {
      beeld.vonk(d, v);
      G.drone?.('treffer', ver);
    } else if (wat === 'bots') v?.stoot(0.8, false, 12);
    else if (wat === 'raket') {
      G.drone?.('raket');
      v?.stoot(0.25, true);
    } else if (wat === 'schot') G.drone?.('schot');
    else if (wat === 'lock') this.W.wapen !== 'kanon' && G.drone?.('lock');
    else if (wat === 'geenlock') this.eens('lock', t('Houd je neus op de drone tot de cirkel dicht is.'), 3600);
    else if (wat === 'leeg') op.melding(t('Alles is op. Land om bij te vullen, of wacht op de volgende golf.'), 3000);
    else if (wat === 'inslag') this.inslag(d);
    else if (wat === 'weg') this.eens('weg' + this.W.golf, t('Er is een drone ontsnapt.'), 2600);
    else if (wat === 'golf') {
      G.drone?.('golf');
      op.melding(t('Golf {0}: {1} drones. Je bent bijgevuld.', d + 1, GOLVEN[d].drones), 4000);
    } else if (wat === 'klaar') this.klaar(d);
  }
  /** een schot ernaast: soms breekt er brand uit, en dat kost geld */
  inslag(q) {
    const w = this.op.verdwaald?.inslag(q);
    if (!w) return;
    const waar = t(
        w.waar === 'dorp' ? 'Een gemist schot geeft brand in het dorp!' : 'Een gemist schot geeft brand in het bos!',
      ),
      boete = w.boete ? ' ' + t('Boete: {0}. Blus de brand, dan krijg je die terug.', bedrag(w.boete)) : '';
    this.op.melding(waar + boete, 7000);
  }
  /** een tip hoor je per missie maar een keer */
  eens(wat, tekst, ms) {
    if (this.gezegd[wat]) return;
    this.gezegd[wat] = true;
    this.op.melding(tekst, ms);
  }
  klaar(sterren) {
    const { G, op, W } = this,
      ster = '★'.repeat(sterren) + '☆'.repeat(3 - sterren) + ' ';
    if (!sterren) return op.melding(ster + t('Te veel drones zijn ontsnapt. Probeer het nog eens.'), 7000);
    G.brandweer?.('klaar');
    // in een kamer kan een ander alles hebben neergehaald, dan verdien jij niets
    const geld = W.mijn.size ? op.loon(sterren) : 0,
      zin = ster + t('{0} van de {1} drones neergehaald!', W.neer, this.alle);
    op.melding(geld ? zin + ' ' + t('Je verdient {0}.', bedrag(geld)) : zin, 7000);
  }
  /** in de helm: om elke drone een hoekje, om het doel een cirkel die dichtloopt, en je wapen met wat er nog is */
  helm(H) {
    if (!this.aan) return;
    const { W } = this,
      { x, u, b, h } = H,
      groen = '#8dffa6',
      rood = '#ff5a46',
      mx = b / 2,
      my = h * (b < h ? 0.47 : 0.5),
      { wapen } = W;
    x.save();
    for (const d of W.drones) {
      if (d === W.doel) continue;
      const p = H.plek(d);
      if (!p) continue;
      x.strokeStyle = x.fillStyle = groen;
      const r = 7 * u;
      H.lijn([p[0], p[1] - r], [p[0] + r, p[1]], [p[0], p[1] + r], [p[0] - r, p[1]], [p[0], p[1] - r]);
    }
    const p = W.doel && H.plek(W.doel);
    if (p && W.lock > 0) {
      x.strokeStyle = x.fillStyle = W.vast ? rood : groen;
      x.lineWidth = 3;
      x.beginPath();
      x.arc(p[0], p[1], 27 * u, -Math.PI / 2, -Math.PI / 2 + W.lock * 2 * Math.PI);
      x.stroke();
      if (W.vast) H.tekst(t('DOEL VAST'), p[0], p[1] - 40 * u, 15);
    }
    if (wapen === 'kanon') {
      // waar het kanon heen wijst
      const n = this.toestel(),
        q = n && H.plek(W.richt(n) ? W.doel : { x: n.x + n.nx * 600, y: n.y + n.ny * 600, z: n.z + n.nz * 600 });
      if (q) {
        x.strokeStyle = this.vuur ? rood : groen;
        x.beginPath();
        x.arc(...q, 15 * u, 0, 7);
        x.stroke();
        H.lijn([q[0] - 3, q[1]], [q[0] + 3, q[1]]);
        H.lijn([q[0], q[1] - 3], [q[0], q[1] + 3]);
      }
    }
    // onder de snelheid, waar het de drones niet in de weg zit
    x.fillStyle = W.over[wapen] ? groen : rood;
    x.strokeStyle = groen;
    H.tekst(
      `${WAPENS[wapen].naam}  ${W.over[wapen]}`,
      Math.max(122 * u, mx - Math.min(b / 2 - 78 * u, 285 * u)),
      my + 154 * u,
      18,
      'right',
    );
    x.restore();
  }
  /** het doel voor de helm: hoeken en een pijl als het buiten beeld ligt */
  get doel() {
    const { doel } = this.W;
    if (!this.aan || !doel) return null;
    return { x: doel.x, y: doel.y, z: doel.z, r: 4 };
  }
  /** stippen op de grote kaart: [x, noord, soort] */
  stippen() {
    return this.W.aan && (this.v || !this.W.gast) ? this.W.drones.map((d) => [d.x, -d.z, 'vuur']) : [];
  }
  /** en op de minikaart; wat buiten beeld ligt, staat op de rand */
  mini(c, punt) {
    if (!this.W.aan || (this.W.gast && !this.v)) return;
    for (const d of this.W.drones) {
      const [a, b] = punt(d.x, d.z),
        k = Math.max(1, Math.hypot(a - 168, b - 168) / 150);
      c.beginPath();
      c.arc(168 + (a - 168) / k, 168 + (b - 168) / k, d === this.W.doel ? 12 : 9, 0, 7);
      c.fillStyle = '#e4351b';
      c.strokeStyle = '#fff';
      c.lineWidth = 4;
      c.fill();
      c.stroke();
    }
  }
}
