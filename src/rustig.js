// Zonder hikjes laden: grote platen gaan in stroken naar de videokaart, en nieuwe tekenprogramma's (shaders) worden op de achtergrond
// klaargemaakt. Het ding dat erop wacht verschijnt een paar beelden later; eerst stond dan het hele beeld stil.
import * as T from 'three';

const GROOT = 2e6, // zoveel beeldpunten mag in een keer
  STROOK = 1e6,
  GEDULD = 240, // zoveel beelden wacht iets op zijn programma, daarna tekenen we het toch
  PER_BEELD = 2; // programma's die tegelijk in gang gaan
const even = () => new Promise((r) => setTimeout(r, 12));
let beeldtijd = 16, // hoe lang een beeld nu ongeveer duurt
  vorig = 0;
/** zoveel milliseconden mag laden van een beeld af; duurt een beeld toch al lang, dan meer, anders staat het land er nooit */
const ruimte = () => Math.min(80, Math.max(5, beeldtijd * 0.3));

/** zet deze plaat vast op de videokaart, strook voor strook; lukt het niet, dan doet three het straks in een keer */
export async function rustig(R, t) {
  const b = t.image;
  if (!b || b.width * b.height < GROOT) return t;
  const gl = R.getContext(),
    S = R.state,
    { width: w, height: h, data } = b,
    rood = t.format === T.RedFormat,
    soort = rood ? gl.RED : gl.RGBA,
    plaat = gl.createTexture(),
    pak = () => S.bindTexture(gl.TEXTURE_2D, plaat, gl.TEXTURE0),
    naam = {
      [T.RepeatWrapping]: gl.REPEAT,
      [T.ClampToEdgeWrapping]: gl.CLAMP_TO_EDGE,
      [T.NearestFilter]: gl.NEAREST,
      [T.LinearFilter]: gl.LINEAR,
      [T.LinearMipmapLinearFilter]: gl.LINEAR_MIPMAP_LINEAR,
    },
    rijen = Math.ceil(STROOK / w);
  try {
    pak();
    gl.texStorage2D(
      gl.TEXTURE_2D,
      t.generateMipmaps ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1,
      rood ? gl.R8 : t.colorSpace === T.SRGBColorSpace ? gl.SRGB8_ALPHA8 : gl.RGBA8,
      w,
      h,
    );
    for (const [wat, v] of [
      [gl.TEXTURE_WRAP_S, t.wrapS],
      [gl.TEXTURE_WRAP_T, t.wrapT],
      [gl.TEXTURE_MAG_FILTER, t.magFilter],
      [gl.TEXTURE_MIN_FILTER, t.minFilter],
    ])
      gl.texParameteri(gl.TEXTURE_2D, wat, naam[v]);
    const e = R.extensions.get('EXT_texture_filter_anisotropic');
    if (e && t.anisotropy > 1) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, t.anisotropy);
    let bezig = 0;
    for (let y = 0; y < h; y += rijen) {
      const n = Math.min(rijen, h - y),
        deel = data
          ? data.subarray(y * w * (rood ? 1 : 4), (y + n) * w * (rood ? 1 : 4))
          : await createImageBitmap(b, 0, y, w, n, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      const van = performance.now();
      pak();
      S.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      S.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      S.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      S.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (data) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, n, soort, gl.UNSIGNED_BYTE, deel);
      else {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, soort, gl.UNSIGNED_BYTE, deel);
        deel.close();
      }
      bezig += performance.now() - van;
      if (bezig > ruimte()) {
        bezig = 0;
        await even();
      }
    }
    if (t.generateMipmaps) {
      pak();
      gl.generateMipmap(gl.TEXTURE_2D);
    }
  } catch {
    gl.deleteTexture(plaat);
    S.unbindTexture();
    return t;
  }
  const q = R.properties.get(t);
  q.__webglTexture = plaat;
  q.__webglInit = true;
  q.__version = t.version;
  // three kent deze plaat niet, dus opruimen doen we zelf
  t.addEventListener('dispose', () => {
    gl.deleteTexture(plaat);
    R.properties.remove(t);
  });
  t.onUpdate?.(t);
  return t;
}

/** houdt bij het tekenen van sc tegen wat nog geen programma heeft, en maakt dat op de achtergrond */
export class Voorwerk {
  constructor(R, sc) {
    Object.assign(this, { R, sc, aan: false, beeld: 0, klaar: new WeakSet(), rij: new Map() });
    const teken = R.renderBufferDirect;
    R.renderBufferDirect = (cam, s, g, m, o, deel) => {
      if (s === sc && !this.klaar.has(m) && !this.mag(m, o)) return;
      teken(cam, s, g, m, o, deel);
    };
  }
  mag(m, o) {
    const q = this.rij.get(m);
    if (q) q.gezien = this.beeld;
    if (this.aan && (!q || !q.bezig || (++q.n < GEDULD && !this.R.properties.get(m).currentProgram?.isReady()))) {
      if (!q) this.rij.set(m, { o, n: 0, bezig: false, gezien: this.beeld });
      return false;
    }
    this.rij.delete(m);
    this.klaar.add(m);
    return true;
  }
  /** na elk beeld */
  tik(cam) {
    const nu = performance.now();
    beeldtijd += (Math.min(1000, nu - vorig) - beeldtijd) * 0.1;
    vorig = nu;
    this.beeld++;
    if (!this.rij.size) return;
    let n = 0;
    for (const [m, q] of this.rij) {
      // al een tijd niet meer in beeld: dan vraagt het er vanzelf weer om
      if (this.beeld - q.gezien > GEDULD) {
        this.rij.delete(m);
        continue;
      }
      if (q.bezig || n >= PER_BEELD) continue;
      q.bezig = true;
      try {
        // alleen dit ding, niet wat eraan vastzit
        const los = Object.create(q.o, { children: { value: [] } });
        this.R.compile(los, cam, this.sc);
      } catch {
        q.n = GEDULD;
      }
      n++;
    }
  }
}
