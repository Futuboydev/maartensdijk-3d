// De sloot langs de Kerkdijk in Westbroek: een donkere oever, en water dat lager ligt dan het gras. Zonder oever zou het
// water als een plak op de grond liggen.
import { browser, server } from './gereedschap.mjs';

const s = await server(),
  b = await browser(),
  p = await b.newPage({ viewport: { width: 640, height: 360 } }),
  fouten = [],
  eis = (goed, wat) => {
    console.log(goed ? 'goed  ' : 'FOUT  ', wat);
    if (!goed) process.exitCode = 1;
  };
p.on('pageerror', (e) => fouten.push(e.message));
// de beelden komen alleen als de test erom vraagt, anders gaat alle tijd naar tekenen in plaats van laden
await p.addInitScript(() => {
  localStorage.setItem('md_kw', '"midden"');
  const echt = requestAnimationFrame.bind(window);
  let rij = [],
    tijd = 1e6;
  window.requestAnimationFrame = (f) => (window.__stil ? rij.push(f) : echt(f));
  window.__beeld = (n) => {
    while (n--) {
      const nu = rij;
      rij = [];
      tijd += 33;
      for (const f of nu) f(tijd);
    }
  };
});
await p.goto(s.url + '?modus=sandbox');
await p.waitForFunction(() => window.__md && !document.querySelector('#loop').disabled, null, { timeout: 90000 });
const klaar = await p.evaluate(
  async ([x, z, k]) => {
    document.querySelector('#loop').click();
    document.querySelector('#tijdstip input[value="middag"]').click();
    window.__stil = true;
    const { M, S } = __md,
      begin = Date.now(),
      wacht = (ms) => new Promise((r) => setTimeout(r, ms));
    S.zet(x, z, k);
    const tik = setInterval(() => __beeld(1), 400);
    while (!M.kernland?.klaar && Date.now() - begin < 60000) await wacht(200);
    const er = await Promise.race([M.rondom(x, z).then(() => true), wacht(40000)]);
    clearInterval(tik);
    S.zet(x, z, k);
    __beeld(14);
    return !!er;
  },
  [-4222.6, 679.9, -1.62],
);
eis(klaar, 'het land bij de Kerkdijk staat er');

const foto = (await p.screenshot({ type: 'png' })).toString('base64');
// van boven naar beneden door het beeld, links van de straat: gras, oever, water, gras
const kolom = await p.evaluate(async (data) => {
  const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob()),
    c = new OffscreenCanvas(im.width, im.height).getContext('2d');
  c.drawImage(im, 0, 0);
  return Array.from({ length: im.height }, (_, y) => {
    const d = c.getImageData(24, y, 16, 1).data;
    return [0, 1, 2].map((k) => d.filter((_, i) => i % 4 === k).reduce((a, v) => a + v) / 16);
  });
}, foto);
const nat = kolom.map(([r, , bl], y) => y > 234 && bl > r + 4),
  begin = nat.findIndex((v, y) => v && nat[y + 1] && nat[y + 2]),
  licht = ([r, g, bl]) => 0.3 * r + 0.6 * g + 0.1 * bl,
  gem = (a, e) => kolom.slice(a, e).reduce((q, v) => q + licht(v), 0) / (e - a),
  oever = gem(begin - 9, begin - 3),
  gras = gem(begin - 30, begin - 18);
console.log('water vanaf', begin, 'oever', oever.toFixed(0), 'gras', gras.toFixed(0));
eis(begin > 0 && nat.slice(begin).filter(Boolean).length > 6, 'er ligt water naast de weg');
eis(oever < gras * 0.75, 'de oever erboven is donkerder dan het gras');
eis(!fouten.length, 'geen fouten in de pagina ' + fouten.join(' | '));
await b.close();
s.stop();
