// De grote stal in beeld: haalt de dichte kopgevels uit de wereld en zet er de stal uit bouw/grotestal.py voor in de plaats, met
// schuifdeuren, gaas waar de zon door valt, lichtplaten, koeien en eigen licht binnen. Waar je rijdt weet grotestal.js.
import * as T from 'three';
import { KOP, LICHT, VLAKTE } from './glsl.js';
import { wereldVert } from './wereld.js';
import { hooi, HALM } from './hooi.js';
import { Grotestal } from './grotestal.js';
import { erbijHal } from './schuurhal.js';
import { Stallicht } from './grotestallicht.js';
import { Vee } from './grotestalvee.js';

const DICHTBIJ = 150, // vanaf hier zie je wat er binnen staat
  VERF = 27, // lagen in de stapel materialen van motor.js; vanaf 64 zijn het ramen en deuren
  MUREN = ['damwand', 'beton'];

const frag =
  KOP +
  LICHT +
  VLAKTE +
  HALM +
  `
    in vec3 vP,vN,vK;
    in vec2 vU;
    in float vA;
    flat in float vL;
    flat in vec2 vM;
    uniform sampler2D tZij;
    out vec4 o;
    /** licht van binnen op deze kant, en van buiten op de achterkant */
    vec3 binnenkant(vec3 N){
      vec4 a,b;
      plek(vP+N*.6,a,b);
      return omgevingp(N,a,b);
    }
    vec3 achterkant(vec3 N){
      float zl=max(dot(-N,uZon),0.);
      return omgeving(-N)+EZ*(zl>0.?zl*zonvrij(vP-N*.5,-N):0.);
    }
    void main(){
      vec3 N=normalize(vN),V=normalize(uOog-vP),c;
      float d=distance(vP,uOog);
      if(vL<.5){
        // windbreekgaas: je kijkt er half doorheen, en de draden lichten op door de zon erachter
        vec2 w=vU*240.,f=fwidth(w),q=abs(fract(w)-.5)*2.;
        float dek=mix(max(smoothstep(.30,.55,q.x),smoothstep(.30,.55,q.y)),.56,smoothstep(.35,1.1,max(f.x,f.y)));
        dek=mix(dek,1.,pow(1.-abs(dot(N,V)),3.)*.8);
        if(dek<ign(gl_FragCoord.xy+vec2(7.,3.)))discard;
        c=vec3(.15,.23,.175)*(achterkant(N)+binnenkant(N)*uDaglicht.z)*PI1*(.8+.3*texture(tRuis,vU*.13).r);
      } else if(vL<1.5){
        // lichtplaat: melkachtige golfplaat, met wat aanslag
        float golf=.5+.5*sin(vU.x*35.5),vuil=smoothstep(.35,.8,texture(tRuis,vP.xz*.17).r)*.45+.25*smoothstep(1.2,1.65,vU.y);
        c=mix(vec3(.80,.86,.75),vec3(.45,.50,.26),vuil)*.40*(achterkant(N)+binnenkant(N)*uDaglicht.z)*PI1*(.70+.30*golf);
      } else if(vL<2.5)c=vec3(.62,.63,.60)*binnenkant(N)*PI1+vec3(1.,.88,.68)*vK*3.4*uDaglicht.z;
      else{
        // hooi en stro
        bool spriet=vL>4.5;
        vec3 a=texture(tZij,vU,spriet?3.:0.).rgb,B=N;
        float l=dot(a,vec3(.3,.6,.1));
        if(spriet)a=mix(a*2.3,vec3(.42,.35,.19),.35);
        else if(d<40.)B=halmbult(N,vP,l,d);
        a=halmkleur(a,l,vP,step(3.5,vL),.5)*vK;
        float zl=dot(N,uZon)>-.18?zonvrij(vP,N)*voerschaduw(vP+N*.04,.00006):0.;
        c=halmlicht(a,vP,B,N,V,zl,vA*voerao(vP));
      }
      o=vec4(klaar(c,vP),1.);
    }
  `;

export class Grotestalbeeld {
  /** haalt alles op en zet de stal open; geeft hem terug */
  static async laad(M) {
    const { L, I } = M,
      m = await L.json('grotestal.json'),
      S = new Grotestal(m),
      // het blok van de wereld waar de dichte stal in zit
      [x, z] = S.midden,
      half = I.blok / 2,
      [naam, oud] = Object.entries(I.delen)
        .flatMap(([n, l]) => l.map((q) => [n, q]))
        .find(([, q]) => Math.abs(q[3] - x) <= half && Math.abs(q[4] + z) <= half),
      namen = Object.keys(m.stukken),
      [[blok], delen, licht, halm] = await Promise.all([
        L.bin(naam + '.bin', [oud]),
        L.bin('grotestal.bin', Object.values(m.stukken)),
        L.bin('grotestal_licht.bin'),
        hooi(M),
      ]);
    return new Grotestalbeeld(M, S, blok, Object.fromEntries(namen.map((n, i) => [n, delen[i]])), licht, halm);
  }
  constructor(M, stal, blok, delen, licht, halm) {
    Object.assign(this, { M, stal });
    this.snoei(blok);
    if (!M.vervang(blok.cx, blok.cy, blok)) throw new Error('de stal staat niet in de wereld');
    this.los = []; // wat er alleen binnen is: dat tekenen we dichtbij, als je naar binnen kunt kijken
    const { W, sch, voertuigen } = M,
      stof = (c, side) =>
        new T.RawShaderMaterial({
          glslVersion: T.GLSL3,
          vertexShader: wereldVert,
          fragmentShader: frag,
          uniforms: { ...M.U, tZij: { value: halm.zij }, uBlok: { value: c } },
          side,
        }),
      /** uit de lijst van de wereld, zodat we zelf bepalen wanneer dit te zien is; met = ook de schaduw */
      apart = (deel, met) => {
        const o = met ? M.blok(deel) : W.voegToe(deel, deel.ng);
        W.blokken.splice(W.blokken.indexOf(o), 1);
        this.los.push(o);
        if (met) this.los.push(sch.children.at(-1));
        return o;
      };
    M.blok(delen.romp);
    W.voegToe(delen.wand, delen.wand.ng);
    apart(delen.binnen, true);
    // de spullen hoeven niet in de spiegeling van je lak, net als alles in voertuigen
    voertuigen.add(apart(delen.erin, true));
    for (const [o, side] of [
      [apart(delen.stro, true), T.DoubleSide],
      [apart(delen.eigen), T.FrontSide],
    ]) {
      o.material = stof(o.userData.c, side);
      voertuigen.add(o);
    }
    // de latten geven alleen schaduw: zo valt er een deel van de zon naar binnen, zoals door het gaas
    W.groep.remove(apart(delen.lat, true));
    this.deuren = stal.m.deuren.map(([, , kant], i) => {
      const o = M.blok(delen['deur' + i]),
        { c, bol } = o.userData;
      // ook open moet hij in beeld blijven
      bol.expandByScalar(stal.m.blad);
      o.geometry.boundingSphere.radius += stal.m.blad;
      return { c, kant, x: c.x, z: c.z };
    });
    this.zetDeuren();
    this.zetLicht(new Uint8Array(licht));
    stal.maakOpen(M.terrein);
    for (const b of M.G.rooi((x, z) => stal.kaal(x, z))) stal.stamWeg(b.x, b.z, M.terrein);
    const koers = Math.atan2(-stal.sz, stal.sx);
    /** waar de koeien staan, voor beeld en geluid */
    this.koeien = stal.m.koeien.map(([s, l, g, houding], i) => [
      ...stal.uit(s, l),
      koers + (g * Math.PI) / 180,
      0.96 + ((i * 7) % 10) / 100,
      houding,
    ]);
    this.vee = new Vee(M, this.koeien);
    voertuigen.add(this.vee.g);
    sch.add(this.vee.sch);
    this.los.push(this.vee.g, this.vee.sch);
    erbijHal(M.terrein, stal);
    M.leven.push(this);
    M.schp = null;
    M.laatst[0] = 1e9;
  }
  /** haalt de kopgevels en de westwand uit het blok: die vlakken klappen dicht tot niets */
  snoei(b) {
    const { M, stal: S } = this,
      { s0, s1, l0, l1 } = S,
      P = new Int16Array(b.p),
      N = new Int8Array(b.n),
      K = new Uint8Array(b.k),
      I = b.breed ? new Uint32Array(b.i) : new Uint16Array(b.i),
      muur = MUREN.map((n) => M.I.lagen.indexOf(n)),
      plek = (k) => S.in(b.cx + P[k * 4] * 0.01, -b.cy + P[k * 4 + 2] * 0.01);
    for (let t = 0; t < I.length; t += 3) {
      const k = I[t],
        [s, l] = plek(k),
        laag = K[k * 4 + 3];
      if (s < s0 - 1 || s > s1 + 1 || l < l0 - 1 || l > l1 + 1) continue;
      if (!muur.includes(laag) && laag !== VERF && laag < 64) continue;
      // alleen rechte vlakken: de schuine randen van het dak blijven
      const nx = N[k * 4] / 127,
        nz = N[k * 4 + 2] / 127,
        ns = nx * S.sx + nz * S.sz,
        nl = nx * S.lx + nz * S.lz;
      if (Math.max(Math.abs(ns), Math.abs(nl), Math.abs(N[k * 4 + 1] / 127)) < 0.98) continue;
      const Q = [plek(k), plek(I[t + 1]), plek(I[t + 2])];
      if (
        Q.every((q) => q[1] < l0 + 0.45) ||
        Q.every((q) => q[1] > l1 - 0.35) ||
        (laag === muur[0] && ns < -0.98 && Q.every((q) => q[0] < s0 + 0.3))
      )
        I[t + 1] = I[t + 2] = I[t];
    }
  }
  zetLicht(d) {
    const { U } = this.M,
      { stal: S } = this,
      m = S.m.licht,
      [ns, nz, nl] = m.maat,
      [cs, cz, cl] = m.cel;
    this.licht = new Stallicht(d, m, S);
    const t = (this.vak = new T.Data3DTexture(this.licht.A, ...this.licht.maat));
    t.format = T.RGBAFormat;
    t.minFilter = t.magFilter = T.LinearFilter;
    t.wrapS = t.wrapT = t.wrapR = T.ClampToEdgeWrapping;
    t.unpackAlignment = 1;
    U.tBin.value = t;
    U.uBin.value.set(...S.uit(...m.hoek), S.sx, S.sz);
    U.uBinM.value.set(1 / (ns * cs), 1 / (nz * cz), 1 / (nl * cl), 1);
    // de muren tellen tot halverwege: zo is de binnenkant droog en de buitenkant niet
    U.uBinB.value.set(
      (S.s0 + 0.04 - m.hoek[0]) / (ns * cs),
      (S.s1 - 0.03 - m.hoek[0]) / (ns * cs),
      (S.l0 + 0.01 - m.hoek[1]) / (nl * cl),
      (S.l1 - 0.01 - m.hoek[1]) / (nl * cl),
    );
    const [a, b] = S.m.poort;
    U.uBinP.value.set((a + b) / 2 - m.hoek[0], (b - a) / 2, S.l0 - m.hoek[1], S.l1 - m.hoek[1]);
    this.lichtBij();
  }
  lichtBij() {
    const { uZon, uZonkleur, uStrooi, uRegen } = this.M.U;
    if (this.licht.bij(uZon.value, uZonkleur.value, uStrooi.value, uRegen.value)) this.vak.needsUpdate = true;
  }
  zetDeuren() {
    const { stal: S } = this,
      weg = S.open * (S.m.blad - 0.02);
    for (const q of this.deuren) {
      q.c.x = q.x + S.sx * weg * q.kant;
      q.c.z = q.z + S.sz * weg * q.kant;
    }
    // de zon valt verder of minder ver naar binnen: vraag om een nieuwe schaduwkaart, die groeit dan in een paar beelden
    this.M.schZon = null;
  }
  // ---- wat de motor van alles wat beweegt wil weten ----
  bij(oog) {
    const { midden, stand } = this.stal,
      d = Math.hypot(oog.x - midden[0], oog.z - midden[1]),
      zie = d < DICHTBIJ && (stand > 0 || this.stal.binnen(oog.x, oog.z));
    if (zie !== this.zie) for (const o of this.los) o.visible = zie;
    this.zie = zie;
    if (zie) this.vee.bij(oog);
    this.M.U.uBinM.value.w = d < DICHTBIJ * 2 ? 1 + this.stal.open : 0;
    if (d < DICHTBIJ) this.lichtBij();
  }
  raak(x, z) {
    return this.stal.raak(x, z);
  }
}
