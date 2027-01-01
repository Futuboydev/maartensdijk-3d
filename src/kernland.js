// Het land van Westbroek, Groenekan en Egelshoek in beeld: grond, bomen, heggen, borden, wegen en de kaart. Zie bouw/kernland.py.
// Het wordt opgehaald als je die kant op gaat of hoog vliegt, in vakken van een kilometer om je heen. Lukt dat niet, dan
// blijft de grove luchtfoto liggen.
import * as T from 'three';
import { KOP } from './glsl.js';
import { dichtbij, panden, MAAT as BLAD, WEG } from './buiten.js';
import { KernGrond, leesVak } from './kerngrond.js';
import { Leilinden } from './leilinden.js';

const ZICHT = 900, // zo dichtbij wordt een vak opgehaald, in meters; hoger in de lucht verder
  LUCHT = 1800, // zoveel verder hoog in de lucht
  WEG_ = 1300, // en zoveel verder dan dat gaat het weer weg
  VENSTER = 192, // meter
  VPM = 2, // beeldpunten per meter in het venster
  RAND = 0.25; // zo ver loopt het grote grondvlak door onder dit land, dan zit er geen kier tussen

const OUD = [-2324, -1770, 1772, 2326]; // het land van buiten.js: x0, z0, x1, z1
const NOORD = [-1250, -5826, 2846, -1730];

/** wat er van een rechthoek overblijft buiten het oude land, als rechthoeken */
export function buitenom([x0, z0, x1, z1], [a0, b0, a1, b1]) {
  if (x1 <= a0 || x0 >= a1 || z1 <= b0 || z0 >= b1) return [[x0, z0, x1, z1]];
  const uit = [],
    l = Math.max(x0, a0),
    r = Math.min(x1, a1);
  if (x0 < l) uit.push([x0, z0, l, z1]);
  if (x1 > r) uit.push([r, z0, x1, z1]);
  if (z0 < b0) uit.push([l, z0, r, b0]);
  if (z1 > b1) uit.push([l, b1, r, z1]);
  return uit;
}

export class Kernland {
  constructor(M) {
    this.M = M;
    this.g = new T.Group();
    M.sc.add(this.g);
    this.klaar = false;
    this.net = this.grond = null;
    this.rij = Promise.resolve();
  }
  /** lukt het niet, dan proberen we het later nog eens */
  laad() {
    return (this.bezig ||= this.haal().catch(() => {
      this.bezig = null;
      this.opnieuw = performance.now() + 15000;
      return false;
    }));
  }
  async haal() {
    const { M } = this,
      { U } = M,
      [land, grens, ver, ding] = await Promise.all([
        M.L.json('kern/land.json'),
        M.L.bin('kern/grens.bin'),
        M.L.beeld('kern/ver.webp', M.klein),
        M.L.json('kern/ding.json').catch(() => null),
      ]);
    const verre = await M.L.rustig(M.O.tex(ver, M.ad)),
      G = (this.grond = new KernGrond(land.hoek, land.vakken, new Uint8Array(grens))),
      [west, noord, maat, breed, hoog] = land.hoek;
    // het grote grondvlak krijgt een gat om het oude land heen, daar tekent dit land de grond
    M.O.grond(
      [
        [west, -noord, OUD[0], hoog * maat - noord],
        [OUD[0], OUD[3], west + breed * maat, hoog * maat - noord],
        [OUD[0], -noord, NOORD[0], OUD[1]],
      ].map(([x0, z0, x1, z1]) => [x0 + RAND, z0 + RAND, x1 - RAND, z1 - RAND]),
    );
    this.ver = M.O.lap(this.grof(), [west, noord, breed * maat, hoog * maat], verre, null);
    U.uKern.value = 1;
    // het oude land hield een eind voor de rand op; nu ligt er wat naast
    const oud = M.buiten.vlakten[0];
    oud.rand = [oud.west, oud.noord - BLAD, oud.rand[2], oud.noord];
    G.kaart = (...a) => this.kaart(...a);
    M.buiten.vlakten.push(G);
    if (ding) {
      M.zetBuiten(ding);
      this.linden(ding.linde || []);
    }
    this.net = { ...land, los: true };
    this.verder = land.opennoord;
    /** de gemeentegrens, voor de grote kaart */
    this.gemeente = land.gemeente;
    this.klaar = true;
    this.wegen();
    if (M.vooruit.lucht && this.straal) this.haalVakken();
    return true;
  }
  /** l = [x, y in dm, richting in 256sten, breedte in dm en 64 erbij als hij geknot is, ...] */
  linden(l) {
    const uit = [];
    for (let i = 0; i < l.length; i += 4)
      uit.push([l[i] / 10, -l[i + 1] / 10, (l[i + 2] / 256) * 2 * Math.PI, (l[i + 3] & 63) / 10, l[i + 3] >> 6]);
    if (uit.length) new Leilinden(this.M, uit);
  }
  /** de grond van een vak, zonder het deel dat bij het oude land hoort */
  platen(i, j) {
    const { west, noord, maat } = this.grond,
      x = west + i * maat,
      z = j * maat - noord;
    const { kuil } = this.M.O; // daar ligt de grond om de tunnels van Bilthoven, zie omgeving.js
    return buitenom([x, z, x + maat, z + maat], OUD)
      .flatMap((v) => buitenom(v, NOORD))
      .flatMap((v) => (kuil ? buitenom(v, kuil) : [v]));
  }
  /** waar de grove foto ligt: overal waar geen vak geladen is */
  grof() {
    const { breed, hoog, rooster } = this.grond;
    return Array.from({ length: breed * hoog }, (_, n) =>
      rooster[n]?.lap ? [] : this.platen(n % breed, Math.floor(n / breed)),
    ).flat();
  }
  /** er is een stuk grond uitgehaald: maak de vlakken die er al liggen opnieuw */
  opnieuwPlaten() {
    if (!this.ver) return;
    for (const q of this.grond.vakken)
      if (q.lap) {
        q.lap.geometry.dispose();
        q.lap.geometry = this.M.O.platen(this.platen(q.i, q.j));
      }
    this.verdeel();
  }
  verdeel() {
    this.ver.geometry.dispose();
    this.ver.geometry = this.M.O.platen(this.grof());
    this.verouderd = true;
  }
  /** elk beeld: oog = waar de camera is, ver = hoe ver huizen getekend worden */
  tik(oog, ver) {
    this.straal = ZICHT + Math.min(oog.y * 12, LUCHT);
    if (!this.klaar) {
      this.gewoon();
      if (!this.bezig && !(performance.now() < this.opnieuw) && (this.M.vooruit.lucht || this.bij(oog.x, oog.z)))
        this.laad();
      return;
    }
    this.wegen();
    this.haalVakken();
    for (const q of this.grond.vakken) if (q.lap && q.nog > this.straal + WEG_) this.leeg(q);
    dichtbij(this.g, oog, Math.min(ver, Math.max(700, oog.y * 12)));
    this.venster(oog);
  }
  /** Begin zodra de overzichtskaart er is, met wat het dichtst bij de vliegroute ligt. */
  haalVakken() {
    const { vooruit } = this.M,
      G = this.grond;
    for (const q of G.vakken) q.nog = vooruit.ver((x, z) => G.ver(q, x, z));
    for (const q of G.vakken.filter((q) => !q.bezig && q.nog < this.straal).sort((a, b) => a.nog - b.nog)) this.vul(q);
  }
  /** ligt deze plek zo dichtbij dat je er iets van ziet */
  bij(x, z) {
    return x < -1500 || z > 1500 || (z < -1000 && x < -600);
  }
  /** alles rond deze plek ophalen; klaar als het er staat */
  async rondom(x, z) {
    if (!(await this.laad())) return false;
    const bij = this.grond.vakken.filter((q) => this.grond.ver(q, x, z) < 500);
    return (await Promise.all(bij.map((q) => this.vul(q)))).every(Boolean);
  }
  vul(q) {
    if (performance.now() < q.opnieuw) return Promise.resolve(false);
    return (q.bezig ||= this.haalVak(q).catch(() => {
      q.bezig = null;
      q.opnieuw = performance.now() + 15000;
      return false;
    }));
  }
  async haalVak(q) {
    const { M, grond: G } = this,
      n = 'kern/l_' + q.i + '_' + q.j,
      [buf, foto] = await Promise.all([M.L.bin(n + '.bin'), M.L.beeld(n + '.webp', M.klein)]);
    // om de beurt, anders hapert het beeld
    const beurt = this.rij;
    let door;
    this.rij = new Promise((r) => (door = r));
    await beurt;
    try {
      const d = leesVak(buf, G.maat),
        m = G.maat * d.pm,
        stof = new T.DataTexture(d.stof, m, m, T.RedFormat);
      stof.needsUpdate = true;
      const plaat = await M.L.rustig(M.O.tex(foto, M.ad));
      await M.L.rustig(stof);
      q.d = d;
      q.foto = plaat;
      q.stof = stof;
      q.hoek = [q.links, -q.boven, G.maat, G.maat];
      q.lap = M.O.lap(this.platen(q.i, q.j), q.hoek, q.foto, stof);
      this.verdeel();
      if (!q.geplant) {
        q.geplant = true;
        const mx = q.links + G.maat / 2,
          my = -q.boven - G.maat / 2;
        panden(d.net, M.U, this.g, mx - BLAD / 2, my + BLAD / 2);
        if (d.bomen.byteLength) await M.G.omgevingRustig(d.bomen, 4);
        q.strepen = !!M.strepen;
        if (q.strepen) this.strepen(q);
      }
      d.net = d.bomen = null;
      M.laatst[0] = 1e9;
      await new Promise((r) => setTimeout(r, 30));
    } finally {
      door();
    }
    return true;
  }
  /** de grond van een vak ver weg weer weg; bomen en heggen blijven staan */
  leeg(q) {
    this.M.sc.remove(q.lap);
    q.lap.geometry.dispose();
    q.lap.material.dispose();
    q.foto.dispose();
    q.stof.dispose();
    q.d = q.foto = q.stof = q.lap = q.bezig = null;
    this.verdeel();
  }
  /** straatnamen en verkeer; het wegennet kan later komen dan dit land */
  wegen() {
    const { M } = this,
      W = M.wegennet;
    if (this.net && W) {
      W.erbij(this.net);
      M.wegErbij?.(W);
      this.net = null;
      for (const q of this.grond.vakken)
        if (q.d && !q.strepen && M.strepen) {
          q.strepen = true;
          this.strepen(q);
        }
    }
    // wegen in het noordelijke land die ophielden bij de rand, gaan nu verder; dat land kan ook later komen
    if (this.verder && !this.net && M.noord?.begin !== undefined) {
      for (const [i, richting] of this.verder) W.wegen[M.noord.begin + i].richting = richting;
      W.vergeet();
      this.verder = null;
      // dat land hield een eind voor de rand op: de strook langs dit land doet nu ook mee
      const v = M.buiten.vlakten.find((q) => q.west === NOORD[0] && q.noord === -NOORD[1]),
        rand = [v.west, v.rand[1], v.rand[0] + 1, this.grond.noord];
      M.buiten.vlakten.push(Object.assign(Object.create(Object.getPrototypeOf(v)), v, { rand, kaart() {} }));
    }
  }
  strepen(q) {
    const { M, grond: G } = this,
      binnen = (x, z) => G.vak(x, z) === q && G.heeft(x, z) && G.soort(x, z) === WEG;
    M.strepen.erbij(
      M.wegennet,
      M.wegennet.wegen.filter((w) => w.P.some(([x, z]) => G.ver(q, x, z) < 60)),
      binnen,
    );
  }
  /**
   * Het gras om je heen haalt zijn kleur en soort uit een plaatje. Een vak is een kilometer breed en je kunt op de naad staan,
   * dus tekenen we de vakken in de buurt over op een klein venster dat met je meeschuift.
   */
  venster({ x, y, z }) {
    const { M } = this,
      U = M.G.grond;
    if (!U) return;
    const bij = y < 30 ? this.bronnen(x, z) : [];
    if (!bij.some((b) => b.kern)) return this.gewoon();
    if (this.v && !this.verouderd && Math.max(Math.abs(this.v[0] - x), Math.abs(this.v[1] - z)) < VENSTER / 4) return;
    this.verouderd = false;
    this.v = [Math.round(x), Math.round(z)];
    const w = this.v[0] - VENSTER / 2,
      n = VENSTER / 2 - this.v[1];
    this.doel ||= new Overtrek(VENSTER * VPM);
    this.doel.teken(M.R, bij, [w, n, VENSTER, VENSTER]);
    U.tFotoN.value = this.doel.foto.texture;
    U.tStofN.value = this.doel.stof.texture;
    U.uFN.value = new T.Vector4(w, n, 1 / VENSTER, 1 / VENSTER);
    U.uNoord.value = 2;
  }
  /** ver van dit land: het gras kijkt naar dezelfde plaatjes als de grond */
  gewoon() {
    const { G, U } = this.M;
    this.v = null;
    for (const n in G.grond) G.grond[n].value = U[n].value;
  }
  /** de plaatjes van de grond die een stuk van het venster kunnen vullen; het land in het noorden hoort er ook bij */
  bronnen(x, z) {
    const { M, grond: G } = this,
      uit = [],
      N = NOORD;
    if (M.noord?.klaar && x > N[0] - VENSTER && z < N[3] + VENSTER)
      uit.push({ foto: M.U.tFotoN.value, stof: M.U.tStofN.value, hoek: [N[0], -N[1], BLAD, BLAD] });
    for (const q of G.vakken)
      if (q.lap && G.ver(q, x, z) < VENSTER) uit.push({ foto: q.foto, stof: q.stof, hoek: q.hoek, kern: true });
    return uit;
  }
  /** op de minikaart; x en z in het midden, s beeldpunten per meter, half zo breed als het vlak */
  kaart(c, x, z, s, half) {
    if (!this.plaat) {
      this.plaat = new Image();
      this.plaat.src = this.M.L.url('kern/kaart.webp');
    }
    const G = this.grond,
      [west, , oost, noord] = G.rand;
    if (this.plaat.naturalWidth)
      c.drawImage(this.plaat, half + (west - x) * s, half - (noord + z) * s, (oost - west) * s, G.hoog * G.maat * s);
  }
}

/** tekent stukken van plaatjes over op een kleiner plaatje: een voor de kleur en een voor de stof */
class Overtrek {
  constructor(n) {
    const soort = (m) =>
      new T.WebGLRenderTarget(n, n, {
        depthBuffer: false,
        ...m,
      });
    this.foto = soort({
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      magFilter: T.LinearFilter,
    });
    this.stof = soort({ minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.sc = new T.Scene();
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const mat = (naam) =>
      new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        depthTest: false,
        depthWrite: false,
        uniforms: { t: { value: null }, uDoel: { value: new T.Vector4() }, uVan: { value: new T.Vector4() } },
        vertexShader: `in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader:
          KOP +
          `uniform sampler2D t;uniform vec4 uDoel,uVan;in vec2 v;out vec4 o;
          void main(){
            // v.y=0 is rij 0 van het doel en dat is het noorden, net als in de plaatjes zelf
            vec2 p=vec2(uDoel.x+v.x*uDoel.z,uDoel.y-v.y*uDoel.w),u=vec2(p.x-uVan.x,uVan.y-p.y)/uVan.zw;
            if(any(greaterThan(abs(u-.5),vec2(.5))))discard;
            o=${naam === 'foto' ? 'textureLod(t,u,0.)' : 'texelFetch(t,ivec2(u*vec2(textureSize(t,0))),0)'};
          }`,
      });
    this.o = { foto: new T.Mesh(g, mat('foto')), stof: new T.Mesh(g, mat('stof')) };
    for (const o of Object.values(this.o)) o.frustumCulled = false;
  }
  teken(R, bronnen, doel) {
    const was = R.getRenderTarget(),
      auto = R.autoClear,
      kleur = R.getClearColor(new T.Color()),
      dek = R.getClearAlpha();
    R.autoClear = false;
    R.setClearColor(0, 0);
    for (const naam of ['foto', 'stof']) {
      const o = this.o[naam],
        u = o.material.uniforms;
      R.setRenderTarget(this[naam]);
      R.clear();
      this.sc.children = [o];
      bronnen.forEach((b, i) => {
        u.t.value = b[naam];
        u.uDoel.value.set(...doel);
        u.uVan.value.set(...b.hoek);
        o.material.uniformsNeedUpdate = true;
        // de kleinere plaatjes maken kan een keer, na het laatste stuk
        this[naam].texture.generateMipmaps = naam === 'foto' && i === bronnen.length - 1;
        R.render(this.sc, this.cam);
      });
    }
    R.setRenderTarget(was);
    R.setClearColor(kleur, dek);
    R.autoClear = auto;
  }
}
