// De mensen in de Dorpskerk op zondag: een volle kerk met hoedjes, de dominee op de preekstoel en de man met de collectezak.
// Iedereen is verzonnen en lijkt op niemand. Wat er gebeurt staat in zondag.js; het licht hoort bij de zaal uit kerkbeeld.js.
import * as T from 'three';
import { KOP, LICHT } from './glsl.js';
import { BANKEN, PREEK } from './kerk.js';
import { Mensen } from './raadhuismens.js';
import { mensFrag, mensVert } from './raadhuisbeeld.js';
import { Voertuig } from './voertuig.js';
import { JOUWRIJ, PLAATS, RIJEN } from './zondag.js';

const HUID = [
    [0.52, 0.29, 0.2],
    [0.46, 0.25, 0.165],
    [0.56, 0.33, 0.24],
    [0.3, 0.15, 0.085],
    [0.13, 0.062, 0.036],
  ],
  HAAR = [
    [0.05, 0.028, 0.014],
    [0.32, 0.31, 0.29],
    [0.26, 0.155, 0.06],
    [0.17, 0.16, 0.15],
    [0.012, 0.01, 0.009],
  ],
  // zondagse kleren: donkere pakken, en jurken met wat meer kleur
  PAK = [
    [0.02, 0.022, 0.03],
    [0.035, 0.045, 0.08],
    [0.1, 0.1, 0.105],
    [0.075, 0.055, 0.04],
  ],
  JURK = [
    [0.05, 0.09, 0.2],
    [0.3, 0.05, 0.07],
    [0.06, 0.17, 0.12],
    [0.33, 0.24, 0.13],
    [0.24, 0.13, 0.27],
    [0.4, 0.37, 0.32],
    [0.035, 0.035, 0.04],
  ],
  HOED = [
    [0.45, 0.4, 0.3],
    [0.04, 0.07, 0.17],
    [0.36, 0.04, 0.06],
    [0.05, 0.05, 0.055],
    [0.55, 0.52, 0.48],
    [0.3, 0.16, 0.3],
    [0.08, 0.2, 0.15],
  ],
  ZWART = [0.018, 0.018, 0.021],
  KANSEL = 1.2, // de vloer van de preekstoel
  STOK = 1.12; // zo hoog houdt hij de stok

/** het licht van de kerk op mensen en dingen: ramen en kaarsen, zonder de zon op de vloer */
const licht = (ramen, lampen) => `
  uniform vec4 uRaam[${ramen}];
  uniform vec2 uKant[${ramen}];
  uniform vec3 uLamp[${lampen}];
  uniform vec3 uOogK;
  vec3 zaallicht(vec3 p,vec3 n,vec3 V,vec3 k,float glans,float ruw,float ao){
    vec3 L=mix(vec3(.62,.55,.45),vec3(.80,.78,.76),n.y*.5+.5)*.5*mix(vec3(.26,.26,.33),vec3(1.),uDaglicht.x),S=vec3(0.),R=reflect(-V,n);
    for(int i=0;i<${ramen};i++){
      vec3 d=uRaam[i].xyz-p;
      float q=dot(d,d)+.5;
      d/=sqrt(q);
      vec3 c=grauw(vec3(1.28,1.30,1.26))*uStrooi*uRaam[i].w/q*max(-dot(d.xz,uKant[i]),0.);
      L+=c*max(dot(n,d)*.75+.25,0.);
      S+=c*pow(max(dot(R,d),0.),ruw*.5);
    }
    for(int i=0;i<${lampen};i++){
      vec3 d=uLamp[i]-p;
      float q=dot(d,d)+.35;
      d/=sqrt(q);
      vec3 c=vec3(1.88,1.18,.63)*(1.+uDaglicht.z*.4)/q;
      L+=c*max(dot(n,d)*.8+.2,0.);
      S+=c*pow(max(dot(R,d),0.),ruw);
    }
    // tussen de banken is het donker
    ao*=mix(.4,1.,smoothstep(.1,1.,p.y));
    return k*L*ao+S*glans*ao;
  }
  vec4 uit(vec3 c){return vec4(afwerking(c*.36),1.);}
`;
const DINGVERT =
    KOP +
    `
      in vec3 position,a_n,c_kleur;in float a_k;in mat4 instanceMatrix;
      uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
      out vec3 vL,vN,vC;flat out int vK;
      void main(){
        mat4 m=modelMatrix*instanceMatrix;
        vec4 w=m*vec4(position,1.);
        vL=(uHuis*w).xyz;vN=mat3(uHuis)*(mat3(m)*a_n);vC=c_kleur;vK=int(a_k+.5);
        gl_Position=projectionMatrix*(viewMatrix*w);
      }
    `,
  dingfrag = (glsl) =>
    KOP +
    LICHT +
    glsl +
    `
      in vec3 vL,vN,vC;flat in int vK;out vec4 o;
      void main(){
        vec3 n=normalize(vN),V=normalize(uOogK-vL),k=vC*(.85+.3*texture(tRuis,vL.xz*7.+vL.y*3.).r);
        if(dot(n,V)<0.)n=-n;
        float g=.02;
        if(vK==1)k=vC*.3;                                  // band
        else if(vK==2)k=mix(vec3(.62,.5,.42),vC,.25);      // bloem
        else if(vK==3){k=vec3(.48,.26,.065);g=.9;}         // koper
        else if(vK==4)k=vec3(.29,.13,.05);                 // hout
        else if(vK==5)k=vec3(.26,.012,.03)*(.7+.9*pow(1.-abs(dot(n,V)),2.)); // fluweel
        else if(vK==6)k=vec3(.72,.70,.66);                 // wit linnen
        o=uit(zaallicht(vL,n,V,k,g,30.,1.));
      }
    `;

/** Een huid om ringen heen. ringen = [[midden, halve breedte x, halve breedte langs v, v, soort]], v = de tweede as van de ring */
class Ringen {
  constructor() {
    this.P = [];
    this.K = [];
    this.I = [];
  }
  bij(ringen, n = 14) {
    ringen.forEach(([c, a, b, v = [0, 0, 1], k = 0], j) => {
      const o = this.K.length;
      for (let i = 0; i < n; i++) {
        const h = (i / n) * 2 * Math.PI,
          [p, q] = [Math.cos(h) * a, Math.sin(h) * b];
        this.P.push(c[0] + p + v[0] * q, c[1] + v[1] * q, c[2] + v[2] * q);
        this.K.push(k);
        if (j) {
          const m = o + ((i + 1) % n);
          this.I.push(o + i - n, m - n, m, o + i - n, m, o + i);
        }
      }
    });
    return this;
  }
  klaar() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3));
    g.setIndex(this.I);
    g.computeVertexNormals();
    g.setAttribute('a_n', g.getAttribute('normal'));
    g.deleteAttribute('normal');
    g.setAttribute('a_k', new T.Float32BufferAttribute(this.K, 1));
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
    return g;
  }
}
const plat = (y, a, k, b = a * 1.12, z = 0) => [[0, y, z], a, b, [0, 0, 1], k];
/** hoedjes, gerekend vanaf de rand; b = breedte van de rand, h = hoogte van de bol */
const hoed = (b, h) =>
  new Ringen()
    .bij([
      plat(-0.02, 0.09),
      plat(-0.022, b),
      plat(-0.012, b + 0.004),
      plat(0, b - 0.03),
      plat(0.004, 0.107, 1),
      plat(0.036, 0.105, 1),
      plat(0.037, 0.105),
      plat(h * 0.8, 0.093),
      plat(h, 0.062),
      plat(h + 0.006, 0.002),
    ])
    .bij(
      [
        [[0.1, 0.0, 0.03], 0.004, 0.004, [0, 0, 1], 2],
        [[0.108, 0.018, 0.03], 0.03, 0.034, [0, 0, 1], 2],
        [[0.108, 0.042, 0.03], 0.027, 0.03, [0, 0, 1], 2],
        [[0.1, 0.06, 0.03], 0.002, 0.002, [0, 0, 1], 2],
      ],
      8,
    )
    .klaar();
/** haar tot op de schouders */
const kapsel = () =>
  new Ringen()
    .bij([
      plat(0.1, 0.005, 0, 0.005, 0.02),
      plat(0.075, 0.07, 0, 0.07, 0.02),
      plat(0.02, 0.098, 0, 0.09, 0.032),
      plat(-0.07, 0.102, 0, 0.082, 0.05),
      plat(-0.17, 0.1, 0, 0.07, 0.062),
      plat(-0.225, 0.07, 0, 0.045, 0.066),
      plat(-0.235, 0.002, 0, 0.002, 0.066),
    ])
    .klaar();
/** een rok over de knieen van wie zit, vanaf de heup; vooruit = -z */
const rok = () => {
  const S = [0, 0.75, -0.66],
    O = [0, 1, 0];
  return new Ringen()
    .bij([
      [[0, 0.1, 0.02], 0.15, 0.11, [0, 0, 1]],
      [[0, 0.02, -0.02], 0.185, 0.135, [0, 0.5, -0.87]],
      [[0, -0.005, -0.2], 0.2, 0.105, O],
      [[0, 0, -0.38], 0.205, 0.095, O],
      [[0, -0.03, -0.47], 0.2, 0.085, S],
      [[0, -0.15, -0.5], 0.195, 0.08, [0, 0, -1]],
      [[0, -0.36, -0.5], 0.2, 0.085, [0, 0, -1]],
    ])
    .klaar();
};
/** de stok wijst langs -y en is een meter lang; zetten() rekt hem uit */
const stok = () => new Ringen().bij([plat(0, 0.011, 4, 0.011), plat(-1, 0.011, 4, 0.011)], 8).klaar();
const zak = () =>
  new Ringen()
    .bij([
      plat(-0.012, 0.062, 5, 0.062),
      plat(0.012, 0.074, 3, 0.074),
      plat(0.012, 0.08, 3, 0.08),
      plat(-0.012, 0.08, 3, 0.08),
      plat(-0.013, 0.075, 5, 0.075),
      plat(-0.1, 0.082, 5, 0.082),
      plat(-0.19, 0.055, 5, 0.055),
      plat(-0.235, 0.012, 5, 0.012),
      plat(-0.24, 0.022, 3, 0.022),
      plat(-0.29, 0.016, 3, 0.016),
      plat(-0.3, 0.001, 3, 0.001),
    ])
    .klaar();
/** de witte bef op de toga */
const bef = () => {
  const r = new Ringen();
  for (const s of [-1, 1])
    r.bij(
      [
        [[s * 0.014, 0.49, -0.1], 0.012, 0.006, [0, 0, 1], 6],
        [[s * 0.024, 0.36, -0.145], 0.021, 0.006, [0, 0, 1], 6],
        [[s * 0.024, 0.359, -0.145], 0.001, 0.001, [0, 0, 1], 6],
      ],
      8,
    );
  return r.klaar();
};

/** toeval dat elke keer hetzelfde is */
const toeval = (i, q) => (((Math.sin((i + 1) * 12.9898 + q * 78.233) * 43758.5453) % 1) + 1) % 1;
/** wie waar zit: hooguit zoveel mensen, met jouw plek vrij */
export function plaatsen(hoeveel) {
  const L = [];
  for (let rij = 0; rij < RIJEN; rij++)
    for (const s of [-1, 1])
      for (let k = 0; k < 5; k++) {
        // en niemand vlak voor je, dan zie je de preekstoel
        if ((rij === JOUWRIJ || rij === JOUWRIJ + 1) && s > 0 && !k) continue;
        L.push({
          l: BANKEN.van + rij * BANKEN.stap + 0.24,
          r: s * (PLAATS.r + k * 0.6),
          rij,
          k,
          v: toeval(L.length, 1),
        });
      }
  return L.sort((a, b) => a.v - b.v).slice(0, hoeveel);
}

export class Kerkgangers {
  /** beeld = KerkBeeld, model = speler.json, hoeveel = mensen in de banken */
  constructor(M, beeld, model, hoeveel = 74) {
    const glsl = licht(beeld.eigen.uRaam.value.length / 4, beeld.eigen.uLamp.value.length),
      mat = (vertexShader, fragmentShader, x) =>
        new T.RawShaderMaterial({
          glslVersion: T.GLSL3,
          side: T.DoubleSide,
          vertexShader,
          fragmentShader,
          uniforms: { ...M.U, ...beeld.eigen, uHuis: { value: beeld.terug }, ...x },
        });
    this.g = new T.Group();
    this.g.matrixAutoUpdate = false;
    this.g.matrix.copy(beeld.g.matrix);
    this.L = plaatsen(hoeveel);
    this.N = this.L.length;
    this.tijd = this.beurt = 0;
    const { N } = this,
      uMa = { value: new Voertuig(M, model, 0).U.uMa.value.map((q) => q.clone()) },
      Q = (this.mensen = new Mensen(model, N + 2, (deel) =>
        mat(mensVert, mensFrag(uMa.value.length, 'uniform mat4 uHuis;' + glsl), { uMa, uDeel: { value: deel } }),
      ));
    this.g.add(Q.g);
    // eerst de collectant, de dominee en de mannen, dan de vrouwen: onder een rok zie je geen benen, dus die worden niet getekend
    let nr = 2;
    for (const vrouw of [false, true])
      this.L.forEach((p, i) => {
        if ((i % 2 === 0) !== vrouw) return;
        Object.assign(p, { vrouw, i: nr++ });
        if (!vrouw) Q.d.dij.count = Q.d.scheen.count = nr * 2;
      });
    this.driehoeken = Object.values(Q.d).reduce((som, q) => som + (q.geometry.index.count / 3) * q.count, 0);
    // boven op het hoofd
    const h = model.delen.hoofd0.getAttribute('a_p');
    let top = 0;
    for (let i = 0; i < h.count; i++) top = Math.max(top, h.getY(i) * 0.00025);
    this.kruin = top;
    const stof = mat(DINGVERT, dingfrag(glsl)),
      ding = (vorm, n) => {
        const q = new T.InstancedMesh(vorm, stof, n);
        q.frustumCulled = false;
        q.geometry.setAttribute('c_kleur', new T.InstancedBufferAttribute(new Float32Array(n * 3), 3));
        q.count = 0;
        this.g.add(q);
        return q;
      };
    this.hoeden = [ding(hoed(0.2, 0.1), N), ding(hoed(0.135, 0.085), N), ding(hoed(0.165, 0.12), N)];
    this.haren = ding(kapsel(), N);
    this.rokken = ding(rok(), N);
    [this.stok, this.zak, this.bef] = [stok(), zak(), bef()].map((v) => ding(v, 1));
    this.bef.count = 1;
    const geef = (q, kleur) => {
      q.geometry.getAttribute('c_kleur').setXYZ(q.count, ...kleur);
      return q.count++;
    };
    this.L.forEach((p, i) => {
      const e = (q) => toeval(i, q),
        kies = (l, q) => l[Math.floor(e(q) * l.length)];
      p.e = e(2);
      const haar = kies(HAAR, 4),
        // buren hebben nooit hetzelfde aan
        n = p.rij * 3 + p.k * 2 + (p.r > 0 ? 1 : 0),
        jurk = JURK[n % JURK.length],
        pak = PAK[n % PAK.length];
      Q.kleed(p.i, {
        trui: p.vrouw ? jurk : pak,
        mouw: 1,
        broek: p.vrouw ? ZWART : pak,
        pak: !p.vrouw,
        haar,
        huid: kies(HUID, 7),
      });
      if (!p.vrouw) return;
      p.rok = geef(this.rokken, jurk);
      p.haar = geef(this.haren, haar);
      if (e(8) < 0.8) {
        p.hoed = kies(this.hoeden, 9);
        p.nr = geef(p.hoed, HOED[(n * 2 + 3) % HOED.length]);
      }
    });
    Q.kleed(0, { trui: PAK[0], mouw: 1, broek: PAK[0], pak: true, haar: HAAR[1], huid: HUID[0] });
    Q.kleed(1, { trui: ZWART, mouw: 1, broek: ZWART, haar: HAAR[3], huid: HUID[2] });
    for (const q of [...this.hoeden, this.haren, this.rokken, this.stok, this.zak, this.bef])
      this.driehoeken += (q.geometry.index.count / 3) * Math.max(1, q.count);
    this.L.forEach((_, i) => this.zitter(i));
    this.g.updateMatrixWorld(true);
    beeld.sc.add(this.g);
  }
  toon(a) {
    this.g.visible = a;
  }
  /** iemand in de bank: kijkt naar de preekstoel, soms even opzij */
  zitter(i) {
    const p = this.L[i],
      t = this.tijd,
      Q = this.mensen,
      om = Math.sin(t * 0.23 + p.e * 40);
    Q.zet(p.i, {
      l: p.l,
      r: p.r,
      h: 0,
      zit: 1,
      draai:
        -Math.atan2(PREEK.r - p.r, PREEK.l - p.l) +
        (om > 0.93 ? (p.e - 0.5) * 1.6 : 0.05 * Math.sin(t * 0.6 + p.e * 9)),
      knik: 0.06 + 0.04 * Math.sin(t * 0.4 + p.e * 20),
      hand: [-1, 1].map((s) => [[p.l + 0.3, 0.68, p.r + s * 0.05], 1]),
    });
    if (!p.vrouw) return;
    A.copy(Q.lijf.matrixWorld).multiply(B.makeTranslation(0, Q.model.heup[2], 0));
    this.rokken.setMatrixAt(p.rok, A);
    const { matrixWorld: hoofd } = Q.hoofd;
    this.haren.setMatrixAt(p.haar, A.copy(hoofd).multiply(B.makeTranslation(0, this.kruin - 0.085, 0.01)));
    if (p.hoed) {
      B.makeRotationX(0.1).setPosition(0, this.kruin - 0.075, 0.012);
      p.hoed.setMatrixAt(p.nr, A.copy(hoofd).multiply(B));
    }
  }
  /** D = Dienst, praat = de dominee is aan het woord */
  tik(dt, D, praat) {
    const t = (this.tijd += dt),
      { mensen: Q, L } = this;
    // een paar per beeld is genoeg: niemand ziet dat ze om de beurt bewegen
    for (let i = 0; i < 4; i++) this.zitter((this.beurt = (this.beurt + 1) % L.length));
    const c = D.zak,
      l = c ? c.l : BANKEN.tot + 1.9;
    if (c) {
      const uit = c.loopt ? 0 : c.uit,
        r = c.kant * (0.62 + 2.5 * uit),
        hand = [l, STOK, c.kant * 0.3],
        van = [l, STOK + 0.05, c.kant * 0.02],
        // voor jou houdt hij hem iets hoger en verder van je af
        jij = D.fase === 'vraag',
        eind = jij ? [PLAATS.l + 0.74, 1.15, PLAATS.r - 0.1] : [l, 0.98, r];
      Q.zet(0, {
        l,
        r: -c.kant * 0.12,
        h: c.loopt ? Math.PI : (c.kant * Math.PI) / 2,
        loopt: c.loopt,
        stap: t * 8,
        knik: 0.15,
        hand: [
          [c.kant > 0 ? hand : van, 0.9],
          [c.kant > 0 ? van : hand, 0.9],
        ],
      });
      P.set(...van);
      P2.set(...eind);
      const lang = P.distanceTo(P2);
      this.stok.setMatrixAt(
        0,
        A.compose(P, R.setFromUnitVectors(NEER, P2.clone().sub(P).normalize()), E.set(1, lang, 1)),
      );
      B.makeRotationX(0.09 * Math.sin(t * 5)).setPosition(P2);
      this.zak.setMatrixAt(0, B);
    } else {
      // hij wacht in de dwarsarm
      Q.zet(0, { l: 14.7, r: -4.9, h: 0.35, draai: 0.05 * Math.sin(t * 0.5) });
    }
    this.stok.count = this.zak.count = c ? 1 : 0;
    // de dominee leest, kijkt af en toe op en heft een hand
    const op = praat ? Math.max(0, Math.sin(t * 0.9)) : 0,
      hef = praat ? Math.max(0, Math.sin(t * 0.45)) ** 3 : 0,
      x = PREEK.l + 0.12,
      boek = [x - 0.36, KANSEL + 1.03];
    Q.zet(1, {
      l: x,
      r: PREEK.r,
      y: KANSEL,
      h: Math.PI,
      buig: 0.05,
      draai: op * 0.4 * Math.sin(t * 0.31),
      knik: 0.3 - 0.26 * op + (praat ? 0.02 * Math.sin(t * 9) : 0),
      hand: [
        [[...boek, PREEK.r + 0.17], 1],
        [[x - 0.42, KANSEL + 1.03 + 0.45 * hef, PREEK.r - 0.17 - 0.3 * hef], 1],
      ],
    });
    this.bef.setMatrixAt(0, Q.romp.matrixWorld);
    Q.klaar();
    for (const q of [...this.hoeden, this.haren, this.rokken, this.stok, this.zak, this.bef])
      q.instanceMatrix.needsUpdate = true;
  }
}
const A = new T.Matrix4(),
  B = new T.Matrix4(),
  P = new T.Vector3(),
  P2 = new T.Vector3(),
  E = new T.Vector3(),
  R = new T.Quaternion(),
  NEER = new T.Vector3(0, -1, 0);
