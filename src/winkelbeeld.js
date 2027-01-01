// Wat het beeld van elke winkel deelt: het licht, de straat achter de ruit, de klant en de plaat met tekst. Alle winkels
// waar je werkt bouwen hierop.
import * as T from 'three';
import { BROEK, HAAR, HUID, TRUI } from './bakkerbeeld.js';
import { KOP, LICHT } from './glsl.js';
import { mensFrag, mensVert } from './raadhuisbeeld.js';
import { Mensen } from './raadhuismens.js';
import { Voertuig } from './voertuig.js';

export const f = (q) => (q < 0 ? `(${q.toFixed(3)})` : q.toFixed(3)),
  klem = (q, a = 0, b = 1) => Math.max(a, Math.min(b, q)),
  zacht = (q) => {
    const k = klem(q);
    return k * k * (3 - 2 * k);
  },
  toeval = (i, q = 0) => {
    const s = Math.sin((i + 1) * 12.9898 + q * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };

/**
 * Het licht in een winkel: lampen, daglicht door de pui, de zon met de stijlen als schaduw, en donkere hoeken.
 * Zit de deur niet in het midden, dan geeft de zaal ook links, rechts en ruiten: van en tot van elke ruit naast de deur.
 * meubels = waar het op de vloer donker is, lamp = kleur van de lampen, om = licht van onder en van boven, extra = eigen licht
 */
export const winkellicht = ({
  zaal: { half: H, hoog: Y, deur: DB, deurhoog: DH, diep: D, links = -H, rechts = H, ruiten },
  pui: PUI,
  lampen,
  meubels,
  lamp,
  om,
  extra = '',
}) => `
  uniform mat4 uHuis;
  uniform vec3 uOogK,uZonK;
  uniform float uKlok;
  uniform vec4 uVolk;
  float vak(vec2 p,vec4 v,float w){
    vec2 q=abs(p-vec2(v.x+v.y,v.z+v.w)*.5)-vec2(v.y-v.x,v.w-v.z)*.5;
    return 1.-smoothstep(-w*.6,w,length(max(q,0.))+min(max(q.x,q.y),0.));
  }
  float dag(){return uDaglicht.x*(1.-.55*uRegen);}
  /** de zon door de pui, met de stijlen als schaduw */
  float zonin(vec3 p){
    if(uZonK.x>-.02)return 0.;
    vec3 e=p-uZonK*(p.x/uZonK.x);
    float z=abs(e.z),w=.004+.012*p.x;
    ${
      ruiten
        ? `float d=min(${ruiten.map(([a, b]) => `min(e.z-${f(a)},${f(b)}-e.z)`).reduce((a, b) => `max(${a},${b})`)},min(e.y-${f(PUI[0])},${f(PUI[1])}-e.y));
    d=min(d,abs(e.y-${f(PUI[3])})-.035);`
        : `float d=min(min(z-${f(PUI[2])},${f(H - 0.1)}-z),min(e.y-${f(PUI[0])},${f(PUI[1])}-e.y));
    d=min(d,min(abs(z-${f((PUI[2] + H - 0.08) / 2)}),abs(e.y-${f(PUI[3])}))-.035);`
    }
    d=max(d,min(${f(DB - 0.12)}-z,min(e.y-.36,${f(DH - 0.14)}-e.y)));
    // het zonnescherm houdt hoge zon tegen
    return smoothstep(-w,w,d)*smoothstep(.0,.25,2.7-(e.y+1.25*uZonK.y/-uZonK.x))*uDaglicht.x*(1.-uRegen);
  }
  vec3 zaallicht(vec3 p,vec3 n,vec3 V,vec3 k,float glans,float ruw,float ao){
    vec3 R=reflect(-V,n),L,S=vec3(0.),an=abs(n);
    float dl=dag();
    L=mix(${om[0]},${om[1]},n.y*.5+.5)*(.75+.45*dl);
    ${lampen
      .map(
        ([a, b, c]) => `{
      vec3 d=vec3(${f(a)},${f(b)},${f(c)})-p;float q=dot(d,d)+.10;d/=sqrt(q);
      vec3 e=${lamp}/(q+.35)*(.25+.75*smoothstep(-.15,.45,d.y));
      L+=e*max(dot(n,d)*.8+.2,0.);S+=e*pow(max(dot(R,d),0.),ruw)*.9;
    }`,
      )
      .join('\n    ')}
    {
      vec3 d=vec3(-.15,1.55,clamp(p.z+R.z*.3,${ruiten ? f(links) : '-3.1'},${ruiten ? f(rechts) : '3.1'}))-p;
      float q=dot(d,d)+.7;d/=sqrt(q);
      vec3 e=vec3(4.9,5.25,5.6)*dl/(q*.40+sqrt(q)*.75)*max(-d.x*.85+.15,0.);
      L+=e*max(dot(n,d)*.72+.28,0.);S+=e*pow(max(dot(R,d),0.),ruw*.3)*1.2;
    }
    ${extra}
    vec3 e=vec3(min(p.x+.1,${f(D)}-p.x),min(p.y,${f(Y)}-p.y),${ruiten ? `min(p.z-${f(links)},${f(rechts)}-p.z)` : `${f(H)}-abs(p.z)`});
    vec3 s=mix(vec3(.58),vec3(1.),smoothstep(vec3(0.),vec3(.6),max(e,0.)));
    ao*=mix(s.x,1.,an.x)*mix(s.y,1.,an.y)*mix(s.z,1.,an.z);
    if(n.y>.5&&p.y<.05){
      ${Object.values(meubels)
        .map((v) => `ao*=1.-.62*vak(p.xz,vec4(${v.map(f)}),.32);`)
        .join('')}
      ao*=1.-.6*uVolk.z*smoothstep(.5,.05,length(p.xz-uVolk.xy));
    }
    float zon=max(dot(n,uZonK),0.);
    if(zon>0.)zon*=zonin(p+n*.012);
    vec3 z=vec3(10.5,8.8,6.6);
    float fr=glans+(1.-glans)*.30*pow(1.-max(dot(n,V),0.),5.)*step(.02,glans);
    return k*(L*ao+z*zon)+S*fr*ao+L*fr*.25*ao+fr*z*zon*pow(max(dot(R,uZonK),0.),ruw);
  }
  vec4 uit(vec3 c){return vec4(afwerking(c*.44),236./255.);}
`;
export const vert =
  KOP +
  `
    in vec3 position,a_n;in float a_k;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    out vec3 vL,vN,vE;flat out int vK;
    void main(){
      vK=int(a_k+.5);vE=position;
      vec4 w=modelMatrix*vec4(position,1.);
      vL=(uHuis*w).xyz;
      vN=mat3(uHuis)*(transpose(inverse(mat3(modelMatrix)))*a_n);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;

const P_ = new T.Vector3(),
  Q_ = new T.Quaternion(),
  E_ = new T.Euler(),
  EEN = new T.Vector3(1, 1, 1);
/** matrix op een plek p, gedraaid naar h (0 = verder de zaak in), gerold om de lengteas en met de punt omhoog */
export function plaats(m, p, h, rol = 0, op = 0) {
  return m.compose(P_.set(...p), Q_.setFromEuler(E_.set(rol, -h, op, 'YZX')), EEN);
}
/** van losse vierhoeken een vorm voor glas */
export function ruit(vlakken) {
  const g = new T.BufferGeometry(),
    P = [],
    N = [],
    I = [];
  for (const q of vlakken) {
    const k = P.length / 3,
      [a, b, d] = [0, 1, 2].map((i) => new T.Vector3(...q[i])),
      n = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    for (const e of q) {
      P.push(...e);
      N.push(n.x, n.y, n.z);
    }
    I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('a_n', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('a_k', new T.Float32BufferAttribute(new Float32Array(P.length / 3), 1));
  g.setIndex(I);
  return g;
}
/** de plaat met tekst is vierkant; een vlak is [x, y, breed, hoog] in beeldpunten */
export const PLAAT = 1024;
export const uv = ([x, y, b, h], u, v) =>
  `vec2((${f(x)}+(${u})*${f(b)})/${f(PLAAT)},1.-(${f(y)}+(1.-(${v}))*${f(h)})/${f(PLAAT)})`;

/** naden, licht en tekst, en wat je door de ruit ziet: buiten(richting) */
export const BUITEN = `
    float naad(float a,float w){
      float f=fwidth(a),d=abs(fract(a)-.5)-.5+w;
      return smoothstep(-f,f,d)*clamp(1.6-f*3.,0.,1.);
    }
    void licht(vec3 c){o=vec4(afwerking(c),236./255.);}
    vec3 tekst(vec2 u){vec3 q=texture(uPlaat,u).rgb;return q*q;}
    // buiten: de stoep, de Dorpsweg, een haag en huizen aan de overkant
    vec3 buiten(vec3 d){
      vec3 w=normalize(transpose(mat3(uHuis))*d);
      vec3 c=hem(lucht(normalize(vec3(w.x,max(w.y,.02),w.z)),1.));
      float dl=.05+.95*uDaglicht.x,af=max(-d.x,.001),u0=uOogK.x,muur=25.,tt=(muur+u0)/af;
      vec2 g=vec2(uOogK.z+d.z*tt,uOogK.y+d.y*tt);
      float nr=floor(g.x/12.),r=fract(sin(nr*12.9+5.)*43.7),x=abs(fract(g.x/12.)-.5)*12.,nok=2.9+max(0.,4.6-x)*(.75+.2*r);
      if(x<4.6&&g.y<nok){
        vec3 k=g.y>2.9?mix(vec3(.17,.065,.04),vec3(.07,.07,.075),step(.5,r))*(.8+.3*step(.5,fract(g.y*4.))):mix(vec3(.30,.13,.08),vec3(.50,.46,.38),step(.72,r))*(.8+.4*texture(tRuis,g*.7).r);
        vec2 q=abs(vec2(abs(x-2.2),g.y-1.5));
        if(q.x<.75&&q.y<.62)k=q.x>.68||q.y>.55||q.x<.03?vec3(.7):mix(vec3(.09,.12,.15),vec3(1.1,.72,.32),uDaglicht.z);
        c=afwerking(k*dl*.85);
      }
      float boom=texture(tRuis,g*.045+vec2(.6,.3)).r*3.6+texture(tRuis,g*.4).r*.5;
      if(g.y<boom+.35)c=afwerking(vec3(.055,.088,.026)*(.30+1.0*texture(tRuis,g*.9).r+.5*texture(tRuis,g*3.1).r)*dl);
      if(d.y<0.){
        float t=-uOogK.y/d.y,v=af*t-u0;
        if(v<muur-.5){
          vec2 e=vec2(uOogK.z+d.z*t,v);
          float weg=smoothstep(8.4,8.6,v)*smoothstep(15.6,15.4,v),q=texture(tRuis,e*.35).r;
          vec2 b=e*vec2(4.,8.);
          vec3 k=mix(vec3(.36,.33,.31)*(1.-.30*max(naad(b.x+.5*floor(b.y),.03),naad(b.y,.05))),vec3(.19,.19,.20),weg)*(.75+.45*q);
          if(v>muur-5.)k=vec3(.09,.15,.04)*(.7+.6*q);
          c=afwerking(k*(dl*.65+uDaglicht.x*.75*(1.-uRegen)*step(3.,v)));
        }
      }
      return c;
    }
`;
/** glas dat spiegelt */
export const glasfrag = (GLSL, LAMPEN) =>
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;flat in int vK;out vec4 o;
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL);
      if(dot(n,V)<0.)n=-n;
      vec3 R=reflect(-V,n);
      float r=.04+.96*pow(1.-max(dot(n,V),0.),5.),s=0.;
      ${LAMPEN.map(([a, b, c]) => `s+=pow(max(dot(R,normalize(vec3(${f(a)},${f(b)},${f(c)})-vL)),0.),900.);`).join('')}
      vec3 c=mix(vec3(.20,.25,.18),vec3(.85,.9,.95)*dag(),smoothstep(.2,-.6,R.x));
      o=vec4(afwerking(c+s*vec3(6.,4.6,2.8)),clamp(r*.8+s+.03,.03,.9));
    }
  `;

/** hetzelfde buiten, maar aan het Maertensplein: klinkers en geen asfalt */
export const PLEIN = BUITEN.replace(/float weg=.*?,q=/, 'float weg=0.,q=').replace('de Dorpsweg', 'het Maertensplein');

export class Winkelbeeld {
  /** W = wat er gebeurt, S = de speler: { kijk }, deur = plek en richting van de deur */
  constructor(M, W, S, deur) {
    Object.assign(this, { W, S, deur });
    this.tijd = 0;
    this.oog = new T.Vector3();
    const [a, b] = deur.u,
      g = (this.g = new T.Group()),
      sc = (this.sc = new T.Scene());
    g.matrixAutoUpdate = false;
    g.matrix.set(a, 0, -b, deur.x, 0, 1, 0, 0, b, 0, a, deur.z, 0, 0, 0, 1);
    sc.matrixWorldAutoUpdate = false;
    sc.add(g);
    this.terug = g.matrix.clone().invert();
    this.plaat = this.maakPlaat();
    const e = (this.eigen = {
      uHuis: { value: this.terug },
      uOogK: { value: this.oog },
      uZonK: { value: new T.Vector3() },
      uKlok: { value: 0 },
      uVolk: { value: new T.Vector4() },
      uPlaat: { value: this.plaat },
    });
    this.zon = M.U.uZon;
    const mat = (this.mat = (vertexShader, fragmentShader, uniforms, meer) =>
      new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        vertexShader,
        fragmentShader,
        uniforms: { ...M.U, ...e, ...uniforms },
        ...meer,
      }));
    this.driehoeken = 0;
    this.erbij = (vorm, m, maak = (...q) => new T.Mesh(...q), n = 1) => {
      const q = maak(vorm, m);
      q.frustumCulled = false;
      g.add(q);
      this.driehoeken += (vorm.index.count / 3) * n;
      return q;
    };
  }
  maakPlaat() {
    const c = (this.doek = document.createElement('canvas'));
    c.width = c.height = PLAAT;
    const p = new T.CanvasTexture(c);
    p.anisotropy = 4;
    this.schrijf(p);
    return p;
  }
  /** maakt de klant; GLSL = het licht van deze winkel */
  volk(M, model, GLSL) {
    const { mat, g } = this,
      uMa = { value: new Voertuig(M, model, 0).U.uMa.value.map((q) => q.clone()) };
    this.mensen = new Mensen(model, 1, (deel) =>
      mat(mensVert, mensFrag(uMa.value.length, GLSL), { uMa, uDeel: { value: deel } }),
    );
    g.add(this.mensen.g);
    this.driehoeken += this.mensen.driehoeken;
  }
  /** de klant, elke keer anders gekleed */
  kleed(p, i) {
    const { mensen: m } = this;
    if (this.wie !== p) {
      this.wie = p;
      m.kleed(0, {
        trui: TRUI[(i * 3 + 1) % TRUI.length],
        mouw: i % 3 === 1 ? 0.45 : 1,
        broek: BROEK[i % BROEK.length],
        haar: HAAR[(i * 2 + 1) % HAAR.length],
        huid: HUID[(i * 3) % HUID.length],
      });
    }
  }
  /** de hele zaak nog eens, gespiegeld in de linkermuur, met jou erin; dezelfde vormen, met een eigen oog */
  spiegel(model, GLSL, vlak) {
    const { g, sc, mat, mensen } = this,
      s = (this.g2 = new T.Group()),
      om = new T.Matrix4().makeScale(1, 1, -1).setPosition(0, 0, 2 * vlak);
    s.matrixAutoUpdate = false;
    s.matrix.multiplyMatrices(g.matrix, om);
    this.terug2 = s.matrix.clone().invert();
    this.oog2 = new T.Vector3();
    const anders = { uHuis: { value: this.terug2 }, uOogK: { value: this.oog2 } },
      al = new Map(),
      stof = (m) => {
        if (!al.has(m)) al.set(m, mat(m.vertexShader, m.fragmentShader, { ...m.uniforms, ...anders }));
        return al.get(m);
      };
    this.paren = [];
    const bron = [];
    g.traverse((q) => q.isMesh && bron.push(q));
    for (const q of bron) {
      const e = q.isInstancedMesh
        ? new T.InstancedMesh(q.geometry, stof(q.material), 1)
        : new T.Mesh(q.geometry, stof(q.material));
      if (q.isInstancedMesh) e.instanceMatrix = q.instanceMatrix;
      e.matrixAutoUpdate = e.frustumCulled = false;
      e.matrix = q.matrix;
      s.add(e);
      this.paren.push([q, e]);
    }
    this.driehoeken *= 2;
    // jij staat alleen in de spiegel
    const { uMa } = mensen.d.romp.material.uniforms;
    this.jij = new Mensen(model, 1, (deel) =>
      mat(mensVert, mensFrag(uMa.value.length, GLSL), { uMa, uDeel: { value: deel }, ...anders }),
    );
    this.jij.kleed(0, { trui: [0.03, 0.032, 0.036], mouw: 0.45, broek: BROEK[0], haar: HAAR[1], huid: HUID[0] });
    this.driehoeken += this.jij.driehoeken;
    s.add(this.jij.g);
    sc.add(s);
  }
  /** vlak voor het tekenen: waar is het oog, in maten van de winkel */
  bij(p) {
    this.oog.copy(p).applyMatrix4(this.terug);
    this.g.updateMatrixWorld(true);
    if (!this.g2) return;
    this.oog2.copy(p).applyMatrix4(this.terug2);
    for (const [q, e] of this.paren) {
      e.visible = q.visible;
      if (q.isInstancedMesh) e.count = q.count;
    }
    this.g2.updateMatrixWorld(true);
  }
}
