// Wat er op de schermen, het gebodsbord en de etiketten van de slagerij staat, getekend op een doek.
import { t } from './taal.js';
import { KRUIDEN, PRODUCTEN, STAPTAL } from './slagerij.js';

const LETTER = '"Overpass", "Trebuchet MS", sans-serif';
/** stukken van het doek: [x, y, breed, hoog] in beeldpunten; de shader gebruikt ze ook */
export const VLAK = {
  scherm: [0, 0, 1024, 400],
  zuil: [0, 404, 512, 332],
  bord: [516, 404, 300, 358],
  etiket: [0, 770, 1020, 106], // zes naast elkaar
};
export const DOEK = 1024;

export const productnaam = (i) => t(['Ossenworst', 'Paté'][i]);
export const kruidnaam = (k) =>
  ({
    zout: () => t('Zout'),
    peper: () => t('Peper'),
    foelie: () => t('Foelie'),
    kruidnagel: () => t('Kruidnagel'),
    tijm: () => t('Tijm'),
    nootmuskaat: () => t('Nootmuskaat'),
  })[k]();
const KLEUR = {
  zout: '#7d8a94',
  peper: '#3b3633',
  foelie: '#c8631b',
  kruidnagel: '#6b3a22',
  tijm: '#4c7a3a',
  nootmuskaat: '#96663a',
};

/** tekst die altijd in de breedte past */
function pas(x, tekst, mx, my, breed, maat, dik = 700) {
  do x.font = `${dik} ${maat}px ${LETTER}`;
  while (x.measureText(tekst).width > breed && (maat -= 2) > 12);
  x.fillText(tekst, mx, my);
}
const vak = (x, a, b, w, h, r, k) => {
  x.fillStyle = k;
  x.beginPath();
  x.roundRect(a, b, w, h, r);
  x.fill();
};
function vinkje(x, a, b, r, k) {
  x.strokeStyle = k;
  x.lineWidth = r * 0.34;
  x.lineCap = x.lineJoin = 'round';
  x.beginPath();
  x.moveTo(a - r * 0.55, b);
  x.lineTo(a - r * 0.1, b + r * 0.45);
  x.lineTo(a + r * 0.62, b - r * 0.5);
  x.stroke();
}
/** een worst of een bakje paté, plat getekend */
function plaatje(x, i, mx, my, s) {
  x.save();
  x.translate(mx, my);
  if (i) {
    vak(x, -s, -s * 0.28, 2 * s, s * 0.72, s * 0.08, '#e9e3d6');
    vak(x, -s * 0.9, -s * 0.4, 1.8 * s, s * 0.3, s * 0.12, '#a8654a');
    x.fillStyle = '#4c7a3a';
    for (const [a, b] of [
      [-0.4, -0.3],
      [0.1, -0.26],
      [0.5, -0.31],
    ])
      x.fillRect(a * s, b * s, s * 0.18, s * 0.05);
  } else {
    x.rotate(-0.22);
    vak(x, -s, -s * 0.24, 2 * s, s * 0.48, s * 0.24, '#8e2a22');
    vak(x, -s * 0.8, -s * 0.16, 1.5 * s, s * 0.09, s * 0.045, 'rgba(255,255,255,.28)');
    x.strokeStyle = '#d9c9a3';
    x.lineWidth = s * 0.05;
    for (const a of [-1.04, 1.04]) {
      x.beginPath();
      x.moveTo(a * s, -s * 0.1);
      x.lineTo(a * s * 1.12, s * 0.1);
      x.stroke();
    }
  }
  x.restore();
}

/** de vaste stukken: etiketten en het gebodsbord */
export function vast(c) {
  const x = c.getContext('2d');
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const [ex, ey, eb, eh] = VLAK.etiket,
    w = eb / KRUIDEN.length;
  KRUIDEN.forEach((k, i) => {
    x.fillStyle = '#f4efe2';
    x.fillRect(ex + i * w, ey, w, eh);
    x.fillStyle = KLEUR[k];
    x.fillRect(ex + i * w, ey, w, 20);
    x.fillRect(ex + i * w, ey + eh - 12, w, 12);
    x.fillStyle = '#1d1a17';
    pas(x, kruidnaam(k), ex + (i + 0.5) * w, ey + 58, w - 16, 44);
  });
  // gebodsbord: jas, haarnet en handen wassen
  const [a, b, bw, bh] = VLAK.bord;
  x.fillStyle = '#f6f7f7';
  x.fillRect(a, b, bw, bh);
  x.fillStyle = '#0a5aa6';
  x.fillRect(a, b, bw, 56);
  x.fillStyle = '#fff';
  pas(x, t('Eerst schoon'), a + bw / 2, b + 30, bw - 30, 34);
  [t('Jas en haarnet'), t('Handen wassen')].forEach((tekst, i) => {
    const my = b + 128 + i * 142;
    x.fillStyle = '#0a5aa6';
    x.beginPath();
    x.arc(a + 74, my, 56, 0, 7);
    x.fill();
    x.fillStyle = x.strokeStyle = '#fff';
    x.lineWidth = 7;
    x.lineCap = x.lineJoin = 'round';
    if (i) {
      // twee handen onder een kraan
      x.fillRect(a + 48, my - 38, 46, 10);
      x.fillRect(a + 84, my - 38, 10, 20);
      for (const q of [0, 1, 2]) x.fillRect(a + 80 + q * 7, my - 14 + (q % 2) * 5, 4, 9);
      x.beginPath();
      x.moveTo(a + 36, my + 12);
      x.quadraticCurveTo(a + 64, my + 4, a + 104, my + 8);
      x.moveTo(a + 40, my + 28);
      x.quadraticCurveTo(a + 70, my + 20, a + 108, my + 24);
      x.stroke();
    } else {
      // een hoofd met een netje en een jas
      x.beginPath();
      x.arc(a + 74, my - 20, 15, 0, 7);
      x.fill();
      x.beginPath();
      x.arc(a + 74, my - 24, 19, Math.PI, 0);
      x.stroke();
      x.beginPath();
      x.moveTo(a + 46, my + 38);
      x.quadraticCurveTo(a + 46, my + 2, a + 74, my + 2);
      x.quadraticCurveTo(a + 102, my + 2, a + 102, my + 38);
      x.closePath();
      x.fill();
    }
    x.fillStyle = '#12202c';
    x.textAlign = 'left';
    pas(x, tekst.split(' ')[0], a + 144, my - 16, bw - 154, 32);
    pas(x, tekst.split(' ').slice(1).join(' '), a + 144, my + 18, bw - 154, 26, 600);
    x.textAlign = 'center';
  });
}

/** de schermen; W = Slagerij, zin = wat je nu moet doen */
export function schermen(c, W, zin) {
  const x = c.getContext('2d');
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  // ---- de zuil: twee producten om uit te kiezen ----
  {
    const [a, b, w, h] = VLAK.zuil,
      kiest = W.fase === 'kies';
    x.fillStyle = '#10202c';
    x.fillRect(a, b, w, h);
    x.fillStyle = '#fff';
    pas(x, kiest ? t('Wat maak je?') : t('Stap {0} van {1}', W.stap, STAPTAL), a + w / 2, b + 32, w - 30, 34);
    PRODUCTEN.forEach((_, i) => {
      const l = a + 14 + i * (w / 2 - 6),
        bw = w / 2 - 22,
        aan = W.p === i,
        beste = W.best[i];
      vak(x, l, b + 62, bw, h - 78, 18, aan ? '#1c7a3e' : kiest ? '#f0ece2' : '#33434f');
      plaatje(x, i, l + bw / 2, b + 140, 74);
      x.fillStyle = aan || !kiest ? '#fff' : '#1a1f22';
      pas(x, productnaam(i), l + bw / 2, b + 220, bw - 24, 38);
      pas(
        x,
        beste ? '★'.repeat(1 + Math.round(beste)) : t('nog niet gemaakt'),
        l + bw / 2,
        b + 268,
        bw - 24,
        beste ? 32 : 22,
        500,
      );
    });
  }
  // ---- het grote scherm: het recept en de volgende stap ----
  const [a, b, w, h] = VLAK.scherm;
  x.fillStyle = '#0d1a22';
  x.fillRect(a, b, w, h);
  x.fillStyle = W.product ? '#8e2a22' : '#17506e';
  x.fillRect(a, b, w, 78);
  x.fillStyle = '#fff';
  x.textAlign = 'left';
  pas(x, W.product ? productnaam(W.p) : t('Productie'), a + 30, b + 42, 560, 50);
  x.textAlign = 'right';
  pas(
    x,
    W.product ? t('Stap {0} van {1}', W.stap, STAPTAL) : t('Vandaag klaar: {0}', W.klaar),
    a + w - 30,
    b + 42,
    380,
    34,
    600,
  );
  x.textAlign = 'left';
  if (W.product) {
    x.fillStyle = '#9fb4c0';
    pas(x, t('Kruiden in dit recept'), a + 30, b + 118, 460, 28, 600);
    W.product.kruiden.forEach((k, i) => {
      const y = b + 172 + i * 72,
        erin = W.in.includes(k) || W.stap > 5 || (W.stap === 5 && !['stort', 'kruid'].includes(W.fase));
      vak(x, a + 30, y - 27, 430, 56, 14, erin ? '#1c7a3e' : '#22343f');
      x.fillStyle = KLEUR[k];
      x.beginPath();
      x.arc(a + 64, y + 1, 17, 0, 7);
      x.fill();
      x.fillStyle = '#fff';
      pas(x, kruidnaam(k), a + 100, y + 2, 270, 36);
      if (erin) vinkje(x, a + 428, y + 1, 16, '#fff');
    });
    x.fillStyle = '#9fb4c0';
    pas(x, t('Nu'), a + 510, b + 118, 460, 28, 600);
  }
  // de zin in regels van passende breedte
  const links = W.product ? a + 510 : a + 30,
    breed = a + w - 30 - links;
  let maat = 46,
    regels;
  do {
    x.font = `700 ${maat}px ${LETTER}`;
    regels = [''];
    for (const woord of zin.split(' ')) {
      const r = regels.at(-1),
        n = r ? r + ' ' + woord : woord;
      if (r && x.measureText(n).width > breed) regels.push(woord);
      else regels[regels.length - 1] = n;
    }
  } while (regels.length * maat * 1.2 > h - 150 && (maat -= 2) > 20);
  x.fillStyle = '#fff';
  regels.forEach((r, i) => x.fillText(r, links, b + (W.product ? 170 : 150) + i * maat * 1.2));
  x.textAlign = 'center';
}
