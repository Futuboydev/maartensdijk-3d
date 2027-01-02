// Gedeeld door de tests: kleine webserver voor public/ en een browser zonder venster.
import { chromium } from 'playwright';
import esbuild from 'esbuild';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { VOERTUIGEN } from '../src/progressie.js';

export const WORTEL = path.resolve(import.meta.dirname, '..');
export const WERK = path.join(WORTEL, 'werk');
fs.mkdirSync(WERK, { recursive: true });
const soort = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
  '.json': 'application/json',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};

/** Server op een vrije poort. app.js en test.js worden vers uit src/ gebouwd, dus eerst bouwen hoeft niet. */
export async function server(map = path.join(WORTEL, 'public')) {
  const maak = async (bestand) =>
    (
      await esbuild.build({
        entryPoints: [path.join(WORTEL, bestand)],
        bundle: true,
        write: false,
        format: 'iife',
        target: 'es2022',
      })
    ).outputFiles[0].contents;
  const eigen = map === path.join(WORTEL, 'public');
  const vast = eigen
    ? {
        '/app.js': await maak('src/app.js'),
        // de vraag om toestemming staat anders voor de knoppen
        '/statistiek.js': '// niet in de tests',
        '/test.js': await maak('test/test.js'),
        '/test.html': fs.readFileSync(path.join(WORTEL, 'test', 'test.html')),
      }
    : {};
  const s = http.createServer((vraag, antwoord) => {
    const pad = decodeURIComponent(vraag.url.split('?')[0]).replace(/\/$/, '/index.html');
    const stuur = (d) => {
      antwoord.writeHead(200, { 'content-type': soort[path.extname(pad)] || 'application/octet-stream' });
      antwoord.end(d);
    };
    if (vast[pad]) return stuur(vast[pad]);
    fs.readFile(path.join(map, pad), (e, d) => {
      if (!e) return stuur(d);
      // de ranglijst van bouwers ontstaat pas bij het publiceren, zie dev/makers.mjs
      if (pad === '/data/makers.json') return stuur('{"makers":[]}');
      console.log('404', pad);
      antwoord.writeHead(404);
      antwoord.end();
    });
  });
  await new Promise((k) => s.listen(0, k));
  return { url: `http://localhost:${s.address().port}/`, stop: () => s.close() };
}

/**
 * Browser zonder venster. Rekent standaard op de processor; zet GPU=1 om de videokaart te gebruiken.
 * De speler heeft alle voertuigen al, zonder geld. Met leeg begint hij met niets, zoals iemand die voor het eerst speelt.
 */
export async function browser({ leeg = false } = {}) {
  const vlaggen = process.env.GPU
    ? ['--ignore-gpu-blocklist', '--enable-gpu']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: vlaggen });
  // elke pagina krijgt de nagemaakte muisvergrendeling; newPage gaat ook langs newContext
  const nieuw = b.newContext.bind(b);
  // robots lopen overal doorheen: een test krijgt ze alleen als hij erom vraagt, met newContext({ robots: 2 })
  // en nieuwe dingen staan er meteen, zonder te wachten op hun tekenprogramma, zie src/rustig.js
  b.newContext = async ({ robots = 0, voorwerk = false, ...opties } = {}) => {
    const c = await nieuw(opties);
    await c.addInitScript(muisslot);
    await c.addInitScript((n) => (window.__robots = n), robots);
    await c.addInitScript((n) => (window.__voorwerk = n), voorwerk);
    if (!leeg) await c.addInitScript(allesVanJou, Object.keys(VOERTUIGEN));
    // zonder videokaart staat de pagina bij de start zo'n twintig seconden stil, op een drukke computer langer dan de gewone dertig
    c.setDefaultTimeout(120000);
    const pagina = c.newPage.bind(c);
    c.newPage = async () => viaMenu(await pagina());
    return c;
  };
  b.newPage = async (opties) => {
    const c = await b.newContext(opties),
      p = await c.newPage(),
      dicht = p.close.bind(p);
    p.close = async () => {
      await dicht();
      await c.close();
    };
    return p;
  };
  return b;
}

/** draait in de pagina, voor het spel begint */
function allesVanJou(voertuigen) {
  try {
    if (localStorage.getItem('md_progressie') === null)
      localStorage.setItem('md_progressie', JSON.stringify({ geld: 0, voertuigen }));
  } catch {} // een lege pagina heeft geen opslag
}

/** Op de telefoon zitten de knoppen achter Menu: wie er een aantikt of aanklikt, klapt dat eerst open, zoals een bezoeker. */
function viaMenu(p) {
  for (const hoe of ['tap', 'click']) {
    const doe = p[hoe].bind(p);
    p[hoe] = async (wat, opties) => {
      const dicht = await p
        .evaluate((wat) => {
          const knop = document.querySelector(wat),
            menu = document.querySelector('#k_alles');
          return !!knop?.closest('#boven:not(.open)') && !!menu?.offsetWidth;
        }, wat)
        .catch(() => false);
      if (dicht) await doe('#k_alles');
      return doe(wat, opties);
    };
  }
  return p;
}

/**
 * Een browser zonder venster die de muis echt vastzet, stuurt zichzelf daarna tienduizenden muisbewegingen per seconde. Dat kost
 * twee kernen, en een toets van de test komt achteraan in de rij: op GitHub liep de machine er op vast. Dit slot doet voor de
 * pagina hetzelfde, zonder die stroom.
 */
function muisslot() {
  let vast = null;
  const zet = (el) =>
    new Promise((klaar) =>
      setTimeout(() => {
        if (vast !== el) {
          vast = el;
          document.dispatchEvent(new Event('pointerlockchange', { bubbles: true }));
        }
        klaar();
      }),
    );
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => vast });
  Element.prototype.requestPointerLock = function () {
    return zet(this);
  };
  Document.prototype.exitPointerLock = () => void zet(null);
}

/** naar een andere plek in het dorp, met de waas ertussen; zonder naam naar de eerste. Reizen via de kaart kan alleen nog in de Sandbox */
export const spring = (p, naam) =>
  p.evaluate(async (naam) => {
    const { plekken } = await (await fetch('data/plekken.json')).json(),
      plek = naam ? [...plekken, ...window.__md.dorp.deuren].find((q) => q.naam === naam) : plekken[1];
    if (!plek) throw new Error('geen plek ' + naam);
    window.__md.spring(plek);
  }, naam);

export function luister(p) {
  let n = 0;
  p.on('console', (m) => {
    if (n < 14 && !/GPU stall|GL Driver Message|Performance/.test(m.text())) {
      n++;
      console.log(`[${m.type()}]`, m.text().slice(0, 900));
    }
  });
  p.on('pageerror', (e) => console.log('FOUT', e.message.slice(0, 600)));
}
