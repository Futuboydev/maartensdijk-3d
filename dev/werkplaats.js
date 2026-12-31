import { verbeterpunten } from './punten.js';
import { werktuigen, toonbank } from './werktuigen.js';
import { machinebediening } from './machinebediening.js';
import { modelpaneel } from './modelpaneel.js';
import { Speler } from '../src/speler.js';
import { CAMERA } from '../src/rit.js';
import { VORMEN } from '../src/boer.js';
import { bedieningsfocus, hoogteknoppen, vrijeStap } from './vluchtinvoer.js';

import { SEIZOENEN } from '../src/seizoen.js';

const vind = (s) => document.querySelector(s),
  doek = vind('canvas'),
  info = vind('output');
// De wereld ligt naast deze map, ook als de hele site in een submap staat zoals bij GitHub Pages.
const DATA = '../data/';

/** terug naar het spel waar je vandaan kwam, dus ook naar de Sandbox */
function terugweg() {
  const spel = new URL('../', location.href);
  try {
    const van = new URL(document.referrer);
    if (van.origin === spel.origin && van.pathname === spel.pathname) vind('#terug').href = van.href;
  } catch {
    // rechtstreeks geopend: dan naar het startscherm
  }
}
export async function start(Motor, Rit, EigenFiets) {
  terugweg();
  const M = new Motor(doek, DATA, { werkers: 2 }),
    { plekken } = await M.L.json('plekken.json');
  const plek = vind('#plek'),
    jaar = vind('#jaar'),
    veld = vind('fieldset');
  plekken.forEach((p, i) => plek.add(new Option(p.naam, i)));
  for (const s of Object.keys(SEIZOENEN)) jaar.add(new Option(s, s));
  jaar.value = 'zomer';
  await M.laadBasis([plekken[0].x, -plekken[0].y]);
  M.seizoen(jaar.value);
  M.G.plaatjes(M.R, 192);
  M.kwaliteit(new URLSearchParams(location.search).get('kwaliteit') === 'laag' ? 'laag' : 'midden');
  const maat = () => M.maat(doek.clientWidth, doek.clientHeight, Math.min(devicePixelRatio, 1.5));
  maat();
  new ResizeObserver(maat).observe(doek.parentElement);
  const S = new Speler((x, z, h) => M.vast(x, z, h), doek);
  S.losseMuis = true;
  const kaart = new Image();
  kaart.src = DATA + 'kaart.webp';
  await kaart.decode();
  const R = new Rit({ M, S, kaart, naam: (x, z) => M.naam(x, z) });
  const bank = toonbank(M);
  const machine = machinebediening(vind('#machineproef'), bank, vind('#speel'));
  const modelinfo = modelpaneel(vind('#modelgegevens'));
  bedieningsfocus(S, vind('aside'), vind('#knoppen'));
  const hoogte = hoogteknoppen(R.duim, vind('#hoger'), vind('#lager'));
  let fiets,
    vrij = false,
    y = 30,
    draaien = false,
    keuze,
    vorig = 0,
    bericht = '',
    waarschuwing = '';
  // De metingen in driehoekgrens.mjs wachten hierop: zolang er huizen bij komen, loopt de telling op.
  M.laadRest().then(
    () => (doek.dataset.dorp = 'compleet'),
    () => (waarschuwing = 'Een deel van het dorp ontbreekt.'),
  );
  jaar.onchange = () => M.seizoen(jaar.value);
  vind('#tijdstip').oninput = (e) => {
    const uur = Number(e.target.value),
      minuut = Math.round(uur * 60);
    M.dag.zet(uur);
    M.schp = M.schN = null;
    M.belVers = M.B.leeg = true;
    const tijd = String(Math.floor(minuut / 60)).padStart(2, '0') + ':' + String(minuut % 60).padStart(2, '0');
    vind('#tijdwaarde').textContent = tijd;
    e.target.setAttribute('aria-valuetext', tijd);
  };
  S.opKijk = (a, b) => {
    if (bank.actief) {
      draai(false);
      bank.draai(a, b);
      return true;
    }
    if (!R.v) return false;
    draai(false);
    R.R.draai(a, b);
    return true;
  };
  function draai(aan) {
    draaien = aan;
    vind('#draai').setAttribute('aria-pressed', String(aan));
  }
  function camera(n) {
    if (!R.v) return;
    draai(false);
    R.camera(n);
    doek.focus();
  }
  vind('#rond').onclick = () => camera('rondom');
  vind('#draai').onclick = () => {
    const aan = !draaien;
    camera('rondom');
    draai(aan);
  };
  vind('#camera').onclick = () => camera();
  vind('#rij').onclick = () => camera('achter');
  const zoom = (f) => (bank.actief ? bank.zoom(f) : R.R.schuif(f));
  vind('#speel').onclick = (e) => {
    const aan = e.target.getAttribute('aria-pressed') !== 'true';
    if (aan) bank.automatisch();
    e.target.setAttribute('aria-pressed', String(aan));
  };
  vind('#plus').onclick = () => zoom(0.85);
  vind('#min').onclick = () => zoom(1 / 0.85);
  doek.onwheel = (e) => {
    if (R.v || bank.actief) {
      e.preventDefault();
      zoom(Math.exp(0.001 * e.deltaY));
    }
  };
  async function kies(item, punt) {
    if (veld.disabled) return;
    veld.disabled = true;
    S.aan = false;
    S.stop();
    hoogte.toon(false);
    draai(false);
    vind('#knoppen').style.display = 'none';
    bericht = 'Laden…';
    keuze = item;
    bank.weg();
    machine.toon(null);
    modelinfo.toon(null);
    const voertuig = item.soort in CAMERA;
    for (const id of ['rij', 'camera', 'rond']) vind('#' + id).hidden = !voertuig;
    for (const id of ['draai', 'min', 'plus']) vind('#' + id).hidden = !voertuig && item.soort !== 'werktuig';
    vind('#speel').hidden = item.soort !== 'werktuig';
    vind('#speel').setAttribute('aria-pressed', 'false');
    for (const knop of veld.querySelectorAll('#lijst button')) knop.setAttribute('aria-pressed', 'false');
    try {
      if (R.v) {
        const oud = R.v;
        R.klaar();
        M.eigen = null;
        oud.toon(false);
      }
      if (S.fiets) {
        fiets.af();
        fiets.toon(false);
      }
      S.fiets = false;
      const p = plekken[plek.selectedIndex];
      S.zet(p.x, -p.y, (-(p.k || 0) * Math.PI) / 180);
      vrij = item.soort === 'vrij';
      y = 32;
      if (vrij) {
        S.hoogte = -0.5;
        hoogte.toon(true);
        vind('#knoppen').style.display = 'flex';
      }
      if (punt) {
        Object.assign(S, { x: punt.x, z: punt.z, kijk: punt.kijk, hoogte: punt.hoogte });
        y = punt.y;
      }
      if (item.soort === 'werktuig') {
        await bank.zet(item, S);
        machine.toon(item);
        vind('#knoppen').style.display = 'flex';
      } else if (item.soort === 'fiets') {
        fiets ||= await EigenFiets.laad(M);
        S.fiets = true;
        fiets.achter = true;
        fiets.op(S);
      } else if (voertuig) {
        if (item.vorm && !(await R.wissel(item.vorm))) throw Error('Onvoldoende ruimte voor deze trekker.');
        if (!(await R.neem(item.soort))) throw Error('Geen ruimte. Kies een andere startplek.');
        camera('rondom');
        hoogte.toon(!!R.v.lucht);
        vind('#knoppen').style.display = 'flex';
      }
      modelinfo.toon(bank.modelvoertuig || R.v || (S.fiets ? fiets : null));
      M.belVers = true;
      item.knop.setAttribute('aria-pressed', 'true');
      bericht = '';
    } catch (e) {
      bericht = e.message;
      console.error(e);
    } finally {
      veld.disabled = false;
      S.aan = true;
      doek.focus();
    }
  }
  const namen = { auto: 'Sportwagen', heli: 'Helikopter', f35: 'F-35', chinook: 'Chinook' };
  function groep(titel, items) {
    const kop = document.createElement('h2'),
      lijst = document.createElement('section');
    kop.textContent = titel;
    vind('#lijst').append(kop, lijst);
    for (const item of items) {
      const b = (item.knop = document.createElement('button'));
      b.textContent = item.naam;
      b.onclick = () => kies(item);
      lijst.append(b);
    }
  }
  const lopen = { naam: 'Lopen', soort: 'lopen' };
  const vlucht = { naam: 'Vrij vliegen', soort: 'vrij' };
  verbeterpunten(
    () => ({ x: S.x, z: S.z, kijk: S.kijk, hoogte: vrij ? S.hoogte : -0.38, y: vrij ? y : 12 }),
    (p) => kies(vlucht, p),
    M.I.rand,
  );
  groep('Dorp', [lopen, vlucht, { naam: 'Fiets', soort: 'fiets' }]);
  groep(
    'Voertuigen',
    Object.keys(CAMERA)
      // de hakselaar staat al bij de werktuigen
      .filter((s) => !['trekker', 'parachute', 'hakselaar'].includes(s))
      .map((soort) => ({ soort, naam: namen[soort] || soort })),
  );
  groep(
    'Machines',
    Object.keys(VORMEN).map((vorm) => ({ vorm, soort: 'trekker', naam: 'Trekker ' + vorm })),
  );
  groep('Werktuigen', werktuigen);
  plek.onchange = () => kies(keuze);
  veld.disabled = false;
  await kies(lopen);
  function beeld(nu) {
    const dt = Math.min(0.06, (nu - vorig) / 1000);
    vorig = nu;
    let p;
    if (vind('#kaartvenster').open) {
      S.stop();
      hoogte.stop();
      requestAnimationFrame(beeld);
      return;
    }
    if (!veld.disabled) {
      if (bank.actief) {
        if (draaien) bank.draai(dt * 0.55, 0);
        p = bank.beeld(dt, vind('#speel').getAttribute('aria-pressed') === 'true');
      } else if (R.v) {
        if (draaien) R.R.draai(dt * 0.55, 0);
        p = R.tik(dt);
      } else if (vrij) {
        y = vrijeStap(S, y, dt, R.duim);
      } else {
        S.tik(dt);
        if (S.fiets) p = fiets.tik(dt, S, (...a) => R.R.ruimte(...a));
      }
    }
    if (p) M.teken(p.x, p.y, p.z, p.kijk, p.hoogte, dt, p.o);
    else M.teken(S.x, vrij ? y : S.oog + S.h, S.z, S.kijk, S.hoogte, dt);
    modelinfo.ververs(nu);
    const v = R.v,
      stand = v ? CAMERA[v.soort][R.R.stand[v.soort]] : '';
    const tekst =
      bericht ||
      [
        keuze.naam,
        stand,
        v?.voet ? 'Botsvlak ' + (2 * v.voet[0]).toFixed(2) + ' × ' + (2 * v.voet[1]).toFixed(2) + ' m' : '',
        'X ' + S.x.toFixed(1) + ' · Z ' + S.z.toFixed(1),
        vrij ? 'Hoogte ' + y.toFixed(1) + ' m' : '',
        M.R.info.render.triangles + ' driehoeken',
        waarschuwing,
      ]
        .filter(Boolean)
        .join('  ·  ');
    if (info.textContent !== tekst) info.textContent = tekst;
    requestAnimationFrame(beeld);
  }
  requestAnimationFrame(beeld);
}
