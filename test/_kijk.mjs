// losse schermbeelden van de pagina zoals een bezoeker hem ziet: node test/_kijk.mjs <map> <script.js>
import fs from 'fs';
import { browser, server } from './gereedschap.mjs';
const [uit, scriptpad] = process.argv.slice(2);
const s = await server(), b = await browser();
const mod = await import(scriptpad);
export async function pagina({ b: B = 1280, h: H = 720, tik = false, opslag = {}, schaal = 1, kw = 'laag', hash = '' } = {}) {
  const c = await b.newContext({ viewport: { width: B, height: H }, hasTouch: tik, isMobile: tik, deviceScaleFactor: schaal });
  const p = await c.newPage();
  p.on('pageerror', (e) => console.log('FOUT', e.message.slice(0, 500), (e.stack || '').split('\n').slice(1, 4).join(' | ').slice(0, 400)));
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|Performance|cloneUniforms/.test(m.text())) console.log('[' + m.type() + ']', m.text().slice(0, 300)); });
  await p.addInitScript(([o, kw]) => {
    localStorage.setItem('md_kw', JSON.stringify(kw)); localStorage.setItem('md_sandbox_kw', JSON.stringify(kw)); localStorage.setItem('md_geluid', 'false');
    for (const [k, v] of Object.entries(o)) if (localStorage.getItem('md_' + k) === null) localStorage.setItem('md_' + k, JSON.stringify(v));
    let rij = [], tijd = 0;
    window.requestAnimationFrame = (f) => rij.push(f);
    window.stap = (n = 1, teken = false, per = 1000 / 60) => {
      const { M } = __md, t = M.teken;
      for (let i = 0; i < n; i++) {
        M.teken = teken && i === n - 1 ? t : () => {};
        tijd = Math.max(performance.now(), tijd + per);
        const v = rij; rij = [];
        for (const f of v) f(tijd);
      }
      M.teken = t;
    };
  }, [opslag, kw]);
  await p.goto(s.url + hash);
  await p.waitForFunction(() => window.__md, null, { polling: 100, timeout: 120000 });
  p.stap = (n = 3, teken = false) => p.evaluate(([n, t]) => stap(n, t), [n, teken]);
  p.beeld = async (naam, teken = true, n = 8) => {
    if (teken) await p.evaluate((n) => { for (let i = 0; i < n; i++) stap(1, true); }, n);
    await p.screenshot({ path: `${uit}/${naam}.png` });
  };
  p.sluit = () => c.close();
  return p;
}
await mod.default({ pagina, uit, s, fs });
await b.close(); s.stop();
