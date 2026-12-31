// Speelt de hele testreeks na, een paar tegelijk, en vertelt aan het eind wat er mis ging. Dezelfde lijst als npm test.
//   npm run test:alles              alles, drie tegelijk; dat duurt ongeveer een uur
//   npm run test:alles -- race      alleen wat race in de naam heeft
//   TEGELIJK=2 npm run test:alles   op een langzame computer
// De uitvoer van elke test komt in werk/alles.
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { WERK, WORTEL } from './gereedschap.mjs';

const MINUTEN = 10,
  ALLEEN = /werkplaats/, // bouwt de site opnieuw, dus niet terwijl een ander die leest
  zoek = process.argv[2] || '',
  map = path.join(WERK, 'alles'),
  { scripts } = JSON.parse(fs.readFileSync(path.join(WORTEL, 'package.json'), 'utf8')),
  lijst = [...new Set(scripts.test.split('&&').map((r) => r.trim()))].filter(
    (r) => /test\//.test(r) && r.includes(zoek),
  ),
  mis = [];
let klaar = 0;
fs.mkdirSync(map, { recursive: true });

/** een test in zijn eigen proces; stopt ook zijn browser als het te lang duurt */
const speel = (regel) =>
  new Promise((goed) => {
    const uit = path.join(map, regel.replace(/node test\/|\.mjs/g, '').replace(/[^\w-]+/g, '_') + '.txt'),
      f = fs.openSync(uit, 'w'),
      begin = Date.now(),
      p = spawn(regel, { cwd: WORTEL, shell: true, detached: process.platform !== 'win32', stdio: ['ignore', f, f] }),
      klok = setTimeout(() => {
        try {
          process.kill(process.platform === 'win32' ? p.pid : -p.pid);
        } catch {
          p.kill();
        }
      }, MINUTEN * 60000);
    p.on('close', (code) => {
      clearTimeout(klok);
      fs.closeSync(f);
      if (code !== 0) mis.push([regel, uit]);
      console.log(
        `${++klaar}/${lijst.length} ${code === 0 ? 'goed' : 'MIS '} ${Math.round((Date.now() - begin) / 1000)} s  ${regel}`,
      );
      goed();
    });
  });

for (const r of lijst.filter((r) => ALLEEN.test(r))) await speel(r);
const rij = lijst.filter((r) => !ALLEEN.test(r));
await Promise.all(
  Array.from({ length: Math.max(1, +process.env.TEGELIJK || 3) }, async () => {
    while (rij.length) await speel(rij.shift());
  }),
);
for (const [r, uit] of mis) console.log('mis: ' + r + '  zie ' + path.relative(WORTEL, uit));
console.log(!lijst.length ? 'geen test gevonden met ' + zoek : mis.length ? mis.length + ' mis' : 'alles goed');
process.exit(mis.length || !lijst.length ? 1 : 0);
