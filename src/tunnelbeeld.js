// De tunnels onder het spoor in Bilthoven in beeld: de weg naar beneden, keermuren, brugdekken, hekken en lampen. De maten komen
// uit tunnels.js. De grond ernaast blijft van omgeving.js, die er een opening voor vrijhoudt.
import * as T from 'three';
import { BETON, KOP, LICHT } from './glsl.js';
import { JAAR } from './seizoen.js';

const STAP = 1, // meter tussen twee doorsneden
  VER = 1100,
  FIJN = 260, // hekken zie je verder weg niet meer
  DIK = 1.1, // van een brugdek
  RAND = 0.35, // breedte van de betonnen rand langs de bak
  HOOG = 0.22, // en hoeveel hij boven de grond uitsteekt
  HEK = 1.05,
  GROND = -0.02,
  WEG = 0,
  PAD = 1,
  PLEIN = 2,
  MUUR = 3,
  KAP = 4,
  BLOK = 5,
  STAAL = 6,
  LAMP = 7;
const vert =
  KOP +
  `
    in vec3 position,a_n;
    in vec4 a_q;
    in float a_k;
    in vec2 a_r;
    uniform mat4 viewMatrix,projectionMatrix;
    out vec3 vP,vN;
    out vec4 vQ;
    out vec2 vR;
    flat out float vK;
    void main(){
      vP=position;
      vN=a_n;
      vQ=a_q;
      vR=a_r;
      vK=a_k;
      gl_Position=projectionMatrix*(viewMatrix*vec4(position,1.));
    }
  `;
/** n = aantal brugdekken */
const frag = (n) =>
  KOP +
  LICHT +
  JAAR +
  BETON +
  `
    in vec3 vP,vN;
    in vec4 vQ; // meters rechts van de as, meters langs de as, linkerrand en rechterrand van de bak
    in vec2 vR; // de richting naar rechts
    flat in float vK;
    uniform sampler2DArray tLaag;
    uniform vec4 uDek[${n}];
    uniform float uDekB[${n}];
    out vec4 o;
    // hoeveel meter buiten het dichtstbijzijnde brugdek
    float naastdek(vec2 x){
      float d=99.;
      for(int i=0;i<${n};i++)
        if(distance(x,uDek[i].xy)<30.)d=min(d,abs(dot(x-uDek[i].xy,vec2(-uDek[i].w,uDek[i].z)))-uDekB[i]);
      return d;
    }
    float lijn(float q,float b){
      float f=fwidth(vQ.x)*.7+.004;
      return smoothstep(b+f,b-f,abs(q))*min(1.,b*2./f);
    }
    float stuk(float per,float aan){
      float d=fract(vQ.y/per),f=fwidth(vQ.y)/per,h=aan/per;
      return mix(smoothstep(h+f,h-f,abs(d-.5)*2.),h,smoothstep(.2,.6,f));
    }
    vec3 laag(vec2 u,float s){
      return texture(tLaag,vec3(u,s),LB).rgb;
    }
    void main(){
      vec3 N=normalize(vN),V=normalize(uOog-vP);
      if(vK>4.5&&dot(N,V)<0.)N=-N;
      float af=distance(vP,uOog),diep=max(0.,-vP.y),nd=naastdek(vP.xz);
      vec4 r=texture(tRuis,vP.xz*.9),r2=texture(tRuis,vP.xz*.021);
      vec2 u=vP.xz*vec2(.4,-.4);
      vec3 a;
      float vloer=step(vK,2.5);
      if(vK<.5){
        vec3 as=laag(u,16.)/max(textureLod(tLaag,vec3(u,16.),12.).rgb,vec3(.004));
        a=vec3(.105,.106,.104)*mix(vec3(1.),as,smoothstep(120.,15.,af))*(.88+.24*r.b);
        // vQ.w is hier de kant van de rijbaan: twee stroken met een streep ertussen
        float m=(vQ.z+vQ.w)*.5,w=max(lijn(vQ.x-m,.06)*stuk(6.,3.),max(lijn(vQ.x-m+3.35,.06),lijn(vQ.x-m-3.35,.06)));
        a=mix(a,vec3(.60),w*.85*smoothstep(.2,.45,r.g*.6+r2.r*.6));
      }
      else if(vK<1.5)a=laag(u*1.1,18.)*vec3(1.05,.80,.76);
      else if(vK<2.5){
        // het fietspad rood, en links en rechts tegels voor wie loopt
        float b=vQ.w-vQ.z,p=(vQ.x-vQ.z)/b;
        a=mix(laag(u*1.1,20.)*.8,laag(u*1.1,18.)*vec3(1.05,.80,.76),smoothstep(.29,.30,p)*smoothstep(.86,.85,p));
      }
      else if(vK<3.5)a=vec3(.33,.32,.30)*betonmuur(vQ.y,vP.y-vQ.x,-vQ.x);
      else if(vK<4.5)a=vec3(.30,.29,.27)*liggers(vP.xz*mat2(.92,.39,-.39,.92));
      else if(vK<5.5)a=vec3(.36,.35,.33)*(.82+.36*r.r);
      else if(vK<6.5)a=vec3(.10,.115,.125);
      else a=vec3(.8);
      // hoeveel lucht je van hieruit ziet: weinig onder een brug, en onderin de bak minder dan bovenaan
      float open=vK>4.5&&vP.y>-.1?1.:smoothstep(-4.5,7.,nd)*mix(1.,.74,smoothstep(0.,5.5,diep));
      if(uJaar.y+uJaar.z>0.&&vK<5.5){
        float s=sneeuwdek(vP,N,vloer*.6)*smoothstep(.3,.7,open)*step(.4,N.y);
        a=mix(a,SNEEUW,s);
      }
      // de zon: gaat de straal door de opening naar buiten, of raakt hij een muur of een brug
      float zon=max(dot(N,uZon),0.);
      if(zon>0.&&diep>.02&&vK<5.5){
        vec2 S=uZon.xz/max(uZon.y,.03)*diep;
        float q=vK>2.5&&vK<3.5?(vQ.z>0.?0.:vQ.w):vQ.x,o2=q+dot(S,vR),l=vQ.z,rr=vQ.w,z=.05+.04*length(S);
        if(vK>2.5&&vK<3.5){
          // een muur: vQ.z = 1 voor links en -1 voor rechts, vQ.w = hoe breed de bak hier is
          float weg=dot(S,vR)*vQ.z;
          zon*=smoothstep(vQ.w+z,vQ.w-z,weg);
        }
        else if(vK<2.5)zon*=smoothstep(l-z,l+z,o2)*smoothstep(rr+z,rr-z,o2);
        zon*=smoothstep(-z,z,naastdek(vP.xz+S));
      }
      if(vK>3.5&&vK<4.5)zon=0.;
      vec3 E=EZ*zon*voerschaduw(vP,0.)+omgeving(N)*mix(.16,1.,open)*voerao(vP);
      // lampen onder de brug, die altijd branden
      E+=vec3(1.,.93,.80)*(.55+.45*max(0.,vK<4.5&&vK>3.5?.2:N.y+.4))*1.15*smoothstep(3.5,-1.5,nd)*step(.5,diep);
      vec3 c=a*(E+kunstlicht(vP,N))*PI1;
      if(vK>6.5)c=vec3(1.,.94,.82)*2.2;
      c*=1.-.26*uRegen*vloer*open;
      o=vec4(klaar(c,vP),1.);
    }
  `;

class Vlakken {
  constructor() {
    Object.assign(this, { P: [], N: [], Q: [], K: [], R: [], I: [] });
  }
  punt(p, n, soort, q, r) {
    this.P.push(...p);
    this.N.push(...n);
    this.Q.push(...q);
    this.K.push(soort);
    this.R.push(...r);
    return this.K.length - 1;
  }
  /** vier hoeken op rij; de voorkant wijst naar n. N en Q mogen per hoek anders zijn */
  vlak(H, n, soort, Q = [0, 0, 0, 0], r = [1, 0]) {
    const [a, b, c] = H,
      u = b.map((v, i) => v - a[i]),
      w = c.map((v, i) => v - a[i]),
      k = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
      om = k[0] * n[0] + k[1] * n[1] + k[2] * n[2] < 0,
      i = H.map((p, j) => this.punt(p, n, soort, Array.isArray(Q[0]) ? Q[j] : Q, Array.isArray(r[0]) ? r[j] : r));
    this.I.push(...(om ? [i[0], i[2], i[1], i[0], i[3], i[2]] : [i[0], i[1], i[2], i[0], i[2], i[3]]));
  }
  /** een balk van a naar b (allebei [x, z]), breed naar rechts, tussen twee hoogtes; [bij a, bij b] als hij schuin loopt */
  balk([ax, az], [bx, bz], breed, y0, y1, soort, onder = true) {
    const l = Math.hypot(bx - ax, bz - az) || 1,
      n = [(-(bz - az) / l) * breed, ((bx - ax) / l) * breed],
      m = [n[0] / breed, 0, n[1] / breed],
      om = m.map((v) => -v),
      e = [(bx - ax) / l, 0, (bz - az) / l],
      p = (x, z, k, y) => [x + n[0] * k, y[x === bx && z === bz ? 1 : 0] ?? y, z + n[1] * k];
    this.vlak([p(ax, az, 0, y1), p(bx, bz, 0, y1), p(bx, bz, 1, y1), p(ax, az, 1, y1)], [0, 1, 0], soort);
    this.vlak([p(ax, az, 1, y0), p(bx, bz, 1, y0), p(bx, bz, 1, y1), p(ax, az, 1, y1)], m, soort);
    this.vlak([p(ax, az, 0, y0), p(bx, bz, 0, y0), p(bx, bz, 0, y1), p(ax, az, 0, y1)], om, soort);
    this.vlak([p(bx, bz, 0, y0), p(bx, bz, 1, y0), p(bx, bz, 1, y1), p(bx, bz, 0, y1)], e, soort);
    this.vlak(
      [p(ax, az, 0, y0), p(ax, az, 1, y0), p(ax, az, 1, y1), p(ax, az, 0, y1)],
      e.map((v) => -v),
      soort,
    );
    if (onder) this.vlak([p(ax, az, 0, y0), p(bx, bz, 0, y0), p(bx, bz, 1, y0), p(ax, az, 1, y0)], [0, -1, 0], soort);
  }
  /** een veelhoek [x, z, x, z ...] plat op hoogte y, met de voorkant naar boven of naar onder */
  plat(V, y, op, soort) {
    const C = [];
    for (let i = 0; i < V.length; i += 2) C.push(new T.Vector2(V[i], V[i + 1]));
    const i = C.map((p) => this.punt([p.x, y, p.y], [0, op, 0], soort, [0, 0, 0, 0], [1, 0]));
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(C, [])) {
      const k = (C[b].x - C[a].x) * (C[c].y - C[a].y) - (C[b].y - C[a].y) * (C[c].x - C[a].x);
      // in de wereld wijst z naar het zuiden: linksom op de kaart is van onderen gezien
      this.I.push(...(k * op < 0 ? [i[a], i[b], i[c]] : [i[a], i[c], i[b]]));
    }
  }
  maak() {
    const g = new T.BufferGeometry(),
      zet = (naam, A, n) => g.setAttribute(naam, new T.BufferAttribute(new Float32Array(A), n));
    zet('position', this.P, 3);
    zet('a_n', this.N, 3);
    zet('a_q', this.Q, 4);
    zet('a_k', this.K, 1);
    zet('a_r', this.R, 2);
    g.setIndex(this.I);
    g.computeBoundingSphere();
    return g;
  }
}

export class Tunnelbeeld {
  /** W = Tunnels uit tunnels.js */
  constructor(M, W) {
    this.M = M;
    this.g = new T.Group();
    M.sc.add(this.g);
    const dek = W.T.flatMap((t) => t.dek),
      mat = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        uniforms: {
          ...M.U,
          uDek: { value: dek.map(([x, z, dx, dz]) => new T.Vector4(x, z, dx, dz)) },
          uDekB: { value: dek.map((q) => q[4]) },
        },
        vertexShader: vert,
        fragmentShader: frag(dek.length),
      });
    this.L = W.T.map((t) => {
      const V = new Vlakken(),
        H = new Vlakken();
      this.bak(W, t, V, H);
      this.dekken(t, V, H);
      const [grof, fijn] = [V, H].map((q) => {
        const o = new T.Mesh(q.maak(), mat);
        o.matrixAutoUpdate = false;
        o.renderOrder = 5;
        this.g.add(o);
        return o;
      });
      return { grof, fijn, bol: grof.geometry.boundingSphere };
    });
  }
  get driehoeken() {
    return this.L.reduce((n, q) => n + (q.grof.geometry.index.count + q.fijn.geometry.index.count) / 3, 0);
  }
  bij(oog) {
    for (const { grof, fijn, bol } of this.L) {
      const d = Math.hypot(bol.center.x - oog.x, oog.y, bol.center.z - oog.z) - bol.radius;
      grof.visible = d < VER;
      fijn.visible = d < FIJN;
    }
  }
  /** de vloer, de muren met hun rand, en de hekken */
  bak(W, t, V, H) {
    const n = Math.round(t.lang / STAP),
      S = Array.from({ length: n + 1 }, (_, i) => {
        const p = W.snede(t, (i / n) * t.lang),
          dw = [-p.dz, p.dx], // naar rechts
          op = (o) => [p.x + dw[0] * o, p.z + dw[1] * o],
          onder = (o) => {
            const [x, z] = op(o);
            return t.dek.some(([u, v, dx, dz, h]) => Math.abs((x - u) * -dz + (z - v) * dx) < h);
          };
        return { ...p, s: (i / n) * t.lang, dw, op, onder };
      }),
      p3 = ([x, z], y) => [x, y, z];
    for (let i = 0; i < n; i++) {
      const [a, b] = [S[i], S[i + 1]],
        pad = Math.max(a.r - a.g, b.r - b.g) > 0.02,
        R = [a.dw, b.dw, b.dw, a.dw],
        vloer = (k, m, y, soort) =>
          V.vlak(
            [p3(a.op(a[k]), a[y]), p3(b.op(b[k]), b[y]), p3(b.op(b[m]), b[y]), p3(a.op(a[m]), a[y])],
            [0, 1, 0],
            soort,
            [
              [a[k], a.s, a.l, soort === WEG ? a.g : a.r],
              [b[k], b.s, b.l, soort === WEG ? b.g : b.r],
              [b[m], b.s, b.l, soort === WEG ? b.g : b.r],
              [a[m], a.s, a.l, soort === WEG ? a.g : a.r],
            ],
            R,
          );
      vloer('l', 'g', 'y', t.soort ? PLEIN : WEG);
      if (pad) {
        vloer('g', 'r', 'yf', PAD);
        this.muur(V, a, b, 'g', a.y, b.y, a.yf + 0.12, b.yf + 0.12, -1, a.g - a.l);
        // een lage rand met een hek tussen de rijbaan en het pad
        if (a.yf - a.y > 0.3) {
          V.balk(a.op(a.g), b.op(b.g), 0.18, [a.yf, b.yf], [a.yf + 0.12, b.yf + 0.12], BLOK, false);
          this.hek(H, a.op(a.g + 0.09), b.op(b.g + 0.09), a.yf + 0.12, b.yf + 0.12, i);
        }
      }
      for (const kant of ['l', 'r']) {
        const l = kant === 'l',
          y = l || !pad ? 'y' : 'yf',
          om = l ? 1 : -1;
        this.muur(V, a, b, kant, a[y], b[y], 0, 0, om, a.r - a.l);
        if (Math.max(a[y], b[y]) > -0.1 || (a.onder(a[kant]) && b.onder(b[kant]))) continue;
        // de rand ligt net buiten de opening
        const uit = l ? -RAND : 0,
          A = a.op(a[kant] + uit),
          B = b.op(b[kant] + uit);
        V.balk(A, B, RAND, GROND, HOOG, BLOK, false);
        if (Math.max(a[y], b[y]) < -0.45)
          this.hek(H, a.op(a[kant] + uit + RAND / 2), b.op(b[kant] + uit + RAND / 2), HOOG, HOOG, i);
      }
    }
  }
  /** kant = welke maat van de doorsnede, om = 1 als de voorkant naar rechts wijst; breed = van muur tot muur */
  muur(V, a, b, kant, ya, yb, ha, hb, om, breed) {
    if (Math.max(ha - ya, hb - yb) < 0.02) return;
    const A = a.op(a[kant]),
      B = b.op(b[kant]),
      Q = [
        [ya, a.s, om, breed],
        [yb, b.s, om, breed],
        [yb, b.s, om, breed],
        [ya, a.s, om, breed],
      ];
    V.vlak(
      [
        [A[0], ya, A[1]],
        [B[0], yb, B[1]],
        [B[0], hb, B[1]],
        [A[0], ha, A[1]],
      ],
      [a.dw[0] * om, 0, a.dw[1] * om],
      MUUR,
      Q,
      [a.dw, b.dw, b.dw, a.dw],
    );
  }
  /** twee buizen en om de twee meter een paal */
  hek(H, A, B, ya, yb, i) {
    for (const h of [0.5, HEK - 0.06]) {
      // de buis loopt met de helling mee
      H.balk(A, B, 0.045, [ya + h, yb + h], [ya + h + 0.045, yb + h + 0.045], STAAL, false);
    }
    if (i % 2) return;
    const l = Math.hypot(B[0] - A[0], B[1] - A[1]);
    H.balk(A, [A[0] + ((B[0] - A[0]) / l) * 0.05, A[1] + ((B[1] - A[1]) / l) * 0.05], 0.05, ya, ya + HEK, STAAL, false);
  }
  /** de brugdekken: de onderkant, een balk langs elke open kant, en lampen eronder */
  dekken(t, V, H) {
    for (const k of t.kap) V.plat(k, -DIK, -1, KAP);
    for (const [x, z, dx, dz, h] of t.dek) {
      const nx = -dz,
        nz = dx;
      for (const kap of t.kap)
        for (const om of [1, -1]) {
          // de hoeken van het dek op deze rand
          const L = [];
          for (let i = 0; i < kap.length; i += 2) {
            const d = (kap[i] - x) * nx + (kap[i + 1] - z) * nz;
            if (Math.abs(d - om * h) < 0.06) L.push((kap[i] - x) * dx + (kap[i + 1] - z) * dz);
          }
          if (L.length < 2) continue;
          const [s0, s1] = [Math.min(...L) - 0.4, Math.max(...L) + 0.4],
            op = (s, d) => [x + dx * s + nx * d, z + dz * s + nz * d],
            d = om > 0 ? h - 0.4 : -h;
          V.balk(op(s0, d), op(s1, d), 0.4, -DIK - 0.15, HOOG, BLOK);
          for (let s = s0; s < s1 - 0.5; s += 2) {
            const e = Math.min(s1, s + 2);
            this.hek(H, op(s, d + 0.2), op(e, d + 0.2), HOOG, HOOG, 0);
          }
          // een rij lampen langs elke rand, net binnen de balk
          const lamp = om > 0 ? h - 1.6 : -h + 1.3;
          for (let s = s0 + 1.4; s < s1 - 1.8; s += 3)
            V.balk(op(s, lamp), op(s + 1.2, lamp), 0.16, -DIK - 0.08, -DIK, LAMP);
        }
    }
  }
}
