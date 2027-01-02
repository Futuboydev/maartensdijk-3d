import { maakOpslag } from './opslag.js';
import { Motor, STAND } from './motor.js';
import { Speler } from './speler.js';
import { Geluid } from './geluid.js';
import { Rit } from './rit.js';
import { LAAGSTE } from './parachute.js';
import { STANDEN } from './camera.js';
import { EigenFiets } from './eigenfiets.js';
import { Grotestalbezoek } from './grotestalbezoek.js';
import { Balenklus, HULP as BALENHULP } from './balenklus.js';
import { Voerklus } from './voerklus.js';
import { Akkerklus } from './akkerklus.js';
import { TempoScherm, HULP as TEMPOHULP } from './temposcherm.js';
import { GroteKaart } from './kaart.js';
import { Leven } from './leven.js';
import { Voetbal } from './voetbal.js';
import { Wedstrijd } from './wedstrijd.js';
import { Spelers } from './spelers.js';
import { Ringen, LEVELS } from './ringen.js';
import { RingBeeld } from './ringbeeld.js';
import { RingScherm } from './ringscherm.js';
import { Race, RACEAUTO, RACETREKKER } from './race.js';
import { WEGMODELLEN } from './wegmodellen.js';
import { TREKKERNAMEN, trekkerVrij, volgendeTrekker } from './trekkerkeuze.js';
import { drukt, doorDeLucht, fietsStap, overDeWeg } from './kinderstand.js';
import { LUCHTBANEN, Luchtrace } from './luchtrace.js';
import { BANEN } from './racebaan.js';
import { RaceBeeld, Vlam } from './racebeeld.js';
import { Bandenrook } from './bandenrook.js';
import { Schadebeeld } from './schadebeeld.js';
import { Samenblus } from './samenblus.js';
import { Samenbos } from './samenbos.js';
import { Samendrones } from './samendrones.js';
import { Treffers } from './treffers.js';
import { Samenschade } from './samenschade.js';
import { Conditie, HOUDT, procent, welk } from './conditie.js';
import { Crash } from './crash.js';
import { Garagebezoek, waarheen } from './garagebezoek.js';
import { Voorladen } from './voorladen.js';
import { RaceScherm, plaatsNaam, tijd as raceTijd } from './racescherm.js';
import { SPORT } from './auto.js';
import { laadWegen } from './weg.js';
import { Foto } from './foto.js';
import { Pad } from './pad.js';
import { inStappen, LANGSTE } from './stappen.js';
import { Helm } from './helm.js';
import { Rondleiding } from './rondleiding.js';
import { Land } from './land.js';
import { Landbeeld } from './landbeeld.js';
import { Hooilanden, hooiland, HOOILANDEN } from './velden.js';
import { Trailer } from './trailer.js';
import { Kerk } from './kerk.js';
import { KerkBeeld } from './kerkbeeld.js';
import { Dorpswegje } from './dorpswegje.js';
import { Dorpswegerf } from './dorpswegbeeld.js';
import { Erfvloer } from './erfvloer.js';
import { Koffiehuis } from './koffiehuis.js';
import { Schuurbezoek } from './schuurbezoek.js';
import { Klasbezoek } from './klasbezoek.js';
import { Sporthalbezoek } from './sporthalbezoek.js';
import { Blusklus } from './blusklus.js';
import { Krantklus } from './krantklus.js';
import { Bezorgklus } from './bezorgklus.js';
import { Taxiklus } from './taxiklus.js';
import { Rondklus } from './rondklus.js';
import { Verteller } from './verteller.js';
import { Makers } from './makers.js';
import { Kerkdienst } from './kerkdienst.js';
import { Kerkgangers } from './kerkgangers.js';
import { laadModel } from './voertuig.js';
import { Bosklus } from './bosklus.js';
import { Droneklus } from './droneklus.js';
import { Verdwaald } from './verdwaald.js';
import { Brandweerbezoek } from './brandweerbezoek.js';
import { afstand, Opendeuren } from './opendeur.js';
import { Raadhuisbezoek } from './raadhuisbezoek.js';
import { Koeienerf } from './koeienerf.js';
import { Stalbezoek } from './stalbezoek.js';
import { Slagerijbezoek } from './slagerijbezoek.js';
import { Kantinebezoek } from './kantinebezoek.js';
import { PLEK as MASTPLEK } from './zendmast.js';
import { Bakkerbezoek } from './bakkerbezoek.js';
import { Bloemistbezoek } from './bloemistbezoek.js';
import { Snackbarbezoek } from './snackbarbezoek.js';
import { Kapperbezoek } from './kapperbezoek.js';
import { Boekbezoek } from './boekbezoek.js';
import { Slagersbezoek } from './slagersbezoek.js';
import { Eetbezoek } from './eetbezoek.js';
import { Kledingbezoek } from './kledingbezoek.js';
import { Drogistbezoek } from './drogistbezoek.js';
import { Biebbezoek } from './bibliotheekbezoek.js';
import { Tankbezoek } from './tankbezoek.js';
import { Fietsbezoek } from './fietsmaakbezoek.js';
import { Dierenbezoek } from './dierenartsbezoek.js';
import { IJsbezoek } from './ijsbezoek.js';
import { Panbezoek } from './panbezoek.js';
import { Supermarktbezoek } from './supermarktbezoek.js';
import { EIGEN } from './bakwagen.js';
import { DEUR as WAGENBOUW } from './wagenbouw.js';
import { Wagenbouwbezoek } from './wagenbouwbezoek.js';
import { Maartenbezoek } from './maartenbezoek.js';
import { Machinistbezoek } from './machinistbezoek.js';
import { Reisbezoek } from './reisbezoek.js';
import { Torenbezoek } from './torenbezoek.js';
import { Grapbezoek } from './grapbezoek.js';
import { OrgelScherm } from './orgelscherm.js';
import { frequentie } from './orgel.js';
import { Dorp } from './dorp.js';
import { Groepschat } from './groepschat.js';
import { Samenspel } from './samenspel.js';
import { FASE, RINGEN } from './samenrace.js';
import { Neerslag } from './neerslag.js';
import { Dagkeuze } from './dagkeuze.js';
import { Jaarloop } from './jaarloop.js';
import { Regen } from './regen.js';
import { Meekijker, Spil, VOETBAL, ploegen } from './samenbal.js';
import { Tikscherm } from './tikscherm.js';
import { SamenScherm } from './samenscherm.js';
import { Robots } from './robots.js';
import { BEDRIJVEN } from './beurs.js';
import { bedrijfBij, BOTSING, BRAND, brandBij, NIEUWS } from './beursnieuws.js';
import { Saldobalk } from './saldobalk.js';
import { Taakbalk } from './taakbalk.js';
import { Loonklus } from './loonklus.js';
import { Missies, svg as missieTeken } from './missies.js';
import { bijDeur, Missiewerk } from './missiewerk.js';
import { beeldkeuze } from './beeldkeuze.js';
import { Jezelf } from './jezelf.js';
import { Garderobe, VLUG, naarRij } from './garderobe.js';
import { Kleedbezoek } from './kleedbezoek.js';
import { fietskleren } from './medespeler.js';
import { kleedscherm } from './kleedscherm.js';
import { spelmenu, trekkerkeuze } from './spelmenu.js';
import { KLEUREN, leesCode } from './samen.js';
import { Meting } from './meting.js';
import { t, bijTaal, zetTaal } from './taal.js';
import { zetLiggend } from './liggend.js';
import { Winkel } from './winkel.js';
import { eigenaars, Kadaster } from './eigenaar.js';
import { Bankbode } from './bankscherm.js';
import { Munda } from './munda.js';
import { PANDEN, plekBij, uitPand } from './pand.js';
import { Pandbeeld } from './pandbeeld.js';
import { Progressie, VOERTUIGEN, VASTGOED } from './progressie.js';
const $ = (s) => document.querySelector(s),
  doek = $('#doek'),
  body = document.body,
  tik = matchMedia('(pointer:coarse)').matches,
  rustig = matchMedia('(prefers-reduced-motion:reduce)').matches;
const keuze = new URLSearchParams(location.search).get('modus'),
  sandbox = keuze === 'sandbox',
  nul = keuze === 'nul';
const graad = Math.PI / 180,
  bewaar = maakOpslag(sandbox, undefined, nul),
  CO = new Conditie(bewaar); // hoe heel je voertuigen zijn
let M,
  S,
  P,
  G = new Geluid(),
  staat = 'laden',
  plek = null,
  meldT = 0,
  R, // auto, trekker, helikopter, F-35, Chinook en parachute
  V, // verkeer, vogels en eenden
  VB, // voetbalveld
  BK, // balen halen met de trekker
  VK, // koeien voeren met de mengwagen
  AK, // ploegen, eggen en zaaien
  BL, // branden blussen met de brandweerwagen
  TRF, // inslagen in het dorp
  DK, // drones onderscheppen met de F-35
  ZK, // bosbranden blussen met de waterzak onder de Chinook
  krant, // de Vierklank met de fiets
  BZ, // pakjes bezorgen, te voet
  KD, // de kerkdienst op zondag
  TX, // taxiritten met je eigen auto
  RV, // betaalde rondvluchten met je eigen helikopter
  LK, // loonwerk: klussen van andere boeren
  GS, // de grote stal waar je doorheen rijdt
  PR,
  winkel, // geld, missies en eigen voertuigen
  TS, // snelheidsregeling van de auto
  SP, // de spelers in beeld, pas geladen bij de eerste wedstrijd
  W = null, // de wedstrijd die bezig is
  BAL = null, // een wedstrijd via internet: { tel(), baas, spil }, met spil bij wie uitnodigde
  RG, // ringenspel met de F-35
  RS, // en zijn vensters
  RC, // de race die je kiest: een van RACE
  RACE = {}, // weg en lucht
  RZ, // en zijn vensters
  VL, // vlammen van de turbo
  BR, // rook en sporen van de banden
  SD, // schade na een botsing
  SX, // en die van de andere spelers
  VU, // samen een brand blussen
  SZB, // en een bosbrand
  SDR, // en drones
  GA, // de garages
  CR, // total loss
  VO, // zet het parcours alvast klaar op de videokaart
  F, // fotostand
  RL, // rondleiding
  LB, // het land van de boerderij
  TR, // de film
  rest = null, // belofte dat de rest van het dorp er staat
  OS, // het klavier van het orgel
  MT, // snelheid meten
  SM, // samen spelen via internet
  dorp,
  SV, // en het venster daarvan
  RO, // de robots die meespelen
  SB, // ieders saldo, altijd bovenaan
  TB, // de taakbalk, of het menu op de telefoon
  MI, // missies: kiezen en volgen
  MU, // Munda: huizen kopen
  BB, // de bode van de bank
  KA, // wie een pand het eerst kocht bij samen spelen
  PB, // en die huizen in het dorp
  pad = null; // standen van de spelcontroller, als die er is
bijTaal(() => {
  $('#hulp').innerHTML = t(
    tik
      ? 'Links slepen om te lopen, verder slepen om te rennen. Rechts slepen om rond te kijken.'
      : '<kbd>W A S D</kbd> of pijltjes om te lopen, muis om rond te kijken, <kbd>Shift</kbd> rennen. Alle toetsen staan onder Menu, bij Meer.',
  );
});
function fout(tekst) {
  $('#looptekst').textContent = t('Opnieuw proberen');
  const b = $('#loop');
  b.disabled = false;
  b.onclick = () => location.reload();
  $('.uitleg').textContent = tekst;
  $('.laadlijn').hidden = true;
}
function melding(tekst, ms = 3200) {
  const m = $('#melding');
  m.textContent = tekst;
  m.classList.add('aan');
  clearTimeout(meldT);
  meldT = setTimeout(() => m.classList.remove('aan'), ms);
}
const meet = beeldkeuze({ bewaar, tik, motor: () => M, maat, melding });
function maat() {
  if (M?.s) M.maat(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 3));
}
/** telt de balen die je thuisbracht, en betaalt */
function balenGeld() {
  BK?.betaal(sandbox ? null : PR);
  if (sandbox) return;
  const u = PR?.balen(BK?.B?.gebracht || 0);
  if (!u) return;
  winkel?.ververs();
  if (u.missie) {
    const naam = TREKKERNAMEN[trekkerVrij('ultra', PR) ? 'ultra' : 'akkerpro'];
    melding(
      t('Missie voltooid! +€{0}. {1} vrijgespeeld. Koppel af, sta stil en kies een andere trekker.', u.geld, t(naam)),
      8500,
    );
  }
  // eerst even laten lezen hoeveel er binnen zijn
  else setTimeout(() => melding(t('Je verdient €{0}. Saldo: €{1}', u.geld, PR.geld), 2800), 2400);
}
// ---- lopen, springen ----
const WACHT = 9000; // zo lang wacht een sprong hooguit op zijn stuk van het dorp, in ms
let sprong = 0; // nummer van de laatste sprong
function spring(p, vlot, eerstePlek = false) {
  if (!eerstePlek) krant?.onderbreek();
  dorp?.onderbreek();
  const nr = ++sprong;
  const w = $('#waas');
  w.classList.add('snel');
  w.classList.remove('weg');
  ringStop();
  raceStop();
  setTimeout(
    () => {
      kerkUit();
      if (R?.v) R.breng(p.x, -p.y, p.recht ? -p.k * graad : undefined);
      else {
        const w = M.dek?.wegplek(p.x, -p.y, undefined, -p.k * graad);
        if (w && M.buitenRand(p.x, -p.y)) S.zet(...w);
        else S.zet(p.x, -p.y, -p.k * graad);
      }
      M.belVers = true;
      const toon = () => {
        // intussen alweer ergens anders heen gesprongen
        if (nr !== sprong) return;
        sprong++;
        M.belVers = true;
        w.classList.add('weg');
        setTimeout(() => w.classList.remove('snel'), 300);
        if (p.naam) melding(p.naam, 1800);
      };
      const { x, z } = R?.v || S,
        ver = M.buitenRand(x, z);
      if (!ver && (M.compleet || M.staatEr(x, z))) return toon();
      // vlak na de start is dit stuk er soms nog niet, en het land van de andere dorpen komt pas als je erheen gaat; duurt het
      // te lang, dan toch maar kijken
      (ver ? M.rondom(x, z) : M.eerst(x, z)).then(() => {
        // toen je hier neerkwam wisten we nog niet of er een muur stond
        if (nr === sprong && !R?.v && M.vast(S.x, S.z)) S.zet(S.x, S.z, S.kijk);
        toon();
      });
      setTimeout(toon, WACHT);
    },
    vlot ? 0 : 190,
  );
}
/** aan het eind van de A27 rijd je aan de andere kant weer terug, met dezelfde vaart */
let keert = false;
function keerOm() {
  const v = R.v,
    q = v || S;
  if (keert || v?.lucht || !M.dek?.keer(q.x, q.z, q.h)) return;
  keert = true;
  const w = $('#waas');
  w.classList.add('snel');
  w.classList.remove('weg');
  setTimeout(() => {
    const p = R.v === v && M.dek.keer(q.x, q.z, q.h);
    if (p) {
      const vaart = v?.v;
      v ? v.neerzetten(...p) : S.zet(...p);
      if (v) {
        v.v = vaart;
        R.R.begin(v);
      }
      M.belVers = true;
      melding(t('Hier houdt de A27 op. Je rijdt nu terug.'), 3000);
    }
    w.classList.add('weg');
    setTimeout(() => w.classList.remove('snel'), 300);
    keert = false;
  }, 190);
}
/** Zonder keuze begin je te voet. Een voertuig dat nog te koop is opent eerst de winkel. */
function begin(p, metMuis, hoe) {
  const nodig = { rond: 'heli', ringen: 'f35' }[hoe] || hoe;
  if (nodig && Object.hasOwn(VOERTUIGEN, nodig) && !bezit(nodig)) return;
  zetLiggend();
  staat = 'lopen';
  M.voorwerk.aan = window.__voorwerk !== false; // vanaf nu geen hikjes meer voor iets nieuws in beeld
  body.classList.remove('start');
  $('#begin').hidden = true;
  $('#spel').hidden = false;
  S.aan = true;
  geluid(bewaar.lees('geluid', true));
  spring(p, false, true); // na herladen houd je de kranten die nog in je fietstassen zitten
  doek.focus();
  if (!tik && metMuis && !['rond', 'voetbal', 'ringen', 'race'].includes(hoe)) {
    try {
      doek.requestPointerLock()?.catch?.(() => {});
    } catch {}
    if (!hoe)
      setTimeout(() => melding(t('Beweeg de muis om rond te kijken. Met Esc krijg je de muis terug.'), 5200), 1500);
  }
  if (hoe)
    setTimeout(
      () =>
        hoe === 'rond'
          ? RL.begin('vlucht')
          : hoe === 'gids'
            ? RL.begin('lopend')
            : hoe === 'voetbal'
              ? wedstrijd()
              : hoe === 'ringen'
                ? ringspel()
                : hoe === 'race'
                  ? racen()
                  : rijd(hoe),
      220,
    );
}
// ---- auto en helikopter ----
const HULP = {
  auto: tik
    ? [
        ['Links slepen', 'gas, rem en sturen'],
        ['Rechts slepen', 'rondkijken'],
        ['Bliksem', 'turbo'],
        ['Camera', 'andere stand'],
      ]
    : [
        ['W S', 'gas en rem'],
        ['A D', 'sturen'],
        ['Spatie', 'handrem en driften'],
        ['Shift', 'turbo'],
        ['C', 'andere camera'],
        ['Muis', 'rondkijken, wiel zoomt'],
        ['Z', 'race'],
        ['T', 'toeteren'],
        ['R', 'uitstappen'],
      ],
  autoPad: [
    ['RT LT', 'gas en rem'],
    ['Linker stick', 'sturen'],
    ['B', 'handrem en driften'],
    ['A', 'turbo'],
    ['X', 'toeteren'],
    ['Y', 'andere camera'],
    ['Kruisje rechts', 'race'],
    ['Kruisje links', 'uitstappen'],
  ],
  heliPad: [
    ['RT LT', 'omhoog en omlaag'],
    ['Linker stick', 'vooruit en draaien'],
    ['LB RB', 'opzij'],
    ['Y', 'andere camera'],
    ['Kruisje omhoog', 'landen en uitstappen'],
  ],
  heli: tik
    ? [
        ['Pijlen', 'omhoog en omlaag'],
        ['Links slepen', 'vooruit en draaien'],
        ['Rechts slepen', 'rondkijken'],
        ['Camera', 'andere stand'],
      ]
    : [
        ['Spatie', 'omhoog'],
        ['Shift', 'omlaag'],
        ['W S', 'vooruit en achteruit'],
        ['A D', 'draaien'],
        ['Q E', 'opzij'],
        ['C', 'andere camera'],
        ['H', 'landen en uitstappen'],
      ],
};
const alleenAuto = ['turbo', 'race'],
  zonderRace = (L) => L.filter(([, w]) => !alleenAuto.includes(w));
HULP.trekker = tik
  ? [...zonderRace(HULP.auto), ['Koppelen', 'balenwagen aankoppelen'], ['Trekker', 'andere trekker']]
  : [
      ...zonderRace(HULP.auto).slice(0, -1),
      ['B', 'balenwagen aankoppelen'],
      ['Y', 'andere trekker'],
      ['X', 'uitstappen'],
    ];
HULP.trekkerPad = [...zonderRace(HULP.autoPad), ['Kruisje rechts', 'balenwagen aankoppelen'], ['LB', 'andere trekker']];
HULP.balen = BALENHULP[tik ? 'tik' : 'toetsen'];
HULP.balenPad = BALENHULP.pad;
HULP.auto = TEMPOHULP[tik ? 'tik' : 'toetsen'];
HULP.autoPad = TEMPOHULP.pad;
HULP.chinook = tik
  ? [
      ...HULP.heli.slice(0, -1),
      ['Parachute', 'eruit springen'],
      ['Druppel', 'water lossen'],
      ['Zak los', 'waterzak afkoppelen of vastmaken'],
    ]
  : [
      ...HULP.heli.slice(0, -1),
      ['O', 'eruit springen'],
      ['B', 'bosbrand blussen'],
      ['N', 'waterzak afkoppelen of vastmaken'],
      ['Y', 'verdedigingspuls na aankoop'],
      ['K', 'landen en uitstappen'],
    ];
HULP.chinookPad = [
  ...HULP.heliPad,
  ['B', 'eruit springen'],
  ['RB', 'bosbrand blussen'],
  ['LB', 'waterzak afkoppelen of vastmaken'],
];
HULP.parachute = tik
  ? [
      ['Parachute', 'parachute openen'],
      ['Links slepen', 'sturen en vaart maken'],
      ['Naar achteren slepen', 'remmen, vlak voor de grond'],
      ['Rechts slepen', 'rondkijken'],
    ]
  : [
      ['Spatie', 'parachute openen'],
      ['A D', 'sturen'],
      ['W', 'sneller'],
      ['S', 'remmen, vlak voor de grond'],
      ['C', 'andere camera'],
    ];
HULP.parachutePad = [
  ['B', 'parachute openen'],
  ['Linker stick', 'sturen en vaart maken'],
  ['Naar achteren', 'remmen, vlak voor de grond'],
  ['Y', 'andere camera'],
];
HULP.f35 = tik
  ? [
      ['Pijlen', 'omhoog en omlaag'],
      ['Links slepen', 'gas, rem en sturen'],
      ['Helemaal naar voren', 'naverbrander'],
      ['Vizier', 'schieten'],
      ['Raket', 'ander wapen, vasthouden is afwerpen'],
      ['Ster', 'flares'],
      ['Berg', 'laag over de daken scheren'],
      ...HULP.heli.slice(2),
    ]
  : [
      ['Spatie', 'omhoog'],
      ['Shift', 'omlaag'],
      ['W S', 'gas en rem'],
      ['W vasthouden', 'naverbrander'],
      ['A D', 'draaien'],
      ['L', 'laag over de daken scheren'],
      ['T', 'flares'],
      ['B', 'schieten, aan de grond: drones onderscheppen'],
      ['N', 'ander wapen, vasthouden is afwerpen'],
      ['C', 'andere camera'],
      ['I', 'ringenspel'],
      ['J', 'landen en uitstappen'],
    ];
HULP.f35Pad = [
  ['RT LT', 'omhoog en omlaag'],
  ['Linker stick', 'gas, rem en sturen'],
  ['Helemaal naar voren', 'naverbrander'],
  ['X', 'flares'],
  ['RB', 'schieten, aan de grond: drones onderscheppen'],
  ['LB', 'ander wapen, vasthouden is afwerpen'],
  ['B', 'laag over de daken scheren'],
  ['Y', 'andere camera'],
  ['Kruisje rechts', 'ringenspel'],
  ['Kruisje omhoog', 'landen en uitstappen'],
];
HULP.voetbal = tik
  ? [
      ['Links slepen', 'rennen, en mikken tijdens het schieten'],
      ['Bal', 'schieten, langer is hoger en harder'],
      ['Bal zonder balbezit', 'sliding'],
      ['Pijl', 'overspelen of van speler wisselen'],
      ['Boog', 'hoge voorzet, dan met de bal koppen'],
      ['Draai', 'schijnbeweging'],
    ]
  : [
      ['W A S D', 'rennen, en mikken tijdens het schieten'],
      ['X', 'passen, en afpakken zonder bal'],
      ['C', 'schieten, langer is hoger en harder'],
      ['C bij een hoge bal', 'koppen'],
      ['C zonder bal', 'sliding'],
      ['Z', 'sprinten, steekpass en krul'],
      ['E', 'van speler wisselen'],
      ['Q', 'hoge voorzet'],
      ['F', 'schijnbeweging'],
      ['V', 'wedstrijd stoppen'],
    ];
HULP.voetbalPad = [
  ['Linker stick', 'rennen over het veld'],
  ['RT', 'sprinten, steekpass en krul'],
  ['A', 'schieten, langer is hoger en harder'],
  ['A bij een hoge bal', 'koppen'],
  ['A zonder bal', 'sliding'],
  ['B', 'overspelen of van speler wisselen'],
  ['X', 'hoge voorzet'],
  ['Y', 'schijnbeweging'],
  ['Start', 'wedstrijd stoppen'],
];
HULP.samen = [
  ['Blauw', 'W A S D, Z, C, X, Q, F'],
  ['Rood', 'pijlen, rechter Shift, Enter, punt, komma, streep'],
  ['Of Rood', 'met een spelcontroller'],
  ['Volgorde', 'rennen, sprinten, schieten, overspelen, voorzet, schijnbeweging'],
];
HULP.samenPad = HULP.samen;
// de uitleg over de besturing zie je de eerste keer; daarna blijft hij zoals jij hem achterlaat
let hulpOpen = bewaar.lees('uitleg', true),
  hulpT;
function rijhulp(soort) {
  clearTimeout(hulpT);
  const h = $('#rijhulp');
  h.hidden = !soort;
  if (!soort) return;
  const details = document.createElement('details'),
    kop = document.createElement('summary'),
    lijst = document.createElement('div');
  details.open = hulpOpen;
  if (details.open)
    hulpT = setTimeout(() => {
      if (details.isConnected) details.open = false;
    }, 14000);
  kop.addEventListener('click', () => clearTimeout(hulpT));
  kop.textContent = document.documentElement.lang === 'en' ? 'Controls' : 'Besturing';
  kop.style.cursor = 'pointer';
  kop.style.pointerEvents = 'auto';
  kop.style.fontWeight = '700';
  lijst.style.maxHeight = '35dvh';
  lijst.style.overflowY = 'auto';
  lijst.style.pointerEvents = 'auto';
  details.addEventListener('toggle', () => {
    if (!details.isConnected || hulpOpen === details.open) return;
    bewaar.zet('uitleg', (hulpOpen = details.open));
  });
  lijst.append(
    ...(HULP[soort + (pad ? 'Pad' : '')] || []).map(([k, w]) => {
      const p = document.createElement('p'),
        b = document.createElement('kbd');
      b.textContent = t(k);
      p.append(b, ' ' + t(w));
      return p;
    }),
  );
  if (['auto', 'trekker', 'hakselaar'].includes(soort) && !RC?.aan) {
    const b = document.createElement('button');
    b.className = 'hulpknop';
    b.onclick = () => {
      wisselHulp();
      doek.focus();
    };
    lijst.prepend(b);
  }
  details.append(kop, lijst);
  h.replaceChildren(details);
  toonHulp();
}
function toonRit() {
  const s = R?.v?.soort,
    lucht = !!R?.v?.lucht;
  for (const k of WEGMODELLEN)
    $('#k_' + k).setAttribute('aria-pressed', s === 'auto' && (R.v.variant || 'auto').replace('taxi', 'auto') === k);
  $('#k_trekker').setAttribute('aria-pressed', s === 'trekker');
  $('#k_heli').setAttribute('aria-pressed', s === 'heli');
  $('#k_f35').setAttribute('aria-pressed', s === 'f35');
  $('#k_chinook').setAttribute('aria-pressed', s === 'chinook');
  $('#d_turbo').hidden = $('#m_turbovak').hidden = s !== 'auto';
  TB?.rit(s || (S?.fiets ? 'fiets' : null));
  // de F-35 heeft zijn eigen meters, in de helm
  $('#meter').hidden = !s || s === 'f35';
  $('#d_vorm').hidden = s !== 'trekker' || !!RC?.aan;
  $('#d_flare').hidden = $('#d_laag').hidden = s !== 'f35';
  body.classList.toggle('straalt', s === 'f35');
  $('#m_hoogvak').hidden = !lucht;
  if (s) $('#schop').hidden = true;
  $('#duim').hidden = !s || !tik;
  $('#d_op').hidden = $('#d_neer').hidden = !lucht || s === 'parachute';
  springKnop();
  $('#d_hand').hidden = $('#d_toet').hidden = !s || lucht;
  body.classList.toggle('rijdt', !!s);
  BK?.toon();
  TS?.toon();
  if (!W) rijhulp(BK?.hangt ? 'balen' : s);
}
/** de knop om te springen en het doek te openen */
function springKnop() {
  const v = R?.v,
    val = v?.fase === 'val',
    k = $('#d_spring');
  k.hidden = v?.soort !== 'chinook' && !val;
  k.setAttribute('aria-label', t(val ? 'Parachute openen' : 'Springen met parachute'));
}
/** uit de Chinook springen, en daarna het doek open; geeft of dat hier iets betekent */
function parachute() {
  const v = R?.v;
  if (F?.aan) return false;
  if (R?.wacht) return true; // de laadklep gaat al open
  if (!['chinook', 'parachute'].includes(v?.soort)) return false;
  if (v.soort === 'parachute') v.trek();
  else springUit();
  return true;
}
async function springUit() {
  R.wacht = true;
  try {
    const nee = await R.spring();
    if (nee === 'niet') return;
    if (nee) {
      const tekst =
        nee === 'laag'
          ? t('Stijg eerst op tot {0} meter boven de grond, dan kun je springen.', LAAGSTE)
          : t('Hier houdt het land op. Vlieg eerst terug, dan kun je springen.');
      return melding(tekst, 3600);
    }
    RL.stop();
    waas();
    M.belVers = true;
    toonRit();
    melding(
      t(
        pad
          ? 'Je springt! Met B gaat je parachute open.'
          : tik
            ? 'Je springt! Tik op de parachute om hem te openen.'
            : 'Je springt! Met de spatiebalk gaat je parachute open.',
      ),
      4200,
    );
  } catch (e) {
    console.error(e);
    melding(t('Het laden is mislukt. Controleer je internetverbinding en probeer het opnieuw.'), 4500);
  } finally {
    R.wacht = false;
  }
}
/** welke = de opbouw, als je er zelf meer bouwde */
async function rijd(keuze, welke) {
  // bouwde je zelf een vrachtwagen, dan is dat de jouwe
  const zelf = keuze === 'vrachtwagen' && PR?.eigenWagen(welke);
  if (zelf) keuze = 'bakwagen';
  // de taxi is een uitvoering van je eigen auto: dezelfde knop
  if (keuze === 'auto' && (R.v?.variant === 'taxi' || TX?.aan)) keuze = 'taxi';
  const soort = ['motorfiets', 'vrachtwagen', 'bakwagen', 'taxi'].includes(keuze) ? 'auto' : keuze;
  if (staat !== 'lopen' || R.wacht || kerkEerst()) return;
  const wissel = soort === 'auto' && R.v?.soort === 'auto' && keuze !== (R.v.variant || 'auto');
  if ((R.v?.soort !== soort || wissel) && !bezit(keuze)) return;
  ringStop();
  raceStop();
  if (R.v) {
    const zelfde = R.v.soort === soort && !wissel,
      r = R.stapUit();
    if (r === 'landt') {
      RL.stop();
      return melding(t('Hij landt zelf. Nog een keer drukken: meteen op de grond.'), 4200);
    }
    if (r === 'terug') {
      RL.stop();
      return melding(
        t('Hier houdt het land op. Hij vliegt terug en landt. Nog een keer drukken: meteen daarheen.'),
        5200,
      );
    }
    if (r === 'hangt') return melding(t('Land eerst met je parachute.'), 2600);
    if (r === 'buiten') return melding(t('Hier kun je niet uitstappen. Vlieg eerst terug.'), 3600);
    if (r === 'remt' || zelfde) return;
  }
  RL.stop();
  if (zelf) Object.assign(EIGEN, zelf, { klant: false });
  const v = await stapIn(soort, keuze);
  if (v && !v.lucht) BK.ingestapt();
  if (!v?.lucht) return;
  if (soort === 'f35')
    return melding(
      t(
        pad
          ? 'De motor start. Houd daarna RT vast om op te stijgen, en geef dan gas met de linker stick.'
          : tik
            ? 'De motor start. Houd daarna de pijl omhoog vast, en geef dan gas door links omhoog te slepen.'
            : 'De motor start. Houd daarna de spatiebalk vast om op te stijgen, en geef dan gas met W.',
      ),
      7500,
    );
  melding(
    t(
      pad
        ? 'De rotor komt op toeren. Houd daarna RT vast om op te stijgen.'
        : tik
          ? 'De rotor komt op toeren. Houd daarna de pijl omhoog vast.'
          : 'De rotor komt op toeren. Houd daarna de spatiebalk vast om op te stijgen.',
    ),
    6500,
  );
}
const komt = (soort) =>
  ({
    auto: t('De auto komt eraan'),
    motorfiets: t('De motorfiets komt eraan'),
    trekker: t('De trekker komt eraan'),
    heli: t('De helikopter komt eraan'),
    f35: t('De F-35 komt eraan'),
    chinook: t('De Chinook komt eraan'),
  })[soort];
/** overstappen op de andere trekker, op dezelfde plek; je keuze blijft bewaard */
async function wisselTrekker(keuze, fout = melding) {
  const v = R.vloot.trekker,
    zit = !!v && R.v === v;
  if ((!keuze && !zit) || R.wacht || RC?.aan) return;
  const vorm = keuze ?? volgendeTrekker(v.vorm, PR);
  if (!trekkerVrij(vorm, PR) || vorm === R.vorm) return;
  if (v?.voorop) return fout(t('Koppel eerst de voorlader af.'), 2600);
  if (v?.aan || BK.hangt) return fout(t('Koppel eerst de wagen af.'), 2600);
  if (v && Math.abs(v.v) > 0.8) return fout(t('Zet de trekker eerst stil.'), 2000);
  R.wacht = true;
  try {
    if (!(await R.wissel(vorm))) return fout(t('Hier is te weinig ruimte. Rijd een stukje verder.'), 2600);
    bewaar.zet('trekker', vorm);
    if (zit) {
      R.R.begin(v);
      waas();
    }
    M.belVers = true;
    if (!keuze) melding(t(TREKKERNAMEN[vorm]), 1800);
  } catch (e) {
    console.error(e);
    fout(t('Het laden is mislukt. Controleer je internetverbinding en probeer het opnieuw.'), 4500);
  } finally {
    R.wacht = false;
  }
}
$('#d_vorm').onclick = () => wisselTrekker();
async function stapIn(soort, variant) {
  if (S.fiets) fiets(false);
  R.wacht = true;
  const w = setTimeout(() => melding(komt(variant === 'motorfiets' ? variant : soort), 20000), 250);
  try {
    const v = await R.neem(soort, variant);
    clearTimeout(w);
    if (!v) {
      melding(t('Hier is geen plek. Loop een stukje verder en probeer het opnieuw.'), 3600);
      return null;
    }
    $('#melding').classList.remove('aan');
    v.bak = variant === 'bakwagen' && !EIGEN.klant ? EIGEN.opbouw : null;
    CO.begin(v);
    SD.deuk(v);
    waas();
    S.stop();
    doek.focus();
    M.belVers = true;
    toonRit();
    return v;
  } catch (e) {
    clearTimeout(w);
    console.error(e);
    melding(t('Het laden is mislukt. Controleer je internetverbinding en probeer het opnieuw.'), 4500);
    return null;
  } finally {
    R.wacht = false;
  }
}
/** van de trekker in de hakselaar of terug */
function overgestapt() {
  waas();
  S.stop();
  M.belVers = true;
  toonRit();
}
// ---- alleen met je eigen voertuig ----
/** heb je dit voertuig? Zo niet, dan gaat de shop open. Geen race, vlucht of boerenwerk zonder */
function bezit(soort) {
  if (!PR || PR.mag(soort)) return true;
  if (winkel) winkel.toon(soort === 'taxi' ? 'auto' : soort);
  else melding(t('Dit voertuig moet je eerst kopen.'), 3000);
  return false;
}
/** je stapt uit, en het voertuig staat er niet meer */
function haalWeg() {
  const { v } = R;
  if (!v) return;
  if (v.lucht && !v.staat) v.neerzetten(v.x, v.z, v.kijk);
  R.klaar();
  v.doel = null;
  v.toon(false);
}
/** een werkwagen gaat terug naar zijn baas: je stapt uit waar je bent */
function wagenTerug(zin) {
  if (sandbox || !R.v) return;
  haalWeg();
  S.zet(...R.loopplek(S.x, S.z), S.kijk);
  melding(zin, 4500);
}
// ---- rondleiding ----
async function vlieg(h, eerste) {
  const [x, y, r, hoog, top] = h.lucht;
  let v = R.v;
  if (v?.soort !== 'heli') {
    if (v) R.klaar();
    v = await stapIn('heli');
    if (!v || !RL.aan) return;
  }
  v.landt = null;
  R.uit = false;
  if (eerste && v.staat) {
    // de rondvlucht begint in de lucht, op een aanloopje van de eerste plek
    const d = Math.hypot(S.x - x, S.z + y),
      a = d > 60 ? Math.min(170, d) / d : 0;
    a ? R.breng(x + (S.x - x) * a, -y + (S.z + y) * a) : R.breng(x + 150, -y - 40);
    R.v.kijk = Math.atan2(v.x - x, v.z + y);
    R.R.begin(v);
    M.belVers = true;
  }
  v.doel = { x, z: -y, r, h: hoog, top };
}
function rondleiding(soort) {
  if (K.isOpen) K.sluit();
  if (soort === 'vlucht' && !bezit('heli')) return;
  ringStop();
  raceStop();
  $('#melding').classList.remove('aan');
  if (staat === 'begin') return begin(P.plekken[0], false, soort === 'vlucht' ? 'rond' : 'gids');
  RL.stop();
  kerkUit();
  if (soort === 'lopend' && R.v) R.klaar();
  RL.begin(soort);
}
// ---- film ----
async function film() {
  if (staat !== 'begin') return;
  const b = $('#b_film'),
    s = b.querySelector('span');
  b.disabled = true;
  s.textContent = t('Even laden');
  await rest;
  // een voertuig dat niet laadt, komt gewoon niet in de film
  for (const v of ['heli', 'auto', 'f35', 'chinook']) await R.haal(v).catch(() => {});
  b.disabled = false;
  s.textContent = t('Film');
  // intussen kun je al zijn gaan lopen
  if (staat !== 'begin' || $('dialog[open]')) return;
  geluid(bewaar.lees('geluid', true));
  staat = 'film';
  $('#begin').hidden = true;
  TR.begin();
}
$('#b_film').onclick = film;
// ---- fotostand ----
function foto(a) {
  if (staat !== 'lopen' || a === F.aan || F.bezig || (a && kerkEerst())) return;
  body.classList.toggle('foto', a);
  $('#fotobalk').hidden = !a;
  S.stop();
  if (a) {
    // de muis los, anders kun je niet bij de knoppen
    F.slot = !!document.pointerLockElement;
    EF?.heel(true);
    document.exitPointerLock?.();
    F.begin();
    zoomBalk();
  } else {
    F.aan = false;
    M.belVers = true;
    EF?.heel(false);
    if (F.slot) doek.requestPointerLock()?.catch?.(() => {});
  }
  S.losseMuis = a;
  toonRit();
  doek.focus();
}
const zoomBalk = () => ($('#f_zoom').value = 100 * (1 - Math.log(F.fov / 12) / Math.log(88 / 12)));
async function maakFoto() {
  if (F.bezig) return;
  const k = $('#f_maak');
  k.disabled = true;
  k.textContent = t('Bezig');
  try {
    const b = await F.maak(tik);
    G.klik();
    maat();
    const n = await F.bewaar(b, M.naam(F.x, F.z));
    if (n) melding(t('Bewaard als {0}', n), 3600);
  } catch (e) {
    console.error(e);
    maat();
    melding(t('De foto is niet gelukt. Probeer het nog een keer.'), 4000);
  } finally {
    k.disabled = false;
    k.textContent = t('Bewaar foto');
    doek.focus();
  }
}
// ---- toeter en fietsbel ----
let toetTot = 0; // een korte druk duurt lang genoeg om de anderen te bereiken
function toeter(a) {
  if (a && BL?.sirene()) return;
  if (a) toetTot = Infinity;
  else if (toetTot === Infinity) toetTot = performance.now() + 150;
  if (R?.v && !R.v.lucht) G.toeter(a);
  else {
    G.toeter(false);
    if (S.fiets && !R?.v) G.toeter(a, true);
  }
}
/** flares afschieten; geeft of je in de F-35 zit */
function flares() {
  if (R?.v?.soort !== 'f35' || F.aan) return false;
  if (!R.v.flares() && !R.v.salvo)
    melding(t(R.v.staat ? 'Eerst opstijgen' : 'De flares zijn op. Laad bij op het veld van Vliegtuigonderhoud.'), 2200);
  return true;
}
/** laagvliegen aan of uit; geeft of je in de F-35 zit */
function scheer() {
  if (R?.v?.soort !== 'f35' || F.aan) return false;
  if (R.v.staat) melding(t('Eerst opstijgen'), 1600);
  else melding(t(R.v.scheer() ? 'Laagvliegen: hij volgt zelf de daken' : 'Laagvliegen uit'), 1800);
  return true;
}
let helm = null,
  alarmT = 0;
/** de meters in de helm van de F-35 */
function helmBij(dt) {
  const v = R?.v,
    aan = v?.soort === 'f35' && !F.aan && staat === 'lopen';
  $('#helm').hidden = !aan;
  if (!aan) return;
  helm ||= new Helm($('#helm'), M);
  helm.teken(v, ['cockpit', 'neus'].includes(R.R.stand.f35), RG.doel || DK?.doel);
  DK?.helm(helm);
  $('#d_laag').setAttribute('aria-pressed', v.laag);
  alarmT = v.gevaar ? alarmT - dt : 0;
  if (v.gevaar && alarmT <= 0) {
    alarmT = 0.55;
    G.alarm();
  }
}
function camera(n, terug) {
  if (F.aan) return;
  if (S.fiets && EF && !R.v) {
    EF.achter = !EF.achter;
    melding(t(EF.achter ? 'Achter de fiets' : 'Door je eigen ogen'), 1600);
    M.belVers = true;
    return;
  }
  if (R && !R.v && !S.fiets && !W && !KB.binnen && !huis()) return zelfInBeeld(!derde);
  if (!R?.v) return;
  melding(t(R.camera(n, terug)), 1600);
  M.belVers = true;
}
// ---- jezelf in beeld ----
let derde = bewaar.lees('derde', false), // van achteren meekijken als je loopt
  ik = null, // jezelf, geladen als je er voor het eerst naar kijkt
  ikLaadt = null,
  KG = null, // je garderobe
  kleedVak = null;
function zelfInBeeld(a) {
  bewaar.zet('derde', (derde = a));
  melding(t(a ? 'Achter jezelf' : 'Door je eigen ogen'), 1600);
  M.belVers = true;
}
/** zo zie je eruit, te voet en op de fiets */
function kleedAan(u) {
  ik?.kleed(u);
  if (EF) fietskleren(EF, u);
  S.vlug = u.schoen ? VLUG : 1;
}
function garderobe() {
  KG = new Garderobe(PR, bewaar);
  kleedAan(KG.aan);
  kleedVak = kleedscherm($('#kleed'), KG, (u) => {
    if (!KG.draag(u)) return;
    kleedAan(u);
    if (!derde) zelfInBeeld(true); // anders zie je niet wat je kiest
  });
}
const kleedwinkel = () => HZ.find((h) => h instanceof Kleedbezoek);
/** waar de camera achter je staat, of niets als je door je eigen ogen kijkt */
function achterMij(dt) {
  const pas = kleedwinkel()?.past;
  if ((!derde && !pas) || S.fiets || KB.binnen || huis()) return null;
  if (ik) return pas ? ik.spiegel(dt, S, pas.w.uit, kleedwinkel().vak) : ik.tik(dt, S);
  // lukt het laden niet, dan blijf je door je eigen ogen kijken
  ikLaadt ||= Jezelf.laad(M, KG.aan)
    .then((j) => {
      ik = j;
      ik.kleed(kleedwinkel()?.past?.u || KG.aan);
    })
    .catch((e) => console.warn('jezelf niet geladen', e));
  return null;
}
function waas() {
  const w = $('#waas');
  w.classList.add('snel');
  w.classList.remove('weg');
  setTimeout(() => w.classList.add('weg'), 60);
  setTimeout(() => w.classList.remove('snel'), 360);
}
let EF = null, // je eigen fiets, geladen als je voor het eerst opstapt
  efLaadt = null;
function fiets(a) {
  if (a && kerkEerst()) return;
  if (a && R?.v) return rijd(R.v.variant || R.v.soort);
  if (a && !bezit('fiets')) return;
  S.fiets = a;
  S.koers = S.kijk;
  S.vaart = 0;
  toonRit();
  if (!a) EF?.af();
  else if (EF) EF.op(S);
  else
    // lukt het laden niet, dan fiets je gewoon zonder hem te zien, en een volgende keer probeert hij het weer
    efLaadt ||= EigenFiets.laad(M)
      .then((f) => {
        EF = f;
        fietskleren(f, KG.aan);
        if (S.fiets) EF.op(S);
      })
      .catch((e) => console.warn('fiets niet geladen', e))
      .finally(() => (efLaadt = null));
  $('#k_fiets').setAttribute('aria-pressed', a);
  melding(t(a ? 'Je zit op de fiets' : 'Je loopt weer'), 1500);
}
function geluid(a) {
  if (a) G.start();
  G.zet(a);
  bewaar.zet('geluid', a);
  $('#k_geluid').setAttribute('aria-pressed', a);
}
function werkGeluidBij() {
  const c = M.cam.position,
    v = R?.v,
    { heli: h, f35: j, chinook: n, auto: a, trekker: b } = R?.vloot || {},
    binnen = KB.binnen || (huis() && !huis().buiten) || (v?.U.uBinnen.value && !F.aan) ? 1 : 0,
    leeft = V?.klaar && V.aan,
    q = leeft && V.dichtbij(c.x, c.z);
  G.tik({
    boom: M.groenheid(c.x, c.z),
    weg: V?.klaar ? V.snelweg.afstand(c.x, c.z) : Math.max(0, c.x + 1120),
    fiets: S.fiets && !v ? S.snelheid : 0,
    oor: { x: c.x, y: c.y, z: c.z, kijk: M.kijk },
    binnen,
    vaart: v && !F.aan ? v.snelheid : 0,
    heli: h?.g.visible && {
      toeren: h.toeren,
      kracht: 0.45 + 0.4 * h.in.h,
      slag: Math.min(1, Math.abs(h.rol) * 1.1 + Math.max(0, h.snelheid - 38) / 20),
      x: h.x,
      y: h.pos.y,
      z: h.z,
      zit: v === h && !F.aan,
      binnen,
    },
    f35: j?.g.visible && { ...j.klank, zit: v === j && !F.aan, binnen },
    chinook: n?.g.visible && { ...n.klank, zit: v === n && !F.aan, binnen },
    auto: a?.g.visible && {
      soort: a.variant,
      toeren: a.toeren,
      gas: a.in.gas,
      v: a.snelheid,
      slip: a.slip,
      los: a.ruig,
      x: a.x,
      z: a.z,
      zit: v === a && !F.aan,
      binnen: binnen && a.variant !== 'motorfiets',
    },
    trekker:
      v?.soort === 'hakselaar'
        ? { ...v.klank, zit: !F.aan, binnen }
        : b?.g.visible && b.motor
          ? { ...b.klank, zit: v === b && !F.aan, binnen }
          : leeft && V.verkeer.boer,
    anderen: anderen(),
    verkeer: q && { d: q.d, x: q.a.x, z: q.a.z, v: q.a.v },
    kraan: BK?.klank,
    deur: GS?.klank(c.x, c.z),
    trein: leeft && V.hier.dichtbij(c.x, c.z),
    bel: leeft && V.hier.bel(c.x, c.z),
    plekken: V?.plekken,
    ganzen: leeft && V.vogels.ganzen(c),
  });
}
/** wie er met je meerijdt en geluid maakt: de andere spelers, en de tegenstanders in een race */
function anderen() {
  const L = SM?.aan ? SM.gasten.klank : [];
  if (RC?.aan && !RC.samen)
    RC.L.forEach((a, i) =>
      L.push({ id: 'r' + i, soort: RC.beeld?.soort, x: a.x, y: a.y, z: a.z, v: a.v, toeter: a.toetert > RC.tijd }),
    );
  return L;
}
function openVenster(d) {
  const vak = d.querySelector('.trekkerkeuze');
  if (vak) {
    vak.hidden = !PR || !R || !BK || !!RC?.aan;
    if (!vak.hidden) trekkerkeuze(vak, PR, R, wisselTrekker);
  }
  document.exitPointerLock?.();
  S.stop();
  toeter(false);
  if (S.fiets) werkGeluidBij();
  d.showModal();
}
// ---- missies en de taakbalk ----
/** kan er nu een venster open, of ben je ergens mee bezig? */
const kanVenster = () => staat === 'lopen' && !$('dialog[open]') && !W && !F.aan && !OS.open;
const missies = () => kanVenster() && MI?.menu();
const gebouwen = () => kanVenster() && dorp?.gebouwen();
// ---- samen spelen ----
function samen() {
  if (SV && !$('dialog[open]') && !W && !F.aan) SV.toon();
}
/** erheen, een paar meter ervoor zodat je niet in elkaar staat */
const naarSpeler = ({ id, x, z }) => {
  // de laatste plek die binnenkwam, niet die waar hij in beeld nog heen beweegt
  const s = SM.gasten.G.get(id)?.volger.rij.at(-1);
  if (s) [x, z] = [s[2], s[4]];
  if (!W && !kerkEerst()) spring({ x: x + 2.5, y: -z, k: 90 });
};
/** wie vanaf het startscherm meedoet, begint bij degene die de kamer maakte */
function volgMaker() {
  const s = SM.gasten.G.get(0)?.volger.rij.at(-1);
  if (!s || !SM.volg) return;
  SM.volg = false;
  // eerst is het gewone begin aan de beurt, dat duurt even
  if (s[0]) setTimeout(() => naarSpeler({ x: s[2], z: s[4] }), 260);
}
/** in een kamer heeft je eigen auto jouw kleur, want zo zien de anderen hem */
function autoKleur() {
  R.vloot.auto?.U.uLak.value.set(...KLEUREN[SM.aan ? SM.id : 0][2]);
}
// ---- de Dorpskerk en het orgel ----
const KB = new Kerk();
let kerkBeeld = null, // de binnenkant, gemaakt als je voor het eerst naar binnen gaat
  kerkGezien = false,
  OD, // de deuren die vanzelf opengaan
  HZ = [], // gebouwen waar je in kunt: elk met binnen, zit, doe, tik, uit en naarBuiten
  huis = () => HZ.find((h) => h.binnen);
/** binnen in de kerk kan dit niet; geeft of dat zo is */
function kerkEerst() {
  if (KB.binnen) melding(t('Loop eerst de kerk uit.'), 1800);
  if (huis()) melding(t('Loop eerst weer naar buiten.'), 1800);
  return KB.binnen || !!huis();
}
/** plek = waar je de kerk in komt; zonder is dat de grote deur */
function kerkIn(plek) {
  try {
    kerkBeeld ||= new KerkBeeld(M);
  } catch (e) {
    // lukt de binnenkant niet, dan blijft de deur gewoon dicht
    console.error(e);
    return;
  }
  if (S.fiets) fiets(false);
  KB.binnen = true;
  M.zaal = kerkBeeld;
  S.zaal = KB.vast;
  kerkDeur(true);
  if (plek) S.zet(plek.x, plek.z, plek.kijk);
  body.classList.add('kerk');
  if (!plek) melding(t('De Dorpskerk van binnen. Voorin staat het orgel.'), 3600);
}
function kerkUit() {
  huisUit();
  if (!KB.binnen) return;
  orgelStop();
  KD?.uit();
  KB.binnen = false;
  M.zaal = S.zaal = null;
  M.belVers = true;
  body.classList.remove('kerk');
  $('#k_orgel').hidden = true;
}
/** zet je vlak achter of voor de deur */
function kerkDeur(binnen) {
  const p = KB.bijDeur(binnen);
  waas();
  M.B.leeg = true;
  S.zet(p.x, p.z, p.kijk);
  S.hoogte = 0;
}
function kerkBij(dt) {
  if (OS.open) return OS.tik(dt);
  const w = KB.tik(S);
  if (w === 'in' && !R.wacht) kerkIn();
  else if (w === 'uit') {
    kerkUit();
    kerkDeur(false);
  }
  $('#k_orgel').hidden = !!KD?.zit || !KB.bijOrgel(S.x, S.z);
  if (!kerkGezien && KB.dichtbij(S.x, S.z)) {
    kerkGezien = true;
    melding(t('Loop door de groene deur de kerk in.'), 4200);
  }
}
function orgelBegin() {
  if (staat !== 'lopen' || OS.open || !KB.bijOrgel(S.x, S.z)) return false;
  RL.stop();
  S.stop();
  document.exitPointerLock?.();
  $('#melding').classList.remove('aan');
  $('#k_orgel').hidden = true;
  body.classList.add('orgelt');
  if (G.c?.state === 'suspended') G.start();
  OS.begin();
  if (!G.aan) melding(t('Het geluid staat uit. Zet het bovenin aan om het orgel te horen.'), 5000);
  return true;
}
function orgelStop() {
  if (!OS?.open) return;
  OS.eind();
  body.classList.remove('orgelt');
  S.stop();
  doek.focus();
}
$('#k_orgel').onclick = orgelBegin;
$('#k_dienst').onclick = () => {
  KD?.doe();
  doek.focus();
};
// ---- op de koffie en de schuur in ----
let ZICHTPLEK = null;
/** wat je vanaf de kerktoren kunt aanwijzen */
function uitzicht() {
  ZICHTPLEK ||= [
    ...P.plekken.filter((p) => p.naam !== 'Dorpskerk').map((p) => ({ naam: p.naam, x: p.x, z: -p.y })),
    { naam: t('Zendmast Lopik'), x: MASTPLEK[0], z: MASTPLEK[1], mast: true },
    ...(M.bakens ? [{ naam: t('Domtoren'), x: M.bakens.domPlek[0], z: M.bakens.domPlek[1], ver: true }] : []),
  ];
  // de Dom staat ver weg, en is alleen te zien als hij getekend wordt; de zendmast niet als het hard regent
  return ZICHTPLEK.filter((p) => (p.mast ? M.zendmast?.g.visible : !p.ver || M.bakens.dom.visible));
}
function huizenAan() {
  const op = (knop) => ({
      knop,
      melding,
      vrij: () => staat === 'lopen' && !R.v && !R.wacht && !F.aan && !RL.aan && !W && !KB.binnen,
      fietsWeg: () => fiets(false),
      balen: () => (BK?.B?.beeld ? BK.B : null),
      rustig: () => staat === 'lopen' && !OS.open,
      kerk: { binnen: () => KB.binnen, in: kerkIn, uit: kerkUit },
      plekken: uitzicht,
      trein: () => (V.klaar ? V.trein : null),
      lijn: () => (V.klaar ? V.hier : null),
      // de spoorlijn over Bilthoven: is hij er al, haal hem op, en kijk opnieuw bij welke lijn je bent
      bilthoven: { lijn: () => V.spoorlijn, haal: () => V.laadSpoor(), kijk: () => V.spoor() },
      open: openVenster,
      bewaar,
      verdien: (u) => (sandbox ? 0 : PR?.trein(u.n, u.sterren)),
      loon: (som, wat) => dorp?.productie(som, wat),
      missie: (id) => MI?.volg(id),
      stil: () => !!MI?.er, // het missiekaartje zegt al hoe je binnenkomt
      uitVoertuig,
      deur(p, binnen) {
        waas();
        M.B.leeg = true;
        S.zet(p.x, p.z, p.kijk);
        body.classList.toggle('kerk', binnen);
      },
    }),
    erbij = (Huis, knop, meer) => {
      HZ.push(new Huis(M, S, G, { ...op(knop), ...meer }));
      knop.onclick = () => {
        HZ.some((h) => h.doe());
        doek.focus();
      };
    };
  OD ||= new Opendeuren(M);
  erbij(Koffiehuis, $('#k_koffie'));
  erbij(Schuurbezoek, $('#k_schuur'), { loon: (id, ster) => (sandbox ? 0 : PR?.vee(id, ster)) });
  erbij(Stalbezoek, $('#k_stal'), {
    buiten: () => ['ophalen', 'kalfjes'].includes(MI?.volgt),
    loon: (ster) => (sandbox ? 0 : PR?.vee('melken', ster)),
  });
  erbij(Raadhuisbezoek, $('#k_raadhuis'));
  erbij(Klasbezoek, $('#k_klas'));
  erbij(Sporthalbezoek, $('#k_sporthal'));
  erbij(Brandweerbezoek, $('#k_brandweer'));
  const blus = (BL = new Blusklus(M, S, G, {
    ...op($('#k_blus')),
    R,
    bezig: () => RC?.aan || RG?.aan || RL?.aan || F.aan || staat !== 'lopen',
    vrijRijden: () => sandbox,
    lever: () => wagenTerug(t('De brandweerwagen gaat terug naar de kazerne.')),
    stapIn: () => stapIn('auto', 'brandwagen'),
    zak: () => ZK?.dorpstap(),
    bord: () => TS?.toon(),
    loon: (sterren) => (sandbox ? 0 : PR?.blus(sterren)),
    terug: (euro) => (!sandbox && PR && euro ? (PR.verdien(euro), euro) : 0),
  }));
  HZ.push(blus);
  ZK = new Bosklus(M, S, G, {
    ...op(null),
    R,
    tik,
    pad: () => pad,
    bezig: () => RC?.aan || RG?.aan || RL?.aan || F.aan || !!W || staat !== 'lopen',
    dorp: () => BL,
    eigen: () => !PR || PR.mag('chinook'),
    // zonder eigen Chinook wijst de winkel je de weg
    mag: () => bezit('chinook'),
    stapIn: () => stapIn('chinook'),
    klaargezet() {
      waas();
      M.belVers = true;
    },
    loon: (sterren) => (sandbox ? 0 : PR?.bosbrand(sterren)),
    terug: (euro) => (!sandbox && PR && euro ? (PR.verdien(euro), euro) : 0),
  });
  TRF = new Treffers({
    M,
    R,
    S,
    bewaar,
    leven: () => V,
    spel: () => SM,
    schade: () => SD,
    robots: () => RO,
    melding,
    beeld: (q) => DK.effect(q),
    vrij: () => !RC.aan && !RG.aan && !RL?.aan && !W && staat === 'lopen' && !F.aan,
  });
  const puls = $('#puls');
  puls.onclick = () => {
    if (!PR?.puls || !TRF.vrij()) return;
    if (R.v?.staat) return melding(t('Eerst opstijgen'), 1600);
    TRF.puls(DK.W);
  };
  DK = new Droneklus(M, S, G, {
    treffers: TRF,
    ...op(null),
    R,
    tik,
    pad: () => pad,
    bezig: () => RC?.aan || RG?.aan || RL?.aan || F.aan || !!W || staat !== 'lopen',
    // een foto maken stopt de missie niet, iets anders gaan doen wel
    anders: () => RC?.aan || RG?.aan || RL?.aan || !!W,
    eigen: () => !PR || PR.mag('f35'),
    mag: () => bezit('f35'),
    stapIn: () => stapIn('f35'),
    klaargezet() {
      waas();
      M.belVers = true;
    },
    loon: (sterren) => (sandbox ? 0 : PR?.drones(sterren)),
    verdwaald: new Verdwaald({
      dorp: () => BL,
      bos: () => ZK,
      chinook: () => !PR || PR.mag('chinook'),
      boete: (euro) => (sandbox ? 0 : (PR?.boete(euro) ?? 0)),
    }),
  });
  $('#k_blus').onclick = () => {
    blus.doe();
    doek.focus();
  };
  erbij(Maartenbezoek, $('#k_maarten'));
  erbij(Kantinebezoek, $('#k_kantine'));
  erbij(Wagenbouwbezoek, $('#k_wagen'), {
    loon: (sterren, soort) => (sandbox ? 0 : PR?.wagen(sterren, soort)),
    mist: () => (PR && !PR.vracht ? 'kast' : null),
    houd(opbouw, kleur) {
      PR?.kreegWagen(opbouw, kleur);
      CO.wis(['bak_' + opbouw]);
      winkel?.ververs();
    },
    async rijd(plek) {
      const v = await stapIn('auto', 'bakwagen');
      if (!v) return;
      v.neerzetten(...plek);
      R.R.begin(v);
    },
  });
  erbij(Bakkerbezoek, $('#k_bakker'), {
    loon: (stuks, vlug, ster) => (sandbox ? 0 : PR?.brood(stuks, vlug, ster)),
  });
  erbij(Bloemistbezoek, $('#k_bloemist'), {
    loon: (stuks, vlug) => (sandbox ? 0 : PR?.boeket(stuks, vlug)),
  });
  erbij(Biebbezoek, $('#k_bieb'), { loon: (vlug, ster) => (sandbox ? 0 : PR?.bibliotheek(vlug, ster)) });
  erbij(Tankbezoek, $('#k_tank'), { loon: (vlug, ster) => (sandbox ? 0 : PR?.tankstation(vlug, ster)) });
  erbij(Fietsbezoek, $('#k_maak'), { loon: (vlug, ster) => (sandbox ? 0 : PR?.fietsenmaker(vlug, ster)) });
  erbij(Dierenbezoek, $('#k_dier'), { loon: (vlug, ster) => (sandbox ? 0 : PR?.dierenarts(vlug, ster)) });
  erbij(IJsbezoek, $('#k_ijs'), {
    loon: (vlug, ster, koud) => (sandbox ? 0 : PR?.ijssalon(vlug, ster, koud)),
  });
  erbij(Panbezoek, $('#k_pan'), {
    loon: (vlug, ster, schoon) => (sandbox ? 0 : PR?.pannenkoek(vlug, ster, schoon)),
  });
  erbij(Drogistbezoek, $('#k_drogist'), {
    loon: (vlug, ster, cadeau) => (sandbox ? 0 : PR?.drogist(vlug, ster, cadeau)),
  });
  erbij(Kledingbezoek, $('#k_kleding'), {
    loon: (vlug, ster, naad) => (sandbox ? 0 : PR?.kledingwinkel(vlug, ster, naad)),
  });
  erbij(Eetbezoek, $('#k_eet'), {
    loon: (vlug, ster, schoon) => (sandbox ? 0 : PR?.eethuis(vlug, ster, schoon)),
  });
  erbij(Slagersbezoek, $('#k_slager'), {
    loon: (stuks, vlug, precies, schoon) => (sandbox ? 0 : PR?.slager(stuks, vlug, precies, schoon)),
  });
  erbij(Boekbezoek, $('#k_boek'), {
    loon: (cadeau, vlug, ster) => (sandbox ? 0 : PR?.boek(cadeau, vlug, ster)),
  });
  erbij(Kapperbezoek, $('#k_knip'), {
    loon: (verf, vlug, ster, schoon) => (sandbox ? 0 : PR?.knip(verf, vlug, ster, schoon)),
  });
  erbij(Snackbarbezoek, $('#k_snackbar'), {
    loon: (stuks, vlug, ster) => (sandbox ? 0 : PR?.snack(stuks, vlug, ster)),
  });
  erbij(Supermarktbezoek, $('#k_super'), {
    loon: (stuks, vlug) => (sandbox ? 0 : PR?.boodschappen(stuks, vlug)),
  });
  erbij(Koeienerf, $('#k_kalf'), { loon: (id, ster) => (sandbox ? 0 : PR?.vee(id, ster)) });
  erbij(Dorpswegerf, $('#k_erf'), { werk: () => LK?.menu() });
  erbij(Grapbezoek, $('#k_grap'));
  erbij(Kleedbezoek, $('#k_pas'), {
    K: KG,
    bezig: () => !!MI?.er, // dan gaat het om de winkel zelf, niet om jouw kleren
    toon: kleedAan,
    klaar: () => doek.focus(),
    gekocht() {
      kleedVak();
      winkel?.ververs();
    },
    // het belletje van de kassa
    klank: () => G.c && [1320, 1760].forEach((f, i) => G.toon(f, 0.08, 0.35, 'sine', G.uit, i * 0.09)),
  });
  erbij(Torenbezoek, $('#k_toren'));
  erbij(Reisbezoek, $('#k_reis'));
  erbij(Machinistbezoek, $('#k_trein'));
  erbij(Slagerijbezoek, $('#k_slagerij'));
}
/** voor je in de trein stapt: het voertuig blijft staan waar je was */
function uitVoertuig() {
  if (R.v?.lucht && !R.v.staat) return void melding(t('Land eerst, dan kun je in de trein stappen.'), 3000);
  RL.stop();
  if (S.fiets) fiets(false);
  if (R.v) {
    R.klaar();
    toonRit();
  }
  return true;
}
const PROEFRIT = 300; // zo ver mag je met de wagen van een klant
/** de deuren gaan alleen open als je loopt of fietst, en blijven dicht als de binnenkant niet wil laden */
const magErin = (plek) =>
  staat === 'lopen' &&
  !R.v &&
  !F.aan &&
  !RL.aan &&
  !W &&
  !HZ.some((h) => h.kapot && afstand({ plek }, ...Object.values(h.K?.bijDeur?.(false) || { x: 1e5, z: 0 }))[0] < 4);
const wagenbouw = () => HZ.find((h) => h instanceof Wagenbouwbezoek),
  bakker = () => HZ.find((h) => h instanceof Bakkerbezoek),
  bloemist = () => HZ.find((h) => h instanceof Bloemistbezoek),
  bibliotheek = () => HZ.find((h) => h instanceof Biebbezoek),
  tankstation = () => HZ.find((h) => h instanceof Tankbezoek),
  fietsenmaker = () => HZ.find((h) => h instanceof Fietsbezoek),
  koeienerf = () => HZ.find((h) => h instanceof Koeienerf),
  melkstal = () => HZ.find((h) => h instanceof Stalbezoek),
  schuur = () => HZ.find((h) => h instanceof Schuurbezoek),
  dierenarts = () => HZ.find((h) => h instanceof Dierenbezoek),
  ijssalon = () => HZ.find((h) => h instanceof IJsbezoek),
  pannenkoek = () => HZ.find((h) => h instanceof Panbezoek),
  drogist = () => HZ.find((h) => h instanceof Drogistbezoek),
  kledingwinkel = () => HZ.find((h) => h instanceof Kledingbezoek),
  eethuis = () => HZ.find((h) => h instanceof Eetbezoek),
  slagerswinkel = () => HZ.find((h) => h instanceof Slagersbezoek),
  boekwinkel = () => HZ.find((h) => h instanceof Boekbezoek),
  kapper = () => HZ.find((h) => h instanceof Kapperbezoek),
  snackbar = () => HZ.find((h) => h instanceof Snackbarbezoek),
  supermarkt = () => HZ.find((h) => h instanceof Supermarktbezoek),
  machinist = () => HZ.find((h) => h instanceof Machinistbezoek),
  reiziger = () => HZ.find((h) => h instanceof Reisbezoek);
function huisUit() {
  if (!huis()) return;
  huis().uit();
  body.classList.remove('kerk');
}
// ---- ringenspel ----
/** kies een level; dat kan overal, de F-35 komt vanzelf */
function ringspel() {
  raceStop();
  if (staat !== 'lopen' || F.aan || R.wacht || W || R.v?.soort === 'parachute' || $('dialog[open]') || kerkEerst())
    return;
  ringStop();
  if (bezit('f35')) RS.kiezen();
}
/** samen: ook de anderen in de kamer uitnodigen */
async function ringBegin(n, samen = false) {
  if (!bezit('f35')) return;
  if (!samen) return ringNaar(n);
  SM.race.roep(SM.id, RINGEN + n, performance.now());
  await samenNaar(RINGEN + n);
}
async function ringNaar(n, samen = null) {
  if (!bezit('f35')) return;
  RL.stop();
  if (R.v?.soort !== 'f35') {
    if (R.v) R.klaar();
    // in het open veld is er altijd plek om in te stappen
    const p = P.plekken.find((q) => q.naam === 'Weilanden');
    S.zet(p.x, -p.y, 0);
    if (!(await stapIn('f35'))) return;
  }
  // de anderen kunnen het intussen hebben afgezegd
  if (samen && !SM.race.bezig) return;
  R.uit = false;
  R.v.inLucht(RG.begin(n, (x, z) => M.hoogte(x, z), samen));
  R.R.begin(R.v);
  S.stop();
  waas();
  M.belVers = true;
  RS.begin();
  doek.focus();
}
function ringStop() {
  if (!RG?.aan) return;
  if (RG.samen) SM.race.stop();
  RG.stop();
  RS.eind();
}
/** een beeld van het ringenspel, nadat het toestel bewogen is */
function ringBij(dt) {
  RS.bij();
  if (!RG.aan) return;
  const { v } = R;
  if (v?.soort !== 'f35' || v.landt) return ringStop();
  RG.tik(dt, v.midden);
  if (RG.aan && RG.samen) {
    // tot de start vliegt iedereen even hard, naast elkaar
    if (RG.fase === 'aftellen') v.volg(RG.startplek);
    SM.race.ver(RG.punten);
  }
  if (RG.aan) RS.toon(RG);
}
// ---- race ----
const RACES = [...BANEN, ...LUCHTBANEN];
/** met dit voertuig rijd of vlieg je hem */
const voorRace = (n) => RACES[n].soort || 'auto';
/** kies een parcours; dat kan overal, je voertuig komt vanzelf */
function racen() {
  if (staat !== 'lopen' || F.aan || R.wacht || W || R.v?.soort === 'parachute' || $('dialog[open]') || kerkEerst())
    return;
  ringStop();
  raceStop();
  RZ.kiezen(R.v?.soort || (S.fiets ? 'fiets' : undefined));
}
/** samen: ook de anderen in de kamer uitnodigen */
async function raceBegin(n, samen = false) {
  if (!bezit(voorRace(n))) return;
  if (!samen) return raceNaar(n);
  SM.race.roep(SM.id, n, performance.now());
  await samenNaar(n);
}
/**
 * Wacht tot er n beelden getekend zijn: de eerste met een nieuw voertuig duren op een trage computer soms seconden. Staat het
 * tabblad op de achtergrond, dan komen er geen beelden, en is het na anderhalve seconde ook goed.
 */
const getekend = (n) =>
  new Promise((klaar) => {
    const beeld = () => (n-- > 0 ? requestAnimationFrame(beeld) : klaar());
    setTimeout(klaar, 1500);
    beeld();
  });
/** naar de start van een race of ringenspel via internet; lukt dat niet, dan hoeven de anderen niet te wachten */
async function samenNaar(n) {
  const { race } = SM,
    { ik } = race,
    ring = n >= RINGEN;
  if (n === VOETBAL) {
    const baas = race.ik[0];
    await wedstrijd('samen', { tel: () => race.tel(performance.now()), opkomst: () => race.opkomst, baas });
    if (BAL?.baas === baas) await getekend(3);
    if (race.ik !== ik) return;
    return BAL?.baas === baas ? race.staat() : race.stop();
  }
  await (ring ? ringNaar : raceNaar)(ring ? n - RINGEN : n, {
    plek: (SM.id + n) % 6,
    tel: () => race.tel(performance.now()),
    opkomst: () => race.opkomst,
    plaats: () => `${race.uitslag.findIndex((a) => a.ik) + 1}/${race.uitslag.length}`,
    anderen: () =>
      race.anderen
        .filter((a) => a.fase >= FASE.klaar)
        .map((a) => {
          const g = SM.gasten.G.get(a.id);
          return { s: a.ver, klaar: a.tijd, x: g?.x ?? 1e6, z: g?.z ?? 1e6 };
        }),
  });
  const doet = () => (ring ? RG.aan && RG.samen : RC.aan && RC.samen);
  // pas klaar als het eerste beeld er is: anders is het aftellen al voorbij voor je iets ziet
  if (doet()) await getekend(3);
  // intussen kan er al een andere race begonnen zijn
  if (race.ik !== ik) return;
  if (doet()) race.staat();
  else race.stop();
}
/** wie er meedeed, op volgorde, voor de uitslag */
const raceRijen = () => {
  const L = SM.race.uitslag.map(({ id, fase, tijd, ver, ik }) => ({
    naam: KLEUREN[id][0],
    roepnaam: SM.roepnaam(id),
    kleur: KLEUREN[id][1],
    klaar: fase === FASE.binnen,
    tijd,
    punten: ver,
    ik,
  }));
  // is de kamer dicht, dan blijft staan wat je het laatst wist
  return (raceRijen.laatst = L.length ? L : raceRijen.laatst || []);
};
/** in een open venster kun je alleen aan wat erin staat, dus dan gaat de uitnodiging daar naartoe */
function uitnodigingPlek() {
  const el = $('#uitnodiging'),
    waar = (!el.hidden && $('dialog[open]')) || $('#spel');
  if (el.parentNode !== waar) waar.append(el);
}
function nodigUit(id, n) {
  const wat = n === VOETBAL ? { naam: '' } : n >= RINGEN ? LEVELS[n - RINGEN] : RACES[n],
    mag = id !== null && !!wat;
  $('#uitnodiging').hidden = !mag;
  uitnodigingPlek();
  if (!mag) return;
  $('#un_tekst').textContent = t(
    n === VOETBAL ? '{0} wil tegen je voetballen' : n >= RINGEN ? '{0} wil ringen vliegen: {1}' : '{0} wil racen: {1}',
    wieIs(id),
    t(wat.naam),
  );
  G.raceTel(2);
}
function uitnodiging(ja) {
  $('#uitnodiging').hidden = true;
  if (!ja) return SM.race.nee(SM.id, performance.now());
  // na afloop van een wedstrijd kan het wel
  const speelt = W && $('#einde').hidden;
  if (staat !== 'lopen' || F.aan || R.wacht || speelt || R.v?.soort === 'parachute' || kerkEerst()) {
    melding(t('Dat kan nu niet. Maak eerst af waar je mee bezig bent.'), 3000);
    $('#uitnodiging').hidden = !SM.race.vraag;
    return;
  }
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  // zonder het goede voertuig doe je niet mee; dan staat de shop open
  const wil = SM.race.vraag?.[2];
  if (wil !== undefined && wil !== VOETBAL && !bezit(wil >= RINGEN ? 'f35' : voorRace(wil)))
    return SM.race.nee(SM.id, performance.now());
  ringStop();
  raceStop();
  const n = SM.race.ja(SM.id, performance.now());
  if (W && n !== null && n !== VOETBAL) wedstrijdStop();
  if (n !== null) samenNaar(n);
}
async function raceNaar(n, samen = null) {
  const wat = RACES[n],
    soort = voorRace(n),
    lucht = n >= BANEN.length;
  if (!bezit(soort)) return;
  if (wat.a27 && !M.dek) return melding(t('De snelweg is nog aan het laden. Probeer het zo nog een keer.'), 3000);
  RL.stop();
  if (soort === 'fiets') {
    if (R.v) R.klaar();
    R.wegen ||= (await laadWegen(M)).wegen;
    if (!S.fiets) fiets(true);
  } else if (R.v?.soort !== soort || (soort === 'auto' && R.v.model.wat)) {
    if (R.v) R.klaar();
    // in het open veld is er altijd plek voor een helikopter
    const p = lucht ? P.plekken.find((q) => q.naam === 'Weilanden') : P.plekken[0];
    S.zet(p.x, -p.y, 0);
    if (!(await stapIn(soort))) return;
  }
  // de race kan intussen zijn afgezegd
  if (samen && !SM.race.bezig) return;
  if (soort === 'trekker') {
    // de balenwagen blijft achter, en de uitleg daarover hoeft nu niet
    BK.los();
    $('#melding').classList.remove('aan');
  }
  RC = lucht ? RACE.lucht : RACE.weg;
  RC.mild = RZ.kind;
  const { v } = R,
    p = lucht ? RC.begin(n, wat, 3, samen) : RC.begin(n, R.wegen, soort === 'trekker' ? 4 : 5, samen);
  R.uit = false;
  TS.zet(false);
  if (lucht) v.inLucht(p);
  else {
    if (soort === 'auto') v.wat = { ...SPORT, ...RACEAUTO };
    if (soort === 'trekker') v.wat = { ...v.eigen, ...RACETREKKER };
    if (v) {
      v.turbo = 0.5;
      v.hulp = $('#ck_hulp input').checked && !RZ.kind ? (a) => RC.hulp(a) : null;
      v.leid = () => RC.leid();
      v.neerzetten(p.x, p.z, p.kijk, p.y);
    } else S.zet(p.x, p.z, p.kijk, p.y);
    R.wachten = S.wachten = true;
    M.schans = (x, z) => RC.schans(x, z);
    (VO ||= new Voorladen(M)).begin(RC.B.Q);
  }
  if (RZ.kind) R.zelf = (v) => (lucht ? doorDeLucht : overDeWeg)(v, RC, kindGas());
  if (v) R.R.begin(v);
  if (V.klaar) {
    V.verkeer.toon(false);
    V.snelweg.alsVanouds(!!wat.a27);
  }
  S.stop();
  waas();
  M.belVers = true;
  rijhulp(R.v?.soort);
  RZ.begin();
  RZ.toon(RC);
  doek.focus();
}
/** drukt het kind in de kinderstand nu op gas */
const kindGas = () => drukt(S, S.pad, R.duim);
/** ruimt het parcours op en geeft de straten terug aan het verkeer */
function raceOp() {
  R.wachten = S.wachten = false;
  R.zelf = null;
  S.zuig = 1;
  RZ.eind();
  M.schans = null;
  M.B.vaart(0);
  TS.zet(true);
  if (R.vloot.auto) Object.assign(R.vloot.auto, { wat: SPORT, hulp: null, leid: null });
  if (R.vloot.trekker) Object.assign(R.vloot.trekker, { wat: R.vloot.trekker.eigen, hulp: null });
  if (V.klaar) V.verkeer.toon(V.aan);
  if (V.klaar) V.snelweg.alsVanouds(false);
}
function raceStop() {
  if (!RC?.aan) return;
  if (RC.samen) SM.race.stop();
  RC.stop();
  raceOp();
}
$('#ck_hulp input').checked = bewaar.lees('rijhulp', true);
$('#ck_hulp input').onchange = (e) => bewaar.zet('rijhulp', e.target.checked);
/** voor elke stap: wat omgaat, gaat om voordat je ertegenaan stilvalt. In een race blijft alles heel */
// Brand en botsingen bij een bedrijf drukken zijn koers op de dorpsbeurs, zie beursnieuws.js. Wie de brand bijhoudt vertelt het de
// anderen; zo telt hij in een kamer maar een keer.
const FLINK = 0.35; // zachter tegen een muur rijden merkt de beurs niet
let beursT = 0,
  beursGezegd = null; // de brand en de bedrijven waarvan je het al weet
function beursSchade(id, soort, n = 1) {
  return !!id && !!PR?.meldBeurs(id, soort, n);
}
function beursBrand(dt) {
  if ((beursT += dt) < 3) return;
  beursT = 0;
  const { W } = BL;
  if (beursGezegd?.plek !== W.plek) beursGezegd = { plek: W.plek, ids: [] };
  for (const [id, n] of Object.entries(brandBij(W))) {
    if (!W.gast) beursSchade(id, BRAND, n);
    if (beursGezegd.ids.includes(id)) continue;
    beursGezegd.ids.push(id);
    melding(t('Brand bij {0}! Op de dorpsbeurs daalt de koers.', t(BEDRIJVEN[id].naam)), 5000);
  }
}
function schadeVoor(dt) {
  const { v } = R;
  R.rijhulp.aan = !RC.aan && !R.zelf;
  // in een race en in het ringenspel blijft alles heel
  SD.S.aan = R.rijhulp.aan && !RG.aan;
  R.rijhulp.aan &&= weghulp;
  if (R.tempo) R.tempo.hulp = weghulp;
  if (!v.lucht) SD.S.voor(v, dt);
  const stap = Math.floor(((v.schade || 0) * 100) / 25);
  if (stap > (v.gemeld || 0))
    melding(
      stap > 2 && HOUDT.includes(welk(v))
        ? t(
            'Pas op: nog {0}% heel. Nog een klap en hij is total loss! Op de kaart: {1}.',
            procent(v.schade),
            waarheen(v),
          )
        : t('Je voertuig is nog {0}% heel. Laat het maken. Op de kaart: {1}.', procent(v.schade), waarheen(v)),
      stap > 2 ? 6500 : 4200,
    );
  v.gemeld = stap;
  CO.onthoud(v);
}
/** een beeld van de race, nadat je voertuig bewogen is */
function raceBij(dt) {
  VL?.tik(dt);
  BR?.tik(dt);
  RZ.bij();
  uitnodigingPlek();
  if (!RC.aan) return;
  const { v } = R,
    soort = RACES[RC.n].soort || 'auto';
  if (v ? v.soort !== soort : soort !== 'fiets' || !S.fiets) return raceStop();
  const telt = RC.fase === 'aftellen';
  if (telt) VO?.tik();
  else VO?.stop();
  if (RC.lucht) RC.tik(dt, v);
  else if (v) RC.tik(dt, { x: v.x, z: v.z, kijk: v.kijk, v: v.v, gas: v.in.gas, hoog: v.hop });
  else {
    RC.tik(dt, { x: S.x, z: S.z, kijk: S.koers, v: S.vaart, gas: S.trapt, hoog: 0 });
    S.zuig = RC.aan && RC.jij.zuig ? 1.14 : 1;
  }
  // in de lucht hang je tot de start aan een draadje, op de weg sta je stil
  if (telt && RC.aan && RC.lucht) v.volg(RC.startplek());
  R.wachten = S.wachten = RC.fase === 'aftellen' && !RC.lucht;
  // je voelt de vaart aan de randen van het beeld, en met turbo nog meer
  if (v?.wat?.soepel && RC.aan && !rustig)
    M.B.vaart(Math.min(0.55, Math.max(0, (v.snelheid - 22) / 60)) + v.druk * 0.45);
  if (RC.aan && RC.samen) SM.race.ver(RC.ver);
  if (RC.aan) RZ.toon(RC, dt, RZ.kind && kindGas());
}
// ---- kaart ----
const K = new GroteKaart({
  wereld: () => M,
  plekken: () => P.plekken,
  // alle balen die ergens liggen, als stip
  stippen: () => [
    ...(BK?.stippen() || []),
    ...(ZK?.stippen() || []),
    ...(DK?.stippen() || []),
    ...(BZ?.stippen() || []),
    ...(krant?.stippen() || []),
    ...(TX?.stippen() || []),
    ...(RV?.stippen() || []),
  ],
  route: () => TX?.lijn || RV?.lijn || krant?.lijn,
  speler: () => S,
  begonnen: () => staat !== 'begin',
  open: openVenster,
  zacht: (aan) => G.zacht(aan),
  ga(p, metMuis) {
    if (!sandbox && staat !== 'begin') {
      K.wijs(...K.punt(p.x, p.y));
      K.toon(K.kx, K.ky);
      return;
    }
    RL.stop();
    K.sluit();
    staat === 'begin' ? begin(p, metMuis) : spring(p);
  },
});
document.querySelectorAll('.dicht, .dichtknop').forEach((b) => (b.onclick = () => b.closest('dialog').close()));
document.querySelectorAll('dialog').forEach((d) =>
  d.addEventListener('click', (e) => {
    if (e.target === d) d.close();
  }),
);
// De uitleg over de toetsen verdwijnt zodra de stip geen focus meer heeft. Bij een muisklik schoof de lijst dan onder je klik vandaan.
$('#plekken').onmousedown = (e) => e.preventDefault();
const MB = new Makers(openVenster);
$('#k_kaart').onclick =
  $('#mini').onclick =
  $('#plekstart').onclick =
    () => {
      $('#kaarthulp').textContent = t(
        sandbox || staat === 'begin'
          ? 'Kies een bord of tik op de kaart. Zoom uit voor de andere dorpen van de gemeente.'
          : 'Kies een plek om deze op de kaart te bekijken. Reis zelf te voet of met een voertuig.',
      );
      K.open();
    };
const menu = spelmenu({ bewaar, rustig, openVenster, ververs: () => winkel?.ververs() });
$('#k_fiets').onclick = () => fiets(!S.fiets);
for (const k of WEGMODELLEN) $('#k_' + k).onclick = () => rijd(k);
$('#k_trekker').onclick = () => rijd('trekker');
$('#k_heli').onclick = () => rijd('heli');
$('#k_f35').onclick = () => rijd('f35');
$('#k_chinook').onclick = () => rijd('chinook');
$('#k_samen').onclick = samen;
$('#b_samen').onclick = () => SV?.toon();
$('#d_spring').onclick = () => {
  parachute();
  doek.focus();
};
$('#k_camera').onclick = () => {
  camera();
  doek.focus();
};
$('#k_foto').onclick = () => foto(true);
$('#f_klaar').onclick = () => foto(false);
$('#f_maak').onclick = maakFoto;
$('#f_zoom').oninput = (e) => (F.fov = 12 * (88 / 12) ** (1 - e.target.value / 100));
$('#r_loop').onclick = () => rondleiding('lopend');
$('#r_vlieg').onclick = $('#b_rond').onclick = () => rondleiding('vlucht');
$('#b_meer').onclick = () => {
  $('#b_meer').hidden = true;
  const L = [...document.querySelectorAll('#anders .extra')];
  for (const k of L) k.classList.remove('extra');
  L.find((k) => !k.classList.contains('tekoop'))?.focus();
};
$('#b_auto').onclick = (e) => begin(plek, e.detail > 0, 'auto');
$('#b_motorfiets').onclick = (e) => begin(plek, e.detail > 0, 'motorfiets');
$('#b_trekker').onclick = (e) => begin(plek, e.detail > 0, 'trekker');
$('#b_heli').onclick = (e) => begin(plek, e.detail > 0, 'heli');
$('#b_f35').onclick = (e) => begin(plek, e.detail > 0, 'f35');
$('#b_ringen').onclick = (e) => begin(plek, e.detail > 0, 'ringen');
$('#b_race').onclick = (e) => begin(plek, e.detail > 0, 'race');
$('#b_chinook').onclick = (e) => begin(plek, e.detail > 0, 'chinook');
$('#b_voetbal').onclick = () =>
  begin(
    P.plekken.find((p) => p.naam === 'Voetbalveld'),
    false,
    'voetbal',
  );
// knoppen die je vasthoudt
for (const [id, k] of [
  ['#d_op', 'op'],
  ['#d_neer', 'neer'],
  ['#d_hand', 'hand'],
  ['#d_turbo', 'turbo'],
  ['#d_toet', 'toet'],
]) {
  const b = $(id),
    zet = (a) => () => {
      if (R) R.duim[k] = a;
      if (k === 'toet') toeter(!!a);
      b.classList.toggle('in', !!a);
    };
  b.addEventListener('pointerdown', (e) => {
    b.setPointerCapture(e.pointerId);
    zet(1)();
  });
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(e, zet(0));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}
for (const [id, doe] of [
  ['#d_flare', flares],
  ['#d_laag', scheer],
]) {
  $(id).addEventListener('pointerdown', doe);
  $(id).addEventListener('contextmenu', (e) => e.preventDefault());
}
doek.addEventListener(
  'wheel',
  (e) => {
    const f = Math.exp(e.deltaY * 0.0011);
    if (F?.aan) {
      F.zoom(f);
      zoomBalk();
    } else if (R?.v) R.R.schuif(f);
  },
  { passive: true },
);
$('#k_geluid').onclick = () => geluid($('#k_geluid').getAttribute('aria-pressed') !== 'true');
// Met een duim op de joystick levert een tik van de andere hand geen gewone klik op.
for (const knop of document.querySelectorAll('.balk button, #mini, #d_spring, #m_tempo button, #luchtacties button')) {
  knop.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'touch' || e.isPrimary) return;
    if (knop.contains(document.elementFromPoint(e.clientX, e.clientY))) knop.click();
  });
}
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyM' && K.isOpen) return K.sluit();
  if (staat === 'film' && e.code === 'Escape') return TR.stop();
  if (staat !== 'lopen' || $('dialog[open]')) return;
  if (F.aan) {
    if (e.code === 'KeyP' || e.code === 'Escape') foto(false);
    else if (e.code === 'Enter' && e.target.tagName !== 'BUTTON') maakFoto();
    return;
  }
  if (OS?.open) {
    if (e.code === 'Escape') orgelStop();
    else if (e.target.tagName !== 'SELECT' && OS.toetsIn(e.code)) e.preventDefault();
    return;
  }
  if (W) {
    // tijdens een wedstrijd doen alleen deze toetsen iets
    if (e.code === 'KeyV' || e.code === 'Escape') wedstrijdStop();
    else if (e.code === 'KeyG') geluid($('#k_geluid').getAttribute('aria-pressed') !== 'true');
    return;
  }
  if (!$('#uitnodiging').hidden && (e.code === 'KeyN' || (e.code === 'Enter' && e.target.tagName !== 'BUTTON')))
    return uitnodiging(e.code === 'Enter');
  if (e.key === '?' && !$('#rijhulp').hidden) return $('#rijhulp summary').click();
  if (e.shiftKey && e.code === 'Enter' && SM?.aan) {
    e.preventDefault();
    return $('#k_chat').click();
  }
  if (e.code === 'KeyE' && !$('#vracht').hidden) return dorp.loket();
  if (e.code === 'KeyE' && !$('dialog[open]') && GA?.doe()) return;
  if (e.code === 'KeyY' && R.v?.soort === 'chinook') return $('#puls').click();
  if (!RC.aan && (ZK?.toets(e.code) || DK?.toets(e.code) || BK?.toets(e.code))) return;
  if (!$('dialog[open]') && (machinist()?.toets(e.code) || reiziger()?.toets(e.code))) return;
  if (!$('dialog[open]') && KD?.toets(e.code)) return;
  if (e.code === 'KeyE' && (KD?.doe() || orgelBegin() || HZ.some((h) => h.doe()))) return;
  if (TS?.toets(e.code)) return;
  if (RG.aan) {
    if (e.code === 'KeyI' || e.code === 'Escape') return ringStop();
    // een toets ernaast mag je niet uit het spel halen
    if (/^Key[MFRXHKVNBO]$/.test(e.code)) return;
  }
  if (RC.aan) {
    if (e.code === 'KeyZ' || e.code === 'Escape') return raceStop();
    if (/^Key[MFRXHKVNBOIJPUE]$/.test(e.code)) return;
  }
  if (e.shiftKey && e.code === 'KeyM') return gebouwen();
  if (e.code === 'KeyG' && e.shiftKey) return sandbox || winkel?.toon();
  // aan de voetbaltafel of in de trein is Q al iets anders: stoppen
  if (e.code === 'KeyQ') return huis()?.zit || missies();
  if (e.code === 'KeyZ') return racen();
  if (e.code === 'KeyI') return ringspel();
  if (e.code === 'KeyV') return wedstrijd();
  if (e.code === 'KeyU') samen();
  else if (e.code === 'KeyM') K.open();
  else if (e.code === 'KeyF') fiets(!S.fiets);
  else if (e.code === 'KeyR') rijd(e.shiftKey ? 'motorfiets' : R.v?.variant || 'auto');
  else if (e.code === 'KeyX') rijd(R.v?.soort === 'hakselaar' ? 'hakselaar' : 'trekker');
  else if (e.code === 'KeyY') wisselTrekker();
  else if (e.code === 'KeyH') R.v && !R.v.lucht ? e.repeat || wisselHulp() : rijd('heli');
  else if (e.code === 'KeyJ') rijd('f35');
  else if (e.code === 'KeyK') rijd('chinook');
  else if (e.code === 'KeyP') foto(true);
  else if (e.code === 'KeyT') flares() || toeter(true);
  else if (e.code === 'KeyL') scheer();
  else if (e.code === 'KeyO') parachute() || melding(t('Springen kan uit een vliegende Chinook. Stap in met K.'), 3600);
  else if (RL.aan && e.code === 'KeyN') RL.ga(RL.i + 1);
  else if (RL.aan && e.code === 'KeyB') RL.ga(RL.i - 1);
  else if (e.code === 'KeyC') camera(undefined, e.shiftKey);
  else if (/^Digit[1-9]$/.test(e.code) && R?.v && +e.code[5] <= STANDEN[R.v.soort].length) camera(+e.code[5] - 1);
  else if (e.code === 'KeyG') geluid($('#k_geluid').getAttribute('aria-pressed') !== 'true');
});
addEventListener('keyup', (e) => {
  if (e.code === 'KeyT') toeter(false);
  DK?.toetsUit(e.code);
  OS?.toetsUit(e.code);
});
addEventListener('blur', () => {
  DK?.trekker(false);
  if (DK) DK.houdt = null;
  toeter(false);
  OS?.losAlles();
});
// een tabblad op de achtergrond hoort stil te zijn, anders blijft de rotor doordraaien
document.addEventListener('visibilitychange', () => (document.hidden ? G.c?.suspend() : G.c?.resume()));
// ---- voetballen ----
let schopPad = false,
  schopDuim = false,
  passPad = false,
  passDuim = false;
const ook = { hoog: false, truc: false, hoogPad: false, trucPad: false };
for (const [id, doe] of [
  ['#hoog', (a) => (ook.hoog = a)],
  ['#truc', (a) => (ook.truc = a)],
  ['#schop', (a) => (schopDuim = a)],
  ['#pass', (a) => (passDuim = a)],
]) {
  const b = $(id),
    zet = (a) => () => {
      doe(a);
      b.classList.toggle('in', a);
    };
  b.addEventListener('pointerdown', (e) => {
    b.setPointerCapture(e.pointerId);
    zet(true)();
  });
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(e, zet(false));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}
function voetbal(dt) {
  const S_ = R.v ? null : S;
  VB.tik(dt, S_, S.t.op || schopPad || schopDuim);
  if (tik) $('#schop').hidden = !S_ || !VB.erop;
  $('#schop').style.setProperty('--kracht', VB.kracht);
  $('#kracht').hidden = tik || !VB.kracht;
  $('#kracht').style.setProperty('--kracht', VB.kracht);
}
$('#e_ander').onclick = () => wedstrijd();
$('#e_weer').onclick = () => wedstrijdWeer();
$('#v_net').onclick = () => balNodig();
for (const b of document.querySelectorAll('#vooraf [data-niveau]'))
  b.onclick = () => {
    bewaar.zet('niveau', b.dataset.niveau);
    wedstrijd(b.dataset.niveau);
  };
$('#st_stop').onclick = $('#v_stop').onclick = $('#e_stop').onclick = () => wedstrijdStop();
// alle ingedrukte toetsen, want tijdens een wedstrijd doen er meer mee dan bij het lopen
const toets = new Set(),
  SPEELT = ['Enter', 'NumpadEnter', 'Period', 'Comma', 'Slash', 'KeyF'];
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  toets.add(e.code);
  if (W && $('#vooraf').hidden && $('#einde').hidden && SPEELT.includes(e.code) && e.target.tagName !== 'BUTTON')
    e.preventDefault();
});
addEventListener('keyup', (e) => toets.delete(e.code));
addEventListener('blur', () => toets.clear());
const in_ = (...c) => (c.some((k) => toets.has(k)) ? 1 : 0);
let roepT = 0;
function roep(tekst, ms = 900) {
  const r = $('#roep');
  r.textContent = tekst;
  r.hidden = false;
  clearTimeout(roepT);
  roepT = setTimeout(() => (r.hidden = true), ms);
}
/** nog een keer, tegen dezelfde soort tegenstander */
const wedstrijdWeer = () => (BAL && metMensen() ? balNodig() : wedstrijd(bewaar.lees('niveau', 'normaal')));
/** nieuwe wedstrijd, vanaf elke plek in het dorp; zonder niveau vraagt hij er eerst om */
/** samen = via internet, zie BAL */
async function wedstrijd(niveau, samen = null) {
  if (staat !== 'lopen' || F.aan || R.wacht || kerkEerst()) return;
  if (S.fiets) fiets(false);
  RL.stop();
  R.wacht = true;
  try {
    if (!VB.bal) {
      melding(t('Het voetbalveld komt eraan'), 20000);
      await VB.laad();
    }
    SP ||= await Spelers.laad(M, VB);
  } catch (e) {
    console.error(e);
    return melding(t('Het laden is mislukt. Controleer je internetverbinding en probeer het opnieuw.'), 4500);
  } finally {
    R.wacht = false;
  }
  // de ander kan het intussen hebben afgezegd
  if (samen && !SM.race.bezig) return;
  if (!samen) balStop();
  if (R.v) R.klaar();
  if (!W) waas();
  S.stop();
  S.zet(VB.x - VB.m.half[0] - 1.5, VB.z, -Math.PI / 2);
  document.exitPointerLock?.();
  S.losseMuis = true;
  $('#melding').classList.remove('aan');
  $('#einde').hidden = true;
  $('#vooraf').hidden = !!niveau;
  $('#v_net').hidden = !metMensen();
  schopPad = schopDuim = passPad = passDuim = false;
  for (const k in ook) ook[k] = false;
  toets.clear();
  const op = {
    fluit(soort) {
      G.fluitje(soort === 'eind' ? 3 : soort === 'begin' ? 1 : 0);
      if (soort === 'begin') roep(t('Begin!'));
    },
    schop: (k) => G.schop(k),
    glij: () => G.glij(),
    fout(ploeg) {
      G.fluitje(1);
      roep(t('Overtreding!'), 1100);
    },
    uit(soort) {
      G.fluitje(1);
      roep(t({ inworp: 'Uit!', corner: 'Corner!', doeltrap: 'Doeltrap' }[soort]), 1000);
    },
    redding: () => G.publiek(0.8, 0.9),
    doel(ploeg) {
      G.doelpunt();
      G.publiek(1, 4);
      PAD.tril(0.6, 300);
      roep(t(ploeg !== W.mijn && !zelfde() ? 'Tegendoelpunt' : 'Doelpunt!'), 2000);
    },
    klaar() {
      const [a, b] = W.stand;
      $('#einde h2').textContent = t(
        a === b
          ? 'Gelijkspel'
          : zelfde()
            ? a > b
              ? 'Blauw wint!'
              : 'Rood wint!'
            : a > b === !W.mijn
              ? 'Gewonnen!'
              : 'Verloren',
      );
      const { schoten, reddingen, bezit } = W.cijfers,
        deel = Math.round((100 * bezit[0]) / (bezit[0] + bezit[1] || 1));
      $('#e_cijfers').innerHTML = [
        [schoten[0], t('Schoten'), schoten[1]],
        [reddingen[0], t('Reddingen'), reddingen[1]],
        [deel + '%', t('Balbezit'), 100 - deel + '%'],
      ]
        .map(([x, n, y]) => `<tr><td>${x}</td><th scope="row">${n}</th><td>${y}</td></tr>`)
        .join('');
      $('#einde p').textContent = `${t('Blauw')} ${a} - ${b} ${t('Rood')}`;
      $('#einde').hidden = false;
      for (const id of ['#schop', '#pass', '#hoog', '#truc', '#veldje']) $(id).hidden = true;
      rijhulp();
      if (BAL) SM.race.binnen(0, W.stand[W.mijn]);
      $('#e_weer').focus();
    },
  };
  BAL = samen;
  W = samen && samen.baas !== SM.id ? new Meekijker(VB, op, SM.id, samen.baas) : new Wedstrijd(VB, op, niveau);
  VB.opDoel = (kant) => W?.doelpunt(kant);
  if (BAL && W.volg) VB.opnieuw();
  SP.begin(W);
  body.classList.add('wedstrijd');
  for (const id of ['#schop', '#pass', '#hoog', '#truc']) $(id).hidden = !tik || !niveau;
  $('#veldje').hidden = !niveau;
  $('#stand').hidden = !niveau;
  M.belVers = true;
  toonRit();
  if (niveau) {
    rijhulp(W.samen && !BAL ? 'samen' : 'voetbal');
    G.publiek(0.35, 2);
    doek.focus();
  } else {
    rijhulp();
    $(`#vooraf [data-niveau=${bewaar.lees('niveau', 'normaal')}]`).focus({ focusVisible: true });
  }
}
/** kijken er twee mensen naar dit scherm, of kijk je alleen toe: dan is er geen 'jij' */
const zelfde = () => (BAL ? !!W.volg && !W.speelt : W.samen);
const inKamer = () => SM?.aan && SM.spelers.length > 1,
  /** en zijn daar mensen bij? Robots voetballen niet en vliegen niet door ringen */
  metMensen = () => !!SM?.metMensen,
  /** hoe een andere speler heet */
  wieIs = (id) =>
    SM?.isRobot(id) || RO?.is(id) ? t('Robot {0}', t(KLEUREN[id][0])) : SM?.roepnaam(id) || t(KLEUREN[id][0]);
/** iedereen in de kamer uitnodigen voor een wedstrijd; de eerste die ja zegt is je tegenstander, de rest kijkt toe */
function balNodig() {
  SM.race.roep(SM.id, VOETBAL, performance.now());
  return samenNaar(VOETBAL);
}
function balStop() {
  if (!BAL) return;
  BAL = null;
  SM.race.stop();
}
/** een bericht over de wedstrijd van een andere speler */
const balHoor = (id, b) => BAL && (BAL.spil || (W.volg && W)) && (BAL.spil || W).hoor(id, b, performance.now());
/** een beeld van een wedstrijd via internet; geeft of er gespeeld wordt */
function balTik(dt, wil) {
  const nu = performance.now(),
    over = BAL.tel(),
    { race } = SM,
    er = race.anderen;
  // tegelijk uitgenodigd: dan geldt die van de ander, zie samenrace.js. De start kan dan al vaststaan
  if (race.bezig && race.ik[0] !== BAL.baas) return R.wacht ? undefined : samenNaar(VOETBAL);
  if (over === null) {
    const [klaar, samen] = BAL.opkomst();
    roep(t('Wacht op de anderen, {0} van {1} klaar', klaar, samen), 400);
    return;
  }
  const wie = (n) => SM.roepnaam(n) || t(KLEUREN[n]?.[0] || 'Rood');
  if (W.volg) {
    const baas = er.find((a) => a.id === BAL.baas);
    // weg, of al klaar zonder dat het laatste beeld is aangekomen
    if (!baas || (baas.fase === FASE.binnen && W.fase !== 'klaar' && W.stil(nu) > 5000)) {
      if (!$('#einde').hidden) return;
      melding(t('{0} is gestopt met de wedstrijd', wie(BAL.baas)), 4500);
      return wedstrijdStop();
    }
    const speelde = W.speelt;
    W.volg(nu);
    if (W.speelt && !speelde) roep(t(W.mijn ? 'Jij bent Rood' : 'Jij bent Blauw'), 2200);
    if (W.stil(nu) > 1500 && $('#einde').hidden) roep(t('Even wachten op {0}', wie(BAL.baas)), 400);
    const b = W.bericht(wil, nu);
    if (b) SM.lijn.stuurBal(b);
    return;
  }
  if (over > 3) return;
  if (!BAL.spil) {
    const tegen = er.filter((a) => a.fase >= FASE.klaar).sort((a, b) => a.id - b.id)[0];
    BAL.spil = new Spil(W, ploegen(SM.id, tegen?.id ?? 5), SM.id);
    roep(t(W.mijn ? 'Jij bent Rood' : 'Jij bent Blauw'), 2200);
  }
  const { spil } = BAL;
  if (spil.ander >= 0 && W.fase !== 'klaar' && !er.some((a) => a.id === spil.ander)) {
    melding(t('{0} is gestopt. De computer speelt verder.', wie(spil.ander)), 4500);
    spil.alleen();
  }
  const wens = spil.wil(wil, nu);
  inStappen(dt, (h) => {
    W.tik(h, ...wens);
    if (W.fase !== 'herhaling') VB.stap(h, null);
  });
  const b = spil.bericht(nu);
  if (b) SM.lijn.stuurBal(b);
}
function wedstrijdStop() {
  if (!W) return;
  balStop();
  W = null;
  G.publiek(0);
  VB.opDoel = null;
  VB.opnieuw();
  VB.erop = true;
  SP.stop();
  body.classList.remove('wedstrijd');
  for (const id of [
    '#stand',
    '#schop',
    '#pass',
    '#hoog',
    '#truc',
    '#veldje',
    '#herhaling',
    '#vooraf',
    '#einde',
    '#roep',
    '#kracht',
  ])
    $(id).hidden = true;
  S.stop();
  S.losseMuis = false;
  S.zet(VB.x, VB.z + 5, 0);
  waas();
  M.belVers = true;
  rijhulp();
  toonRit();
  doek.focus();
}
/** het kleine veld van boven, met een balk voor je adem */
function veldje() {
  const c = $('#veldje canvas');
  if ($('#veldje').hidden) return;
  const x = c.getContext('2d'),
    { width: b, height: h } = c,
    [hb, hl] = VB.m.half,
    // het beeld kijkt naar het oosten: de lengte van het veld ligt opzij
    X = (z) => b / 2 + (z / hl) * (b / 2 - 8),
    Y = (v) => h / 2 - (v / hb) * (h / 2 - 8),
    stip = (p, r, kleur, rand) => {
      x.beginPath();
      x.arc(X(p.z), Y(p.x), r, 0, 7);
      x.fillStyle = kleur;
      x.fill();
      if (rand) {
        x.lineWidth = 3;
        x.strokeStyle = rand;
        x.stroke();
      }
    };
  x.clearRect(0, 0, b, h);
  x.strokeStyle = '#ffffff90';
  x.lineWidth = 2;
  x.strokeRect(8, 8, b - 16, h - 16);
  x.beginPath();
  x.moveTo(b / 2, 8);
  x.lineTo(b / 2, h - 8);
  x.arc(b / 2, h / 2, 22, -Math.PI / 2, Math.PI * 1.5);
  x.stroke();
  for (const s of W.spelers) stip(s, 8, s.keeper ? '#9fb0a6' : s.ploeg ? '#e2383f' : '#3f8cf0', W.isBaas(s) && '#fff');
  stip(VB.p, 5, '#fff');
  $('#veldje i').style.scale = `${W.jij.adem} 1`;
}
/** een beeld van de wedstrijd; geeft de camera */
function speelWedstrijd(dt) {
  const T_ = S.t,
    q = S.pad,
    // met z'n tweeen zijn de pijltjes en de controller van Rood
    samen = W.samen && !BAL,
    q1 = samen ? null : q,
    op = (samen ? in_('KeyW') - in_('KeyS') : (T_.v || 0) - (T_.a || 0)) - S.joy[1] - (q1?.ly || 0),
    opzij =
      (samen ? in_('KeyD') - in_('KeyA') : (T_.r || T_.dr || 0) - (T_.l || T_.dl || 0)) + S.joy[0] + (q1?.lx || 0),
    was = W.fase,
    wil2 = samen && {
      x: in_('ArrowUp') - in_('ArrowDown') - (q?.ly || 0),
      z: in_('ArrowRight') - in_('ArrowLeft') + (q?.lx || 0),
      sprint: in_('ShiftRight') || q?.snel,
      schiet: in_('Enter', 'NumpadEnter') || schopPad,
      pass: in_('Period') || passPad,
      hoog: in_('Comma') || ook.hoogPad,
      truc: in_('Slash') || ook.trucPad,
    };
  // een open venster zet de wedstrijd stil
  const open = !!$('dialog[open]');
  if ((!open || BAL) && $('#vooraf').hidden) {
    // de camera kijkt naar het oosten: vooruit is x, rechts is z
    const wil = {
      x: op,
      z: opzij,
      sprint: in_('KeyZ') || (samen ? in_('ShiftLeft') : T_.snel || S.ren || q?.snel),
      schiet: in_('KeyC') || T_.op || (!samen && schopPad) || schopDuim,
      pak: in_('KeyX'),
      pass: T_.e || (!samen && passPad) || passDuim,
      hoog: T_.q || (!samen && ook.hoogPad) || ook.hoog,
      truc: in_('KeyF') || (!samen && ook.trucPad) || ook.truc,
    };
    // in deelstappen, net als de voertuigen: keeper en duels kunnen niet met een kwart seconde tegelijk rekenen
    if (BAL) {
      // via internet loopt de wedstrijd door, ook met een venster open
      balTik(dt, open ? {} : wil);
      if (!W) return;
    } else
      inStappen(dt, (h) => {
        W.tik(h, wil, wil2 || undefined);
        if (W.fase !== 'herhaling') VB.stap(h, null);
      });
    if (W.fase !== was && (W.fase === 'herhaling' || was === 'herhaling')) {
      waas();
      M.belVers = true;
    }
    if (W.fase !== 'herhaling') VB.zet();
    G.menigte(0.25 + 0.75 * W.spanning);
    SP.tik(dt);
  } else {
    if (W.fase !== 'herhaling') VB.zet();
    SP.zet();
  }
  $('#herhaling').hidden = W.fase !== 'herhaling';
  veldje();
  const tel = W.aftellen,
    // de klok loopt net als op tv naar de 90 minuten
    s = Math.floor(5400 * (1 - W.tijd / W.duur)),
    stand = `${W.stand[0]} - ${W.stand[1]}`,
    tijd = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  if ($('#vooraf').hidden) {
    if (tel && tel !== W.getoond) roep(tel);
    W.getoond = tel;
  }
  if ($('#st_punten').textContent !== stand) $('#st_punten').textContent = stand;
  if ($('#st_tijd').textContent !== tijd) $('#st_tijd').textContent = tijd;
  $('#schop').style.setProperty('--kracht', W.kracht);
  $('#kracht').hidden = tik || !W.kracht;
  $('#kracht').style.setProperty('--kracht', W.kracht);
  return SP.camera(dt, innerHeight > innerWidth);
}
// ---- spelcontroller ----
const ALS = {
  // in een venster of op het startscherm loop je met het kruisje langs de knoppen
  loop(stap) {
    const d =
      $('dialog[open]') ||
      (staat === 'begin'
        ? $('#begin')
        : staat === 'film'
          ? $('#film')
          : OS?.open
            ? $('#orgel')
            : W && !$('#vooraf').hidden
              ? $('#vooraf')
              : null);
    if (!d) return false;
    // alles wat te zien is; offsetParent is leeg bij een vaste knop zoals de taalknop
    const l = [...d.querySelectorAll('button,input,a,summary,select')].filter(
        (e) => !e.disabled && e.getClientRects().length && e.tabIndex >= 0,
      ),
      i = l.indexOf(document.activeElement);
    l[(Math.max(i, stap < 0 ? 0 : -1) + stap + l.length) % l.length]?.focus({ focusVisible: true });
    return true;
  },
};
const PAD = new Pad({
  gekoppeld: () => staat === 'lopen' && melding(t('Spelcontroller gevonden'), 2200),
  a(in_) {
    if (W) {
      if (in_ && !$('#vooraf').hidden) return document.activeElement?.click();
      if (in_ && !$('#einde').hidden) wedstrijdWeer();
      schopPad = in_;
      return;
    }
    schopPad = in_ && staat === 'lopen' && !F?.aan && !R?.v && !RL?.aan && !$('dialog[open]') && !KB.binnen && !huis();
    if (!in_) return;
    const e = document.activeElement;
    if ($('dialog[open]') || OS?.open || staat === 'film') e?.click?.();
    else if (staat === 'lopen' && !$('#vracht').hidden) dorp?.loket();
    else if (KB.binnen && (KD?.doe() || orgelBegin())) return;
    else if (staat === 'lopen' && HZ.some((h) => h.doe())) return;
    else if (staat === 'begin') (e?.tagName === 'BUTTON' ? e : $('#loop')).click();
    else if (F?.aan) maakFoto();
    else if (RL?.aan) RL.ga(RL.i + 1);
  },
  b(in_) {
    if (W) {
      passPad = in_;
      return;
    }
    if (!in_) return;
    const d = $('dialog[open]');
    if (d) d.close();
    else if (staat === 'film') TR.stop();
    else if (OS?.open) orgelStop();
    else if (F?.aan) foto(false);
    else if (staat === 'lopen') parachute() || scheer();
  },
  x: (in_) => (W ? (ook.hoogPad = in_) : staat === 'lopen' && ((in_ && !$('dialog[open]') && flares()) || toeter(in_))),
  y: (in_) => (W ? (ook.trucPad = in_) : in_ && staat === 'lopen' && !$('dialog[open]') && camera()),
  start: (in_) =>
    in_ && staat === 'lopen' && (RG.aan ? ringStop() : RC.aan ? raceStop() : W ? wedstrijdStop() : menu.wissel()),
  terug: (in_) =>
    in_ && staat === 'lopen' && !W && !RG.aan && !RC.aan && (K.isOpen ? K.sluit() : !$('dialog[open]') && K.open()),
  op: (in_) => in_ && !ALS.loop(-1) && staat === 'lopen' && !W && !RG.aan && !RC.aan && rijd('heli'),
  neer: (in_) => in_ && !ALS.loop(1) && staat === 'lopen' && !W && !RC.aan && foto(!F.aan),
  links: (in_) => in_ && !ALS.loop(-1) && staat === 'lopen' && !W && !RG.aan && !RC.aan && rijd(R.v?.variant || 'auto'),
  rechts: (in_) =>
    in_ &&
    !ALS.loop(1) &&
    staat === 'lopen' &&
    !W &&
    !RG.aan &&
    !RC.aan &&
    (R.v?.soort === 'f35' ? ringspel() : R.v?.soort === 'auto' ? racen() : BK?.wagen() || fiets(!S.fiets)),
  rb: (in_) =>
    (in_ || DK?.trekker(false)) &&
    in_ &&
    staat === 'lopen' &&
    !W &&
    !RG.aan &&
    !RC.aan &&
    !$('dialog[open]') &&
    (ZK?.toets('KeyB') || DK?.toets('KeyB') || BK?.toets('KeyE') || TS?.toets('KeyE')),
  lb: (in_) =>
    (in_ || DK?.toetsUit('KeyN')) &&
    in_ &&
    staat === 'lopen' &&
    !W &&
    !RG.aan &&
    !RC.aan &&
    !$('dialog[open]') &&
    (ZK?.toets('KeyN') || DK?.toets('KeyN') || BK?.toets('KeyQ') || TS?.toets('KeyQ') || wisselTrekker()),
});
let jaarloop; // alleen als het seizoen vanzelf wisselt
/** het gekozen seizoen; vanzelf begint met wat je nu ziet, of gaat verder waar je de vorige keer was */
function jaarkeuze(keuze, verder) {
  jaarloop = keuze === 'auto' ? new Jaarloop(verder, M?.jaar, (s) => bewaar.zet('jaarloop', s)) : null;
  jaarloop?.schrijf();
  M?.seizoen(jaarloop?.seizoen || keuze);
}
for (const r of document.querySelectorAll('[name=jaar]')) {
  r.checked = r.value === bewaar.lees('jaar', 'zomer');
  r.onchange = () => {
    bewaar.zet('jaar', r.value);
    jaarkeuze(r.value);
  };
}
let tijdstip, weer; // daglicht en neerslag
/** van wie zijn de panden, en kocht een ander tegelijk hetzelfde? */
let eigenaarNu = '{}';
function eigenaarBij() {
  if (!KA || !MU) return;
  const [ik, ...anderen] = SM.spelers,
    weg = ik && !sandbox ? KA.kijk(ik, anderen, performance.now()) : [],
    wie = sandbox ? {} : eigenaars(anderen),
    nu = JSON.stringify([
      ik?.id,
      SM.naam,
      Object.entries(wie).map(([id, p]) => [id, p.id, p.roepnaam, p.saldo.verbouwd?.[id]]),
    ]);
  for (const [id, p] of weg)
    melding(t('{0} kocht {1} net eerder. Je krijgt je geld terug.', wieIs(p.id), t(VASTGOED[id].naam)), 6000);
  if (weg.length) winkel?.ververs();
  if (nu === eigenaarNu && !weg.length) return;
  eigenaarNu = nu;
  MU.zetAnderen(wie);
  PB.zet(PR.panden, wie, SM.naam ? { roepnaam: SM.naam, kleur: ik?.kleur || KLEUREN[0][1] } : null);
}
const dagBij = () => KD && ($('#dagnaam').textContent = t(KD.week.naam));
bijTaal(dagBij);
for (const r of document.querySelectorAll('[name=weer]')) {
  r.checked = r.value === bewaar.lees('weer', 'droog');
  r.onchange = () => {
    bewaar.zet('weer', r.value);
    weer?.zet(r.value === 'regen');
  };
}
let weghulp = bewaar.lees('weghulp', true);
const hulpnaam = () => t(weghulp ? 'Rijhulp AAN' : 'Rijhulp UIT');
function toonHulp() {
  for (const b of document.querySelectorAll('.hulpknop')) {
    b.textContent = hulpnaam();
    b.setAttribute('aria-pressed', weghulp);
  }
}
/** met de H, in het menu of in het vak Besturing; geldt voor alles wat over de weg rijdt */
function wisselHulp() {
  bewaar.zet('weghulp', (weghulp = !weghulp));
  toonHulp();
  melding(hulpnaam(), 1600);
}
$('#weghulp').onclick = wisselHulp;
bijTaal(toonHulp);
// ---- taal ----
function taal(n) {
  zetTaal(n);
  bewaar.zet('taal', n);
  $('#taalknop').textContent = n === 'en' ? 'Nederlands' : 'English';
  $('#taalknop').lang = n === 'en' ? 'nl' : 'en';
  for (const r of document.querySelectorAll('[name=taal]')) r.checked = r.value === n;
  RL?.toon();
  rijhulp(W ? (W.samen && !BAL ? 'samen' : 'voetbal') : BK?.hangt ? 'balen' : R?.v?.soort);
}
$('#taalknop').onclick = () => taal(document.documentElement.lang === 'en' ? 'nl' : 'en');
for (const r of document.querySelectorAll('[name=taal]')) r.onchange = () => taal(r.value);
bijTaal(() => {
  $('#f_hulp').textContent = t(
    tik
      ? 'Links slepen beweegt de camera, rechts slepen kijkt rond.'
      : 'W A S D beweegt de camera, spatie en Shift gaan op en neer, slepen kijkt rond. Enter bewaart, P stopt.',
  );
});
// ---- snelheid meten ----
$('#meetknop').onclick = () => {
  $('#menu').close();
  ringStop();
  raceStop();
  if (R.v) R.klaar();
  RL.stop();
  if (KB.binnen) {
    kerkUit();
    kerkDeur(false);
  }
  huis()?.naarBuiten();
  body.classList.remove('kerk');
  S.stop();
  staat = 'meten';
  body.classList.add('meten');
  MT.begin();
};
$('#meetkopie').onclick = async () => {
  const k = $('#meetkopie');
  try {
    await navigator.clipboard.writeText($('#uitslag').textContent);
    k.textContent = t('Gekopieerd');
  } catch {
    getSelection().selectAllChildren($('#uitslag'));
  }
  setTimeout(() => (k.textContent = t('Kopieer uitslag')), 2200);
};
// ---- minikaart ----
const mk = $('#mini canvas').getContext('2d'),
  kb = $('#kaartbeeld');
function mini() {
  if (!kb.complete) return;
  const [x, y] = K.punt(S.x, -S.z),
    [b, h] = K.maat,
    s = R?.v ? (R.v.lucht ? 0.8 : 1.2) : 1.75;
  mk.fillStyle = '#d9e8c7';
  mk.fillRect(0, 0, 336, 336);
  mk.imageSmoothingQuality = 'high';
  if (M.buitenRand(S.x, S.z, 168 / s)) {
    M.buiten?.kaart(mk, S.x, S.z, s, 168);
    M.dek?.kaart(mk, S.x, S.z, s, 168);
  }
  mk.drawImage(kb, 168 - x * s, 168 - y * s, b * s, h * s);
  const plekje = (X, Z) => {
    const [a, c] = K.punt(X, -Z);
    return [168 + (a - x) * s, 168 + (c - y) * s];
  };
  BK?.mini(mk, plekje, 336);
  ZK?.mini(mk, plekje);
  DK?.mini(mk, plekje);
  BZ?.mini(mk, plekje);
  krant?.mini(mk, plekje);
  TX?.mini(mk, plekje);
  RV?.mini(mk, plekje);
  if (SM?.aan)
    for (const p of SM.spelers.slice(1)) {
      if (p.x === undefined || p.soort === 'weg') continue;
      // wie buiten het kaartje is, staat op de rand
      let dx = (p.x - S.x) * s,
        dy = (p.z - S.z) * s;
      const r = Math.max(1, Math.hypot(dx, dy) / 150);
      dx /= r;
      dy /= r;
      mk.beginPath();
      mk.arc(168 + dx, 168 + dy, 11, 0, 7);
      mk.fillStyle = p.kleur;
      mk.strokeStyle = '#fff';
      mk.lineWidth = 4;
      mk.fill();
      mk.stroke();
    }
  if (RC?.aan) {
    // het parcours en de tegenstanders
    const p = (q) => {
      const [a, b] = K.punt(q.x, -q.z);
      return [168 + (a - x) * s, 168 + (b - y) * s];
    };
    mk.beginPath();
    for (const q of RC.B.Q) mk.lineTo(...p(q));
    if (RC.B.rond) mk.closePath();
    mk.strokeStyle = '#e58a00';
    mk.lineWidth = 9;
    mk.lineJoin = 'round';
    mk.stroke();
    mk.fillStyle = '#c1121f';
    mk.strokeStyle = '#fff';
    mk.lineWidth = 4;
    for (const a of RC.L) {
      mk.beginPath();
      mk.arc(...p(a), 10, 0, 7);
      mk.stroke();
      mk.fill();
    }
  }
  mk.save();
  mk.translate(168, 168);
  mk.rotate(-S.kijk);
  mk.fillStyle = '#00518f2e';
  mk.beginPath();
  mk.moveTo(0, 0);
  mk.arc(0, 0, 120, -Math.PI / 2 - 0.56, -Math.PI / 2 + 0.56);
  mk.fill();
  mk.beginPath();
  mk.moveTo(0, -20);
  mk.lineTo(14, 15);
  mk.lineTo(0, 7);
  mk.lineTo(-14, 15);
  mk.closePath();
  mk.fillStyle = '#00518f';
  mk.strokeStyle = '#fff';
  mk.lineWidth = 5;
  mk.lineJoin = 'round';
  mk.stroke();
  mk.fill();
  mk.restore();
}
let nm = '',
  nmT = 0;
function straat(nu) {
  // binnen in een gebouw sta je in geen enkele straat
  const n =
    KB.binnen || huis()
      ? huis()?.naam || ''
      : (!R.v && PB?.bijBord(S.x, S.z)) || M.dek?.naam(S.x, S.z, S.h) || M.naam(S.x, S.z);
  if (n === nm || nu < nmT) return;
  nmT = nu + 700;
  nm = n;
  const e = $('#straat');
  e.classList.add('leeg');
  setTimeout(() => {
    if (nm) {
      e.firstElementChild.textContent = nm;
      e.classList.remove('leeg');
    }
  }, 230);
}
// ---- lus ----
let vorig = 0,
  mt = 0,
  gt = 0,
  rs = 0;
const route = (s) => {
  const r = P.route;
  let i = 0;
  while (i < r.length - 2) {
    const l = Math.hypot(r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]);
    if (s < l) break;
    s -= l;
    i++;
  }
  const a = r[i],
    b = r[i + 1],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    t = Math.min(1, s / l);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])];
};
function lus(nu) {
  requestAnimationFrame(lus);
  if (document.hidden || K.isOpen) {
    // ook op de kaart de controller uitlezen, anders kan B hem niet sluiten
    if (!document.hidden) PAD.lees();
    vorig = nu;
    return;
  }
  // Echte tijd, tot LANGSTE per beeld, dus ook op een trage computer geen slow motion. Na een lange
  // onderbreking, zoals een ander tabblad, springt er niets vooruit.
  const ruw = nu - vorig,
    dt = ruw > 1000 ? 0.05 : Math.max(0, Math.min(LANGSTE, ruw / 1000));
  vorig = nu;
  // ook hele trage beelden tellen mee, anders komt een zwakke computer nooit op een lichtere stand
  if (ruw < 1000) meet.voeg(ruw, nu);
  if (staat === 'begin') {
    PAD.lees();
    if (!rustig) rs = (rs + dt * 0.9) % 190;
    const [x, y, h] = route(62 + rs),
      [, , h2] = route(74 + rs);
    // ook hier rijdt het verkeer al, en het houdt rekening met de camera als met een voetganger
    if (V.klaar)
      V.tik(dt, { x, z: -y, vx: Math.sin(h) * 0.9, vz: -Math.cos(h) * 0.9, maat: [0.6, 0.6, 1.8] }, [], null);
    M.teken(
      x + Math.cos(h) * 1.3,
      1.72,
      -(y - Math.sin(h) * 1.3),
      -(h * 0.6 + h2 * 0.4) + Math.sin(nu * 0.00013) * 0.1,
      0.055,
      dt,
    );
    return;
  }
  if (staat === 'film') {
    PAD.lees();
    TR.tik(dt);
    if (nu > gt) {
      gt = nu + 30;
      werkGeluidBij();
    }
    return;
  }
  if (staat === 'meten') {
    V.tik(dt, null, [], null);
    melding(t('Even meten, {0}%', Math.round(MT.deel * 100)), 1500);
    if (MT.tik(dt, ruw)) {
      staat = 'lopen';
      body.classList.remove('meten');
      $('#uitslag').textContent = MT.uitslag(meet.automatisch);
      openVenster($('#meet'));
    }
    return;
  }
  pad = PAD.lees();
  S.pad = R.pad = $('dialog[open]') ? null : pad;
  if (F.aan) {
    // de wereld staat stil, alleen de camera beweegt
    F.tik(dt, R.duim, S.pad);
    for (const v of M.vloot) v.vorig.copy(v.nu);
    ik?.stil();
    V.zet();
    VB.zet();
    if (!F.bezig) F.teken();
    if (nu > mt) {
      mt = nu + 90;
      werkGeluidBij();
    }
    return;
  }
  ik?.weg();
  tijdstip?.tik(dt);
  const seizoen = tijdstip && jaarloop?.tik(dt, tijdstip.klok, RC.aan || RG.aan || RL.aan);
  if (seizoen) {
    M.seizoen(seizoen);
    melding(
      t(
        { lente: 'Het wordt lente', zomer: 'Het wordt zomer', herfst: 'Het wordt herfst', winter: 'Het wordt winter' }[
          seizoen
        ],
      ),
    );
  }
  if (PR && (R.v || S.fiets) && !RC.aan && !RG.aan && !RL.aan && !R.wacht && !$('dialog[open]')) {
    if (R.v?.variant === 'bakwagen' && EIGEN.klant && Math.hypot(R.v.x - WAGENBOUW.x, R.v.z - WAGENBOUW.z) > PROEFRIT)
      wagenTerug(t('Dat was de proefrit. De wagen gaat naar de klant.'));
    if (R.v && R.v.soort !== 'parachute' && !PR.mag(R.v.variant || R.v.soort) && !R.uit) R.stapUit();
    if (S.fiets && !PR.eigen('fiets')) fiets(false);
  }
  R.stil(dt);
  if (!S.fiets) EF?.tik(dt);
  leef(dt);
  if (!W && !KB.binnen && !huis()) voetbal(dt);
  for (const h of HZ) h.tik(dt);
  if (!KB.binnen && !huis()) OD?.tik(dt, S, magErin);
  CR?.tik(dt, R.v, S.x, S.z);
  if (R.v) schadeVoor(dt);
  GA?.tik(R.v);
  const p = W ? speelWedstrijd(dt) : R.v && R.tik(dt);
  ZK?.tik(dt);
  TRF?.tik(dt);
  const puls = $('#puls');
  puls.hidden = !(R.v?.soort === 'chinook' && PR?.puls && TRF?.vrij());
  if (!puls.hidden) {
    const tekst = (tik ? '' : 'Y · ') + t('Puls');
    if (puls.textContent !== tekst) puls.textContent = tekst;
    puls.disabled = TRF.wacht > 0;
  }
  DK?.tik(dt);
  BZ?.tik(dt);
  krant?.tik(dt);
  TX?.tik(dt);
  KD?.tik(dt);
  BB?.tik(KD?.week.dag);
  RV?.tik(dt);
  SD?.tik(dt, R.v, S.x, S.z);
  if (SM && SD) (SX ||= new Samenschade(SM, SD, () => R.v)).tik(dt, S.x, S.z);
  if (BL?.W.brandt) beursBrand(dt);
  if (SM && BL) (VU ||= new Samenblus(SM, BL)).tik(dt);
  if (SM && DK) (SDR ||= new Samendrones(SM, DK)).tik(dt);
  if (SM && ZK) (SZB ||= new Samenbos(SM, ZK)).tik(dt);
  keerOm();
  ringBij(dt);
  RO?.tik(dt);
  SM?.tik(dt);
  SV?.tikspel?.tik(dt);
  raceBij(dt);
  RL.tik(dt, R.v?.soort === 'heli' ? R.v : null);
  BK.beweeg(dt);
  VK.bij(BK);
  AK.bij(BK);
  if (SM) AK.samen(dt, SM);
  LK?.tik(dt);
  GS.tik(dt);
  balenGeld();
  if (!sandbox && nu > mt && BK.EK.klaar) PR?.erf(BK.EK.E.gedaan);
  if (p) M.teken(p.x, p.y, p.z, p.kijk, p.hoogte, dt, p.o);
  else if (OS.open) {
    kerkBij(dt);
    const q = KB.opBank();
    M.teken(q.x, q.y, q.z, q.kijk, q.hoogte, dt);
  } else if (KD?.zit) {
    const q = KD.opStoel();
    M.teken(q.x, q.y, q.z, S.kijk, S.hoogte, dt);
  } else if (huis()?.zit) {
    const q = huis().K.opStoel();
    M.teken(q.x, q.y, q.z, S.kijk, S.hoogte, dt);
  } else {
    if (S.fiets && RC?.aan && RZ.kind)
      fietsStap(S, overDeWeg({ x: S.x, z: S.z, kijk: S.koers, v: S.vaart }, RC, kindGas()), dt);
    else {
      const { x, z } = S;
      if (TRF?.hp === 0) S.stop();
      else S.tik(dt);
      if (!sandbox && !S.fiets && !R.v) PR?.loop(Math.hypot(S.x - x, S.z - z));
    }
    S.h = huis()?.h ?? (M.ophoging?.(S.x, S.z, S.h) || 0);
    kerkBij(dt);
    const c = Math.cos(S.kijk),
      s = Math.sin(S.kijk),
      f = S.fiets ? EF?.tik(dt, S, (...a) => R.R.ruimte(...a)) : achterMij(dt);
    if (f && S.fiets) M.eigen = EF;
    if (f) M.teken(f.x, f.y, f.z, f.kijk, f.hoogte, dt, f.o);
    else M.teken(S.x + c * S.dx, S.oog + S.dy + S.h, S.z - s * S.dx, S.kijk, S.hoogte, dt, huis()?.beeldhoek);
  }
  helmBij(dt);
  dorp?.tik(dt, !!W || KB.binnen || !!huis() || RC.aan || RG.aan || RL.aan || R.wacht || !!R.v?.lucht);
  if (nu > gt) {
    // toerentallen lopen vloeiender mee als het geluid vaker wordt bijgesteld dan de meters
    gt = nu + (R.v ? 30 : 90);
    werkGeluidBij();
  }
  if (nu > mt) {
    mt = nu + 90;
    if (R.v) {
      $('#m_snel').textContent = Math.round(R.v.snelheid * 3.6);
      if (R.v.soort === 'auto') {
        $('#m_turbo').style.setProperty('--turbo', R.v.turbo.toFixed(3));
        $('#m_turbo').classList.toggle('aan', R.v.turboAan);
        TS.bij();
      }
      if (R.v.lucht) $('#m_hoog').textContent = Math.max(0, Math.round(R.v.pos.y));
      if (R.v.soort === 'parachute') springKnop();
    }
    mini();
    straat(nu);
    SB?.bij();
    MI?.tik();
  }
}
/** verkeer en dieren weten waar jij bent, en wat er geparkeerd staat */
/** het weiland van de boerderij; lukt het beeld niet, dan blijft het gewoon gras */
function landAan() {
  const land = new Land();
  land.halverwege();
  const beelden = new Map();
  new Hooilanden(M, [land, ...HOOILANDEN.map(hooiland)], (l) => {
    LB = beelden.get(l);
    LB.sprieten();
    BK.naarLand(l);
  });
  for (const l of M.weilanden.lijst) {
    const beeld = new Landbeeld(M, l);
    beelden.set(l, beeld);
    M.leven.push(beeld);
  }
  LB = beelden.get(land);
  LB.sprieten();
  new Dorpswegje(M);
  new Erfvloer(M);
}
function leef(dt) {
  M.weilanden?.kies(R.v?.x ?? S.x, R.v?.z ?? S.z);
  LB?.tik();
  if (!V.klaar) return;
  const v = R.v,
    vliegt = v?.lucht && !v.staat,
    k = v ? v.kijk : S.kijk,
    vaart = v && !v.lucht ? v.v : 0,
    maat = (q) =>
      q.maten || { auto: [4.5, 2, 1.3], f35: [15.6, 10.7, 4.4], chinook: [15.5, 3.8, 5.7] }[q.soort] || [9, 3, 3],
    stil = M.vloot
      .filter((q) => q !== v && q.g.visible && q.staat !== false)
      .map((q) => ({ x: q.x, z: q.z, maat: maat(q), h: q.lucht ? 0 : q.h }))
      .concat(SM?.aan ? SM.gasten.hindernissen() : [])
      .concat(SX?.W.hindernissen() || [])
      .concat(BK.klaar ? BK.B.hindernis() : []);
  V.tik(
    dt,
    vliegt || (!v && huis()?.trein)
      ? null
      : v
        ? {
            x: v.x,
            z: v.z,
            vx: -Math.sin(k) * vaart,
            vz: -Math.cos(k) * vaart,
            maat: maat(v),
            h: v.h,
            kijk: k,
            sirene: v.sirene,
          }
        : { x: S.x, z: S.z, vx: S.vx, vz: S.vz, maat: S.fiets ? [1.8, 0.7, 1.7] : [0.6, 0.6, 1.8], h: S.h },
    stil,
    vliegt ? v.pos : v ? null : M.cam.position,
  );
}
/** robots spelen mee zoals een andere speler; window.__robots zegt in een test hoeveel */
async function robotsAan() {
  const { wegen } = await laadWegen(M);
  R.wegen ||= wegen;
  RO = new Robots({
    M,
    V,
    SM,
    bewaar,
    sandbox,
    plekken: P.plekken,
    wegen,
    op: {
      wegen: () => R.wegen,
      banen: () => RACE.weg.banen,
      jij: () => ({ geld: PR.geld, voertuigen: PR.staat.voertuigen, x: R.v?.x ?? S.x, z: R.v?.z ?? S.z }),
      vrij: () =>
        staat === 'lopen' &&
        !SV?.tikspel?.actief &&
        !W &&
        !F.aan &&
        !R.wacht &&
        !R.v?.lucht &&
        !KB.binnen &&
        !huis() &&
        !RC.aan &&
        !RG.aan &&
        !RL.aan &&
        !dorp?.rit &&
        !BK.trekker &&
        !$('dialog[open]'),
    },
  });
  if (Number.isInteger(window.__robots)) RO.aantal = window.__robots;
  SV.robots = RO;
}
(async () => {
  taal(new URLSearchParams(location.search).get('taal') || bewaar.lees('taal', 'nl'));
  if (!document.createElement('canvas').getContext('webgl2'))
    return fout(
      t('Je browser kan geen WebGL 2 tonen. Probeer een recente versie van Chrome, Edge, Firefox of Safari.'),
    );
  try {
    const h = location.hash.slice(1).split(',').map(Number),
      eigen = h.length === 3 && h.every(isFinite) ? { x: h[0], y: h[1], k: h[2] } : null;
    M = new Motor(doek, 'data/', { werkers: tik ? 2 : 3, klein: tik });
    M.opVoortgang = (f) => {
      const q = Math.round(f * 100);
      $('#laad').style.width = q + '%';
      $('.laadlijn').setAttribute('aria-valuenow', q);
      if (staat === 'laden') $('#looptekst').textContent = t('Het dorp laden, {0}%', q);
    };
    doek.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      meet.mislukt();
      document.exitPointerLock?.();
      staat = 'fout';
      $('#begin').hidden = false;
      $('#spel').hidden = true;
      fout(
        t(
          'De grafische kaart is gestopt met tekenen. Laad de pagina opnieuw, of kies daarna een lichtere beeldkwaliteit.',
        ),
      );
    });
    P = await M.L.json('plekken.json');
    plek = eigen || P.plekken[0];
    await M.laadBasis([plek.x, -plek.y]);
    kb.src = M.L.url('kaart.webp');
    S = new Speler((x, z, h) => M.vast(x, z, h), doek);
    menu.speler(S);
    S.opStap = () => G.stap(KB.binnen || huis() ? 2 : V.grond(S.x, S.z, S.h));
    S.opHinder = (x, z) => !S.zaal && M.hinder(x, z, S);
    const jo = $('#joy');
    S.opJoy = (x, y, dx, dy, ren) => {
      // in een voertuig en in de fotostand valt er niets te rennen
      jo.classList.toggle('ren', !!ren && !R.v && !F.aan);
      if (x === undefined) {
        jo.classList.remove('aan');
        return;
      }
      jo.classList.add('aan');
      jo.style.left = x + 'px';
      jo.style.top = y + 'px';
      jo.firstElementChild.style.translate = `${dx * 33}px ${dy * 33}px`;
    };
    R = new Rit({ M, S, kaart: kb, naam: (x, z) => M.dek?.naam(x, z, S.h) || M.naam(x, z) });
    PR = new Progressie({ bewaar, sandbox, beloonKlus: (...a) => winkel?.beloon(...a) });
    garderobe();
    try {
      winkel = new Winkel(PR, openVenster, melding, () => MI?.menu());
    } catch (e) {
      console.warn('Winkel niet geladen', e);
    }
    try {
      GA = new Garagebezoek(M, {
        PR,
        CO,
        knop: $('#k_garage'),
        vak: $('#m_heelvak'),
        open: openVenster,
        melding,
        vrij: () => staat === 'lopen' && !R.wacht && !F.aan && !RL.aan && !RC.aan && !RG.aan && !W,
        heel(v) {
          SD.S.heel(v);
          SD.deuk(v);
          v.gemeld = 0;
        },
        klank() {
          // een moersleutel; geluid kan uit staan
          if (G.c) for (let i = 0; i < 4; i++) G.tikje(1500 + 300 * (i % 2), 0.6, 0.09, 5, G.uit, i * 0.16);
        },
      });
      $('#k_garage').onclick = () => {
        GA.doe();
        if (!$('dialog[open]')) doek.focus();
      };
    } catch (e) {
      console.warn('Garage niet geladen', e);
    }
    CR = new Crash({
      PR,
      CO,
      bouwen: () => (MI.volg('wagen'), MI.begin('wagen')),
      get SD() {
        return SD;
      },
      open: openVenster,
      vrij: () => staat === 'lopen' && !$('dialog[open]'),
      klaar: () => doek.focus(),
      winkel: (soort) => winkel?.toon(soort),
      klap(v) {
        G.stoot(1, v.lucht);
        PAD.tril(1, 600);
      },
      eruit(v) {
        RL.stop();
        ringStop();
        // je passagier komt er ook heel uit, maar deze rit is voorbij
        if (TX?.auto === v) TX.stop();
        if (RV?.v === v) RV.stop();
        if (v.lucht && !v.staat) v.neerzetten(...M.naarLand(v.x, v.z, 24), v.kijk);
        if (!v.lucht) v.v = v.vz = v.draai = 0;
        v.doel = null;
        R.klaar();
        // schuin ervoor, met je gezicht naar de rook en de deuken
        const opzij = v.voet[0] + 3.5,
          voor = v.voet[1] * 0.8,
          si = Math.sin(v.kijk),
          co = Math.cos(v.kijk),
          [x, z] = R.loopplek(v.x - co * opzij - si * voor, v.z + si * opzij - co * voor);
        S.zet(x, z, Math.atan2(x - v.x, z - v.z));
        S.stop();
        $('#melding').classList.remove('aan');
        winkel?.ververs();
      },
    });
    try {
      PB = new Pandbeeld(M);
      M.leven.push(PB);
      PB.zet(PR.panden);
      KA = new Kadaster((id) => PR.draaiTerug(id));
      MU = new Munda(PR, openVenster, {
        gekocht: () => winkel?.ververs(),
        veranderd: () => PB.zet(PR.panden),
        naar: (id) => dorp?.naar(plekBij(id)),
        kocht: (id) => SM?.aan && !sandbox && KA.gekocht(id, SM.gasten.G.keys(), performance.now()),
      });
      BB = new Bankbode(PR, {
        melding,
        gekocht: () => winkel?.ververs(),
        veranderd: () => PB.zet(PR.panden),
        open: openVenster,
        opnieuw() {
          CO.wis();
          location.reload();
        },
      });
    } catch (e) {
      console.warn('Munda of industrie niet geladen', e);
    }
    const trekkerVorm = bewaar.lees('trekker', 'groot');
    R.vorm = trekkerVrij(trekkerVorm, PR) ? trekkerVorm : 'groot';
    BK = new Balenklus({ M, R, S, G, bewaar, tik, melding, hulp: rijhulp, pad: () => pad, overgestapt });
    AK = new Akkerklus({
      M,
      R,
      S,
      G,
      bewaar,
      tik,
      melding,
      hulp: rijhulp,
      pad: () => pad,
      verdien: (sterren) => (sandbox ? 0 : PR?.akker(sterren)),
    });
    VK = new Voerklus({
      M,
      R,
      S,
      G,
      tik,
      melding,
      hulp: rijhulp,
      pad: () => pad,
      verdien: (sterren) => (sandbox ? 0 : PR?.voer(sterren)),
    });
    GS = new Grotestalbezoek(M, {
      melding,
      loei: (x, z) => G.loei(x, z),
      jij: () => (R.v?.pos?.y > 4 ? null : R.v || S),
      anderen: () => (SM?.aan ? SM.gasten.klank : []).filter((g) => g.y < 4).map((g) => ({ ...g, snelheid: g.v })),
    });
    TS = new TempoScherm({
      M,
      R,
      tik,
      bewaar,
      melding,
      mag: () => staat === 'lopen' && R.v?.soort === 'auto' && !R.uit && !RC?.aan && !F?.aan && !$('dialog[open]'),
      terug: () => doek.focus(),
    });
    V = new Leven(M);
    menu.verkeer(V);
    VB = new Voetbal(M, {
      schop: (k) => G.schop(k),
      stuit: (k, paal) => G.balstuit(k, paal),
      doelpunt(n) {
        G.doelpunt();
        PAD.tril(0.6, 300);
        melding(n === 1 ? t('Doelpunt!') : t('Doelpunt! Dat is nummer {0}.', n), 2600);
      },
      binnen: () =>
        melding(
          t(
            pad
              ? 'Loop tegen de bal om te dribbelen. Houd A vast en laat los om te schieten. Met Voetbal bovenin begin je een wedstrijd.'
              : tik
                ? 'Loop tegen de bal om te dribbelen. Houd de balknop vast en laat los om te schieten. Met Voetbal bovenin begin je een wedstrijd.'
                : 'Loop tegen de bal om te dribbelen. Houd spatie vast en laat los om te schieten. Met V begin je een wedstrijd.',
          ),
          6500,
        ),
    });
    RG = new Ringen(
      {
        tel: (n) => roep(n || t('Begin!'), 800),
        raak(punten, reeks) {
          G.ring(reeks);
          PAD.tril(0.3, 120);
        },
        mis() {
          G.ringMis();
          roep(t('Gemist'), 700);
        },
        klaar(uitslag) {
          RS.eind();
          if (uitslag.samen) {
            SM.race.binnen(uitslag.duur, uitslag.punten);
            uitslag.wie = raceRijen;
          }
          uitslag.geld = sandbox ? 0 : PR?.ringen(uitslag.n, uitslag.sterren, uitslag.samen);
          RS.uitslag(uitslag);
        },
      },
      new RingBeeld(M),
    );
    RS = new RingScherm({
      levels: LEVELS,
      bewaar,
      open: openVenster,
      kies: ringBegin,
      stop: ringStop,
      kamer: metMensen,
    });
    const seinen = {
      tel(n) {
        roep(n || t('Start!'), 800);
        G.raceTel(n);
      },
      ronde(n, s) {
        roep(n === RC.ronden ? t('Laatste ronde') : t('Ronde {0}', n), 1400);
        melding(t('Rondetijd {0}', raceTijd(s)), 2600);
        G.ring(4);
      },
      plaats(n, oud) {
        if (n < oud) roep(plaatsNaam(n), 900);
      },
      verkeerd: () => roep(t('Verkeerde kant op!'), 1600),
      terug(p) {
        waas();
        if (RC.lucht) R.v.inLucht(p);
        else if (R.v) R.v.neerzetten(p.x, p.z, p.kijk, p.y);
        else S.zet(p.x, p.z, p.kijk, p.y);
        if (R.v) R.R.begin(R.v);
        M.belVers = true;
      },
      duw(v, opzij, klap) {
        if (!R.v) {
          S.vaart += v;
          S.kijk -= opzij * 0.04;
          return;
        }
        // de raceauto veert mee, zie raceauto.js
        if (R.v.wat?.soepel) {
          R.v.duwV += v;
          R.v.opzij += opzij;
        } else {
          R.v.v += v;
          R.v.vz += opzij;
        }
        if (klap) R.opStoot(klap * 0.6, R.v);
      },
      ring(goed, straf) {
        goed ? G.ring(4) : G.ringMis();
        if (!goed) roep(t('Gemist: {0} seconden erbij', straf), 1300);
      },
      klaar(uitslag) {
        raceOp();
        if (uitslag.samen) {
          SM.race.binnen(uitslag.tijd);
          uitslag.wie = raceRijen;
        }
        // van robots win je hetzelfde als van de tegenstanders van de computer
        uitslag.geld = sandbox ? 0 : PR?.race(uitslag.n, uitslag.plaats, uitslag.samen && metMensen());
        RZ.uitslag(uitslag);
        if (uitslag.plaats <= 3) G.doelpunt();
      },
    };
    const RB = new RaceBeeld(M);
    RACE.weg = new Race(seinen, (x, z) => M.vast(x, z), RB, {
      dek: () => M.dek,
      verkeer: () => (V.klaar && V.aan ? V.snelweg.A.filter((a) => a.b === 1 && a.x !== undefined) : []),
    });
    RACE.lucht = new Luchtrace(seinen, (x, z) => M.hoogte(x, z), RB, new RingBeeld(M));
    RC = RACE.weg;
    RZ = new RaceScherm({
      banen: RACES,
      bewaar,
      open: openVenster,
      kies: raceBegin,
      heeft: (soort) => !PR || PR.mag(soort),
      shop: bezit,
      stop: raceStop,
      kamer: inKamer,
      tik,
    });
    $('#un_ja').onclick = () => uitnodiging(true);
    $('#un_nee').onclick = () => uitnodiging(false);
    F = new Foto({ M, S });
    OS = new OrgelScherm(
      $('#orgel'),
      {
        aan: (id, n, registers) => G.orgelAan(id, frequentie(n), registers),
        uit: (id) => G.orgelUit(id),
        stil: () => G.orgelStil(),
        klaar: orgelStop,
      },
      bewaar,
    );
    MT = new Meting(M);
    RL = new Rondleiding($('#gids'), {
      vlieg,
      spring: (h) => spring(P.plekken.find((p) => p.naam === h.plek)),
      opEind(soort, heel) {
        const zelf = soort === 'vlucht';
        if (soort === 'vlucht' && R.v?.soort === 'heli') {
          R.v.doel = null;
          if (heel && zelf) rijhulp('heli');
        }
        if (heel) melding(t(zelf ? 'Dat was de rondvlucht. Je vliegt nu zelf.' : 'Dat was de rondleiding.'), 4200);
      },
    });
    // de test zoekt met window.__samen op een eigen server
    const chat = new Groepschat(() => SM, wieIs, openVenster);
    SM = new Samenspel(
      M,
      $('#bordjes'),
      () => ({
        M,
        S,
        R,
        weg: !!W || KB.binnen || !!huis() || staat !== 'lopen',
        toet: performance.now() < toetTot,
        saldo: {
          naam: SM?.naam,
          tikt: SM?.tikt,
          puls: PR.puls,
          hp: TRF?.hp,
          geld: sandbox ? 0 : PR.geld,
          sandbox,
          stoel: HZ[0]?.zit ? (HZ[0].K.fase === 'slok' ? 2 : HZ[0].K.fase === 'hap' ? 3 : 1) : 0,
          bezit: PR.staat.vastgoed,
          nieuws: NIEUWS.deel(),
          verbouwd: PR.staat.verbouwd,
          kleren: naarRij(KG.aan),
        },
      }),
      {
        erbij(id) {
          if (SM.id === 0 && TRF?.lijst.length && !RO?.is(id)) SM.lijn.stuurSporen(id, TRF.lijst);
          // je eigen robots horen er vanaf het begin bij
          if (!RO?.is(id)) melding(t('{0} doet mee', wieIs(id)), 2600);
          volgMaker();
        },
        eraf(id) {
          BK.ploeg?.weg(id);
          BK.hooi?.weg(id);
          SX?.eraf(id);
          VU?.eraf(id);
          SZB?.eraf(id);
          SDR?.eraf(id);
          AK?.eraf(id);
          if (!RO?.is(id)) melding(t('{0} is weg', wieIs(id)), 2600);
        },
        plaats: () => RO?.plaats(),
        eind(reden) {
          SX?.leeg();
          VU?.leeg();
          SZB?.leeg();
          SDR?.leeg();
          SV.eind(reden);
          if (!SV.d.open) melding($('#sm_fout').textContent, 5000);
        },
        anders() {
          SV.bij();
          SB?.bij();
          eigenaarBij();
          HZ[0]?.beeld?.visite(HZ[0].zit ? SM.spelers.filter((p) => p.id !== SM.id && p.saldo?.stoel) : []);
          chat.bij();
          autoKleur();
        },
        chat(id, tekst) {
          chat.ontvang(id, tekst);
          // wat een robot zegt, staat ook even in beeld
          if (RO?.is(id) && !$('dialog[open]')) melding(wieIs(id) + ': ' + tekst, 4200);
        },
        bal: balHoor,
        balen: (id, b) => BK.ploeg?.hoor(id, b),
        land: (id, b) => BK.hooi?.hoor(id, b),
        haksel: (id, b) => BK.hooi?.hoorHaksel(id, b),
        vuur: (id, b) => VU?.hoor(id, b),
        bos: (id, b) => SZB?.hoor(id, b),
        drones: (id, b) => SDR?.hoor(id, b),
        akker: (id, b) => AK?.hoor(id, b),
        treffer: (id, b) => TRF?.hoor(id, b),
        sporen: (L) => TRF?.onthoud(L),
        schade: (id, b) => SX?.hoor(id, b),
        hart() {
          RO?.hart();
          BK.ploeg?.stuur();
          BK.hooi?.stuur();
          AK?.stuur();
        },
        race: {
          nodig: nodigUit,
          af(reden) {
            raceStop();
            ringStop();
            if (BAL) wedstrijdStop();
            melding(
              reden === 'niemand'
                ? t('Niemand doet mee. Je kunt het wel alleen spelen.')
                : reden === 'telaat'
                  ? t('Het laden duurde te lang. Ze zijn al begonnen.')
                  : t('Het gaat niet door.'),
              4500,
            );
          },
        },
      },
      window.__samen,
    );
    SB = new Saldobalk({
      open: samen,
      spelers: () =>
        SM.aan ? SM.spelers : [{ id: 0, naam: KLEUREN[0][0], kleur: KLEUREN[0][1], saldo: { geld: PR.geld, sandbox } }],
    });
    BK.lijn = { SM, melding, verstopt: () => !!W || KB.binnen || !!huis() || RC.aan };
    SV = new SamenScherm({
      bewaar,
      spel: SM,
      open: openVenster,
      afst: (p) => K.afstand({ x: p.x, y: -p.z }),
      naar: naarSpeler,
      binnen() {
        chat.bij();
        autoKleur();
        if (staat !== 'begin') return;
        SM.volg = SM.id > 0;
        if (SM.volg) SV.d.close();
        begin(plek, false);
        volgMaker();
      },
    });
    SV.tikspel = new Tikscherm(SV, wieIs);
    eigenaarBij();
    SM.gasten.vrij = () => RC.aan || RG.aan;
    if (PR)
      BZ = new Bezorgklus(M, S, G, {
        melding,
        gevolgd: () => MI?.volgt === 'bezorger' && staat === 'lopen',
        vrij: () => !R.v && !R.wacht && !F.aan && !RL.aan && !W && !KB.binnen && !huis(),
        voertuig: () => !!R.v || S.fiets,
        naar: (p) => dorp?.naar({ x: p.x, y: -p.z, k: -p.kijk / graad, naam: p.naam, recht: true }),
        staat: PR.staat.bezorger,
        betaal() {
          const geld = PR.pakje();
          winkel?.ververs();
          return geld;
        },
      });
    if (PR)
      krant = new Krantklus(M, S, G, {
        kas: PR,
        melding,
        gevolgd: () => MI?.volgt === 'vierklank' && staat === 'lopen',
        vrij: () => !R.v && !R.wacht && !F.aan && !RL.aan && !W && !KB.binnen && !huis() && !$('dialog[open]'),
        voertuig: () => !!R.v,
        fiets: () => EF,
        naar: (p) => dorp?.naar({ x: p.x, y: -p.z, k: -p.kijk / graad, naam: p.naam, recht: true }),
        ververs: () => winkel?.ververs(),
      });
    TX = new Taxiklus(M, S, G, {
      melding,
      gevolgd: () => MI?.volgt === 'taxi' && staat === 'lopen',
      wagen: () => (R.v?.variant === 'taxi' && !R.uit ? R.v : null),
      wegen: () => laadWegen(M).then((w) => w.wegen),
      instappen: () => stapIn('auto', 'taxi'),
      betaal(euro) {
        const geld = PR?.taxi(euro);
        winkel?.ververs();
        return geld;
      },
    });
    const gids = new Verteller($('#verteller'), { bewaar, geluid: () => G.aan, zacht: (aan) => G.zacht(aan) });
    RV = new Rondklus(M, S, G, {
      melding,
      gevolgd: () => MI?.volgt === 'rondvlucht' && staat === 'lopen',
      heli: () => (R.v?.soort === 'heli' ? R.v : null),
      instappen: () => stapIn('heli'),
      stand: () => bewaar.lees('rondvlucht', 0),
      bewaar: (n) => bewaar.zet('rondvlucht', n),
      betaal(euro) {
        const geld = PR?.taxi(euro, 'helikopter');
        winkel?.ververs();
        return geld;
      },
      verteller: gids,
    });
    KD = new Kerkdienst({
      bewaar,
      kas: PR,
      gids,
      G,
      S,
      melding,
      klok: () => tijdstip.klok,
      dag: dagBij,
      stil: () => $('#melding').classList.remove('aan'),
      binnen: () => KB.binnen,
      rustig: () => staat === 'lopen' && !OS.open,
      mensen: async () => new Kerkgangers(M, kerkBeeld, await laadModel(M.L, 'speler'), tik ? 46 : 74),
      missies: () => MI,
      ververs: () => winkel?.ververs(),
      balk: $('#collecte'),
      knop: $('#k_dienst'),
    });
    const werk = new Missiewerk({
      M,
      R,
      S,
      BK,
      PR,
      tik,
      pad: () => pad,
      volgt: () => MI?.volgt,
      melding,
      waas,
      stapIn,
      bezit,
      rijd,
      dorp: () => dorp,
      // binnen in een gebouw moet je eerst naar buiten
      vrij: () => !R.wacht && !kerkEerst(),
      afstappen: () => S.fiets && fiets(false),
      stopTocht: () => RL.stop(),
      race: racen,
      ringen: ringspel,
      trein: () => machinist()?.kiezen(),
      munda: () => MU?.toon(),
      VK,
      AK,
      loonwerk: () => LK.menu(),
      LK: () => LK,
      BL: () => BL,
      ZK: () => ZK,
      DK: () => DK,
      BZ: () => BZ,
      krant: () => krant,
      TX: () => TX,
      RV: () => RV,
      KD: () => KD,
      wagenbouw,
      bakker,
      bloemist,
      snackbar,
      kapper,
      boekwinkel,
      slagerswinkel,
      eethuis,
      kledingwinkel,
      drogist,
      pannenkoek,
      bibliotheek,
      tankstation,
      fietsenmaker,
      dierenarts,
      koeienerf,
      melkstal,
      schuur,
      ijssalon,
      supermarkt,
    });
    MI = new Missies({
      kas: PR,
      open: openVenster,
      bewaar,
      bezit,
      begin: (id) => werk.begin(id).catch((e) => console.error(e)),
      stap(id) {
        if (staat !== 'lopen' || W || KB.binnen) return null;
        const h = huis();
        if (h instanceof Wagenbouwbezoek) return id === 'wagen' ? h.stap() : null;
        if (h instanceof Supermarktbezoek) return id === 'boodschappen' ? h.stap() : null;
        if (h instanceof Bakkerbezoek) return id === 'bakker' ? h.stap() : null;
        if (h instanceof Bloemistbezoek) return id === 'bloemist' ? h.stap() : null;
        if (h instanceof Biebbezoek) return id === 'bibliotheek' ? h.stap() : null;
        if (h instanceof Tankbezoek) return id === 'tankstation' ? h.stap() : null;
        if (h instanceof Fietsbezoek) return id === 'fietsenmaker' ? h.stap() : null;
        if (h instanceof Stalbezoek) return id === 'melken' ? h.stap() : null;
        if (h instanceof Schuurbezoek) return id === 'uitmesten' || id === 'koeien' ? h.stap(id) : null;
        if (h instanceof Dierenbezoek) return id === 'dierenarts' ? h.stap() : null;
        if (h instanceof IJsbezoek) return id === 'ijssalon' ? h.stap() : null;
        if (h instanceof Panbezoek) return id === 'pannenkoek' ? h.stap() : null;
        if (h instanceof Drogistbezoek) return id === 'drogist' ? h.stap() : null;
        if (h instanceof Kledingbezoek) return id === 'kledingwinkel' ? h.stap() : null;
        if (h instanceof Eetbezoek) return id === 'eethuis' ? h.stap() : null;
        if (h instanceof Slagersbezoek) return id === 'slagerswinkel' ? h.stap() : null;
        if (h instanceof Boekbezoek) return id === 'boekwinkel' ? h.stap() : null;
        if (h instanceof Kapperbezoek) return id === 'kapper' ? h.stap() : null;
        if (h instanceof Snackbarbezoek) return id === 'snackbar' ? h.stap() : null;
        // in de slagerij wijst het kaartje je van machine naar machine
        return h ? (id === 'werk' && h.missie?.()) || null : bijDeur(id, werk.stap(id), R.v || S, !!R.v);
      },
      hier: () => ({ x: R.v?.x ?? S.x, z: R.v?.z ?? S.z, kijk: R.v ? M.kijk : S.kijk }),
    });
    LK = new Loonklus({
      M,
      BK,
      VK,
      AK,
      PR,
      bewaar,
      melding,
      open: openVenster,
      beeld: (soort) => missieTeken(['ploeg', 'kopeg', 'zaaier'].includes(soort) ? 'akker' : soort),
      volg: () => MI.volg('loonwerk'),
      mag: () => bezit('trekker'),
      begin: (soort, veld) => werk.begin(soort, veld).catch((e) => console.error(e)),
      stap: (soort, veld) => werk.stap(soort, veld),
    });
    TB = new Taakbalk({
      doe: {
        k_missies: missies,
        k_munda: () => kanVenster() && MU?.toon(),
        k_shop: () => kanVenster() && winkel?.toon(),
        k_werk: () => kanVenster() && dorp?.loket(),
        k_race: racen,
        k_ringen: ringspel,
        k_voetbal: () => wedstrijd(),
        k_spoor: () => kanVenster() && !R.wacht && machinist()?.kiezen(),
        k_gebouwen: gebouwen,
        k_gids: () => (RL.aan ? RL.stop() : rondleiding('lopend')),
      },
      uit: () => (S.fiets ? fiets(false) : R.v && rijd(R.v.variant || R.v.soort)),
      open: () => S.stop(),
    });
    if (sandbox) $('#k_shop').hidden = true;
    try {
      dorp = new Dorp({
        M,
        S,
        R,
        PR,
        SM,
        chat,
        open: openVenster,
        melding,
        rijd,
        bouwen: () => (MI.volg('wagen'), MI.begin('wagen')),
        dicht: () => EIGEN.opbouw === 'kast' && !EIGEN.klant,
        spring,
        shop: () => winkel?.toon(),
        plekken: P.plekken,
        ververs: () => winkel?.ververs(),
        slagerij: () => HZ.find((h) => h instanceof Slagerijbezoek),
        fiets,
        samen,
      });
    } catch (e) {
      for (const id of ['#k_werk', '#k_gebouwen']) $(id).hidden = true;
      console.warn('Dorp niet geladen', e);
    }
    $('#sm_chat').onclick = () => {
      SV.d.close();
      chat.knop.click();
    };
    TR = new Trailer(
      $('#film'),
      { M, R, V, route: P.route },
      {
        opEind() {
          staat = 'begin';
          G.zet(false);
          $('#begin').hidden = false;
          $('#b_film').focus();
        },
        stroom: () => G.stroom(),
      },
    );
    S.opKijk = (dk, dh) => {
      if (F.aan) {
        F.draai(dk, dh);
        return true;
      }
      if (W || OS.open || (RC?.aan && RZ.kind)) return true;
      if (!R.v) return false;
      R.R.draai(dk, dh);
      return true;
    };
    R.opZelf = () => melding(t('Je vliegt nu zelf. Kies Volgende om de rondvlucht te hervatten.'), 5200);
    R.opStoot = (k, v, om) => {
      G.stoot(k, v.lucht);
      PAD.tril(k);
      if (!om && v === R.v) SD.S.klap(v, k);
      if (!om && v === R.v && k > FLINK) beursSchade(bedrijfBij(v.x, v.z), BOTSING);
      if (!om && v === R.v) TX?.klap(k);
      if (!om && v === R.v) RV?.klap(k);
    };
    R.opSchakel = () => G.schakel();
    R.opAuto = (a) => {
      VL = new Vlam(a);
      BR = new Bandenrook(a);
      a.opTurbo = () => G.turbo();
    };
    R.opEffect = (wat, v) => {
      G[wat](Math.hypot(v.x - M.cam.position.x, v.z - M.cam.position.z, v.pos.y - M.cam.position.y));
      if (v === R.v) PAD.tril(wat === 'flare' ? 0.3 : 0.9, wat === 'flare' ? 90 : 420);
    };
    R.opUit = (v) => {
      CO.onthoud(v, true);
      if (RL.soort === 'vlucht' && v.soort === 'heli') RL.stop();
      toeter(false);
      toonRit();
      waas();
      M.belVers = true;
    };
    R.opGeland = () => {
      if (R.uit) R.klaar();
      else
        melding(
          t({ zacht: 'Zacht geland, netjes!', hard: 'Dat was een harde landing' }[R.v.landing] || 'Geland'),
          R.v.landing ? 2600 : 1500,
        );
    };
    jaarkeuze(bewaar.lees('jaar', 'zomer'), bewaar.lees('jaarloop', null));
    SD = new Schadebeeld(M);
    new Neerslag(M);
    weer = new Regen(M, G);
    weer.zet(bewaar.lees('weer', 'droog') === 'regen', true);
    M.G.plaatjes(M.R, tik ? 128 : 224, tik ? 72 : 112);
    tijdstip = new Dagkeuze(M, bewaar);
    meet.begin();
    addEventListener('resize', maat);
    S.zet(plek.x, -plek.y, -plek.k * graad);
    staat = 'begin';
    vorig = performance.now();
    requestAnimationFrame(lus);
    $('#begin').classList.add('klaar');
    bijTaal(() => ($('#looptekst').textContent = t(eigen ? 'Ga naar deze plek' : 'Begin met lopen')));
    const b = $('#loop');
    b.disabled = false;
    b.onclick = (e) => begin(plek, e.detail > 0);
    $('#anders').hidden = false;
    const modus = $('#modusknop');
    modus.disabled = false;
    bijTaal(() => {
      modus.textContent = t(sandbox || nul ? 'Normaal spel' : 'Sandbox');
      if (nul) $('#begin .uitleg').textContent = t('Ground Zero · je speelt tijdelijk vanaf €0.');
      if (sandbox)
        $('#begin .uitleg').textContent = t('Sandbox · alle voertuigen en levels vrij. Je gewone spel blijft apart.');
    });
    modus.onclick = () => {
      const url = new URL(location.href);
      if (sandbox || nul) url.searchParams.delete('modus');
      else url.searchParams.set('modus', 'sandbox');
      location.href = url.href;
    };

    // ben je intussen al ergens heen gesprongen, dan haalt spring() de waas weg
    setTimeout(() => sprong || $('#waas').classList.add('weg'), 120);
    const kamer = /kamer=/.test(location.hash) && leesCode(location.hash);
    SV.hervat(kamer);
    rest = M.laadRest().then(
      async () => {
        // de rest vast ophalen zodra het dorp er staat, dan is instappen direct
        try {
          await V.laad(tik);
          V.verkeer.opToeter = (a) => G.toeterVer(a.x, a.z);
          V.trein.opFluit = (x, z) => G.fluit(x, z);
          V.trein.halte.opDeur = (open, x, z) => G.treindeur(open, x, z);
          V.eenden.opKwaak = (x, z) => G.kwaak(x, z);
          // balen horen bij het dorp, maar zonder balen doet de rest het ook
          await BK.laad().catch((e) => console.warn('balen niet geladen', e));
          await GS.laad().catch((e) => console.warn('de grote stal blijft dicht', e));
          await VB.laad();
          landAan();
          huizenAan();
          await robotsAan();
          await R.haal('auto');
          await R.haal('heli');
          await R.haal('trekker');
          await R.haal('f35');
          await R.haal('chinook');
          await R.haal('parachute');
        } catch (e) {
          console.error(e);
        }
      },
      () => melding(t('Een deel van het dorp kon niet laden. Ververs de pagina om het opnieuw te proberen.'), 6000),
    );
    window.__md = {
      dorp,
      MB,
      get OD() {
        return OD;
      },
      get KD() {
        return KD;
      },
      get CO() {
        return CO;
      },
      get CR() {
        return CR;
      },
      get GA() {
        return GA;
      },
      get SD() {
        return SD;
      },
      M,
      S,
      meet,
      spring,
      R,
      get KH() {
        return HZ[0];
      },
      get KE() {
        return koeienerf();
      },
      get SB() {
        return HZ[1];
      },
      get MK() {
        return HZ.find((h) => h instanceof Maartenbezoek);
      },
      get TB() {
        return HZ.find((h) => h instanceof Torenbezoek);
      },
      get REIS() {
        return reiziger();
      },
      get TM() {
        return machinist();
      },
      PANDEN,
      uitPand,
      get PB() {
        return PB;
      },
      get PR() {
        return PR;
      },
      get KN() {
        return HZ.find((h) => h instanceof Kantinebezoek);
      },
      get BW() {
        return HZ.find((h) => h instanceof Brandweerbezoek);
      },
      get RH() {
        return HZ.find((h) => h instanceof Raadhuisbezoek);
      },
      get ST() {
        return melkstal();
      },
      get SL() {
        return HZ.find((h) => h instanceof Slagerijbezoek);
      },
      get SH() {
        return HZ.find((h) => h instanceof Sporthalbezoek);
      },
      get KL() {
        return HZ.find((h) => h instanceof Klasbezoek);
      },
      get GB() {
        return HZ.find((h) => h instanceof Grapbezoek);
      },
      get RC() {
        return RC;
      },
      RZ,
      get VL() {
        return VL;
      },
      get VO() {
        return VO;
      },
      get BR() {
        return BR;
      },
      V,
      VB,
      BK,
      get VK() {
        return VK;
      },
      get AK() {
        return AK;
      },
      get WB() {
        return wagenbouw();
      },
      get BA() {
        return bakker();
      },
      get BI() {
        return bloemist();
      },
      get BIEB() {
        return bibliotheek();
      },
      get TANK() {
        return tankstation();
      },
      get FM() {
        return fietsenmaker();
      },
      get DA() {
        return dierenarts();
      },
      get YS() {
        return ijssalon();
      },
      get PQ() {
        return pannenkoek();
      },
      get ZP() {
        return drogist();
      },
      get KZ() {
        return kledingwinkel();
      },
      get PZ() {
        return eethuis();
      },
      get SW() {
        return slagerswinkel();
      },
      get LZ() {
        return boekwinkel();
      },
      get HK() {
        return kapper();
      },
      get SN() {
        return snackbar();
      },
      get SU() {
        return supermarkt();
      },
      get RV() {
        return RV;
      },
      get TX() {
        return TX;
      },
      get krant() {
        return krant;
      },
      get BZ() {
        return BZ;
      },
      get DK() {
        return DK;
      },
      get ZK() {
        return ZK;
      },
      get BL() {
        return BL;
      },
      get LK() {
        return LK;
      },
      GS,
      TS,
      wedstrijd: () => [W, SP],
      RACES,
      raceNaar,
      ringNaar,
      rondleiding,
      rijd,
      F,
      RL,
      TR,
      MT,
      G,
      fiets: () => EF,
      ik: () => ik,
      KG,
      KB,
      OS,
      RG,
      RS,
      SM,
      get VU() {
        return VU;
      },
      get SDR() {
        return SDR;
      },
      get SZB() {
        return SZB;
      },
      get SX() {
        return SX;
      },
      MI,
      balk: TB,
      get tikspel() {
        return SV.tikspel;
      },
      get RO() {
        return RO;
      },
      get LB() {
        return LB;
      },
    };
  } catch (e) {
    console.error(e);
    fout(t('Het laden is mislukt. Controleer je internetverbinding en probeer het opnieuw.'));
  }
})();
