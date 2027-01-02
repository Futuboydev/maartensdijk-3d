// Spelmenu met de bediening, muisgevoeligheid, beweging van de camera, verkeer en een link naar de huidige plek.
import { TREKKERS, TREKKERNAMEN, trekkerVrij } from './trekkerkeuze.js';
import { VORMEN } from './boer.js';
import { t, bijTaal } from './taal.js';

const $ = (s) => document.querySelector(s),
  graad = Math.PI / 180;
export function spelmenu({ bewaar, rustig, openVenster, ververs }) {
  function openMenu() {
    if ($('dialog[open]')) return;
    ververs();
    openVenster($('#menu'));
  }
  $('#k_menu').onclick = openMenu;
  const modus = document.createElement('p');
  modus.id = 'spelmodus';
  const sandbox = new URLSearchParams(location.search).get('modus') === 'sandbox';
  bijTaal(() => (modus.textContent = t(sandbox ? 'Sandbox' : 'Normaal spel')));
  $('#menu header').after(modus);
  const home = $('#naarhome');
  home.hidden = false;
  const snelHome = document.createElement('button');
  snelHome.id = 'k_home';
  snelHome.type = 'button';
  snelHome.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-8 9 8M5 10v11h5v-7h4v7h5V10"/></svg><b>Home</b>';
  snelHome.setAttribute('aria-label', 'Naar home');
  snelHome.style.cssText =
    'position:fixed;top:var(--top);right:calc(max(14px, env(safe-area-inset-right)) + 66px);z-index:4;display:grid;justify-items:center;gap:1px;min-width:64px;padding:6px 10px 4px;border-radius:10px;background:var(--bord);color:var(--wit);box-shadow:0 5px 16px #0c1f2e4d';
  snelHome.querySelector('svg').style.cssText =
    'width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round';
  snelHome.querySelector('b').style.fontSize = '12.5px';
  $('#k_alles').before(snelHome);
  const mobiel = matchMedia('(pointer: coarse), (max-width: 760px)');
  const plaatsHome = () => {
    snelHome.hidden = mobiel.matches;
    snelHome.style.display = mobiel.matches ? 'none' : 'grid';
    home.hidden = !mobiel.matches;
  };
  mobiel.addEventListener('change', plaatsHome);
  plaatsHome();
  snelHome.onclick = () => home.click();
  $('#naarhome').onclick = () => {
    if (!confirm(t('Terug naar home? Je verlaat de huidige sessie. Niet-opgeslagen voortgang kan verloren gaan.')))
      return;
    const url = new URL(location.href);
    url.search = '';
    url.hash = '';
    location.assign(url.href);
  };
  return {
    wissel() {
      if ($('#menu').open) $('#menu').close();
      else openMenu();
    },
    speler(S) {
      $('#gevoel').value = bewaar.lees('gevoel', 1);
      $('#gevoel').oninput = (e) => {
        S.gevoel = +e.target.value;
        bewaar.zet('gevoel', S.gevoel);
      };
      $('#bob').checked = bewaar.lees('bob', !rustig);
      $('#bob').onchange = (e) => {
        S.bob = e.target.checked;
        bewaar.zet('bob', S.bob);
      };
      $('#deel').onclick = async () => {
        const u =
          location.origin +
          location.pathname +
          `#${S.x.toFixed(0)},${(-S.z).toFixed(0)},${((((-S.kijk / graad) % 360) + 360) % 360).toFixed(0)}`;
        try {
          await navigator.clipboard.writeText(u);
          $('#deel').textContent = t('Link gekopieerd');
        } catch {
          prompt(t('Link naar deze plek'), u);
        }
        setTimeout(() => ($('#deel').textContent = t('Kopieer link naar deze plek')), 2200);
      };

      S.gevoel = +$('#gevoel').value;
      S.bob = $('#bob').checked;
    },
    verkeer(V) {
      $('#leven').checked = bewaar.lees('leven', true);
      $('#leven').onchange = (e) => {
        bewaar.zet('leven', e.target.checked);
        V.toon(e.target.checked);
      };

      V.toon($('#leven').checked);
    },
  };
}

const TOETSEN = [
  [
    'Lopen en fietsen',
    ['W A S D', 'lopen'],
    ['Muis, ← →', 'rondkijken'],
    ['Shift', 'rennen of doortrappen'],
    ['Shift G', 'voertuigshop en missies'],
    ['F', 'op en van de fiets'],
    ['C', 'door je eigen ogen of van achteren'],
    ['Spatie', 'schieten op het voetbalveld'],
  ],
  [
    'Voetbal',
    ['V', 'wedstrijd beginnen en stoppen'],
    ['W A S D', 'rennen over het veld'],
    ['X', 'passen, en afpakken zonder bal'],
    ['C', 'schieten, koppen en sliding'],
    ['Z', 'sprinten, steekpass en krul'],
    ['E', 'van speler wisselen'],
    ['Q', 'hoge voorzet'],
    ['F', 'schijnbeweging'],
  ],
  [
    'Auto',
    ['R', 'instappen en uitstappen'],
    ['Shift+R', 'op en van de motorfiets'],
    ['W S, A D', 'gas en rem, sturen'],
    ['W of S kort', 'een halve meter vooruit of achteruit'],
    ['Q E', 'rustiger of vlotter: stapvoets, dorp, vrij'],
    ['− +', 'doelsnelheid lager of hoger'],
    ['Spatie', 'handrem en driften'],
    ['Shift', 'turbo, in de stand Vrij'],
    ['Z', 'race beginnen en stoppen'],
    ['T', 'toeteren, op de fiets bellen'],
    ['H', 'rijhulp aan of uit'],
  ],
  [
    'Trekker',
    ['X', 'instappen en uitstappen'],
    ['Y', 'andere trekker'],
    ['B', 'balenwagen aan- en afkoppelen'],
    ['E', 'baal laden met de kraan'],
    ['Q', 'kiepen en lossen'],
    ['Q', 'met de VGM-kipper of de opraapwagen: zelf in de hakselaar, en terug'],
    ['N', 'bij het hakselen: chauffeur inhuren of stoppen'],
  ],
  [
    'Helikopter',
    ['H', 'instappen, landen en uitstappen'],
    ['Spatie, Shift', 'omhoog en omlaag'],
    ['W S, A D', 'vooruit en achteruit, draaien'],
    ['Q E', 'opzij'],
  ],
  [
    'Chinook en parachute',
    ['K', 'instappen, landen en uitstappen'],
    ['O', 'eruit springen'],
    ['Spatie', 'parachute openen'],
    ['A D', 'sturen'],
    ['S', 'remmen, vlak voor de grond'],
  ],
  [
    'F-35',
    ['J', 'instappen, landen en uitstappen'],
    ['Spatie, Shift', 'omhoog en omlaag'],
    ['W vasthouden', 'naverbrander'],
    ['L', 'laag over de daken scheren'],
    ['T', 'flares'],
    ['B', 'schieten, aan de grond: drones onderscheppen'],
    ['N', 'ander wapen, vasthouden is afwerpen'],
    ['I', 'ringenspel beginnen en stoppen'],
  ],
  [
    'Dorpskerk',
    ['Groene deur', 'erdoorheen lopen, naar binnen en naar buiten'],
    ['E', 'bij het orgel: spelen'],
    ['Z tot M, Q tot R', 'de toetsen van het orgel'],
    ['Esc', 'stoppen met spelen'],
  ],
  [
    'Camera en scherm',
    ['C, 1 tot 7', 'andere camera'],
    ['Wiel', 'dichterbij en verder weg'],
    ['P', 'foto maken'],
    ['M', 'kaart'],
    ['U', 'samen spelen'],
    ['G', 'geluid aan of uit'],
    ['Esc', 'muis terug'],
  ],
];
bijTaal(() =>
  $('#toetsen dl').replaceChildren(
    ...TOETSEN.flatMap(([kop, ...l]) => {
      const E = (n, s) => Object.assign(document.createElement(n), { textContent: t(s) });
      return [E('h4', kop), ...l.flatMap(([a, b]) => [E('dt', a), E('dd', b)])];
    }),
  ),
);

/** In de winkel en bij de instellingen kun je ook te voet alvast een uitvoering kiezen. */
export function trekkerkeuze(vak, kas, rit, wissel) {
  const lijst = vak.querySelector('select'),
    bericht = vak.querySelector('[role="status"]');
  bericht.textContent = '';
  lijst.replaceChildren();
  for (const vorm of TREKKERS) {
    const vrij = trekkerVrij(vorm, kas),
      naam = t(TREKKERNAMEN[vorm]);
    const reden = vrij
      ? ''
      : vorm === 'vierwieler'
        ? t('Voltooi de vakmanmissie')
        : !kas.voltooid('balen')
          ? t('Voltooi ook de balenmissie')
          : t('Breng een vracht maïs naar de kuilplaat');
    const wat = VORMEN[vorm].wat;
    const specs =
      Math.round(wat.top * 3.6) +
      ' km/u · ' +
      t('Trekkracht') +
      ' ' +
      wat.trek[0] +
      ' · ' +
      t('Grip') +
      ' ' +
      wat.greep.gras;
    const optie = new Option((vrij ? naam : t('{0} (op slot)', naam) + ' — ' + reden) + ' · ' + specs, vorm);
    optie.disabled = !vrij;
    lijst.add(optie);
  }
  lijst.value = rit.vorm;
  lijst.disabled = rit.wacht;
  lijst.onchange = async () => {
    lijst.disabled = true;
    bericht.textContent = '';
    try {
      await wissel(lijst.value, (tekst) => (bericht.textContent = tekst));
    } finally {
      lijst.value = rit.vorm;
      lijst.disabled = false;
    }
  };
}
