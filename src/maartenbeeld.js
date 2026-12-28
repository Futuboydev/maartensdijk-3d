// De Sint-Maartenskerk in beeld: de zon schijnt door gekleurd glas op de vloer en de banken, kaarsjes geven licht, en met een
// lampion in je hand is het avond. De vormen staan in maartenvorm.js, wat er gebeurt in maartenskerk.js.
import * as T from 'three';
import { KOP, LICHT } from './glsl.js';
import { APO, BUITEN, DEUR, KAARSEN, MAAT, naarKerk, SPUL } from './maartenskerk.js';
import {
  ALTAARLICHT,
  K,
  kerk,
  klepel,
  KLOK,
  klok,
  KUNST,
  lampion,
  LAMPEN,
  MOZAIEK,
  RAAM,
  touw,
} from './maartenvorm.js';

const f = (q) => (q < 0 ? `(${q.toFixed(3)})` : q.toFixed(3)),
  v3 = (q) => `vec3(${q.map(f)})`,
  { diep: D, half: H, midden: M, muur: MU } = MAAT,
  VLAMMEN = [...KAARSEN, ...ALTAARLICHT],
  NK = KAARSEN.length,
  STAP = 2; // zo vaak kijken we langs je blik hoeveel licht er in de lucht hangt

const GLSL = `
  uniform mat4 uHuis;
  uniform vec3 uOogK,uZonK,uLan;
  uniform float uAvond,uBrand,uLicht,uKlok;
  const vec2 BU[5]=vec2[5](${BUITEN.map((q) => `vec2(${q.map(f)})`)});
  const vec3 LA[7]=vec3[7](${LAMPEN.map(v3)});
  float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  float vak(vec2 p,vec4 v,float w){
    vec2 q=abs(p-vec2(v.x+v.y,v.z+v.w)*.5)-vec2(v.y-v.x,v.w-v.z)*.5;
    return 1.-smoothstep(-w*.6,w,length(max(q,0.))+min(max(q.x,q.y),0.));
  }
  // schuine stukken glas; q = langs de muur en omhoog van 0 tot 1
  vec2 scherf(vec2 q){
    float b=floor(q.x/1.293+.5);
    return vec2(q.x/.4310+(q.y-.5)*(mod(b,2.)<.5?1.5:-1.5),q.y*2.+.35*sin(q.x*2.1));
  }
  vec3 glas(int i,vec2 q){
    vec2 c=floor(scherf(q));
    float h=hs(c+float(i)*17.),t=i==0?.60:i==1?.02:i==2?.30:i==3?.74:.10;
    vec3 k=.5+.5*cos(6.2832*(t+(h-.5)*.34+vec3(0.,.67,.33)));
    k=pow(k,vec3(3.2))*1.1+.006;
    return h>.88?vec3(1.05,.72,.26):k;
  }
  /** zonlicht op deze plek, door het glas gekleurd */
  vec3 zon(vec3 p){
    vec3 l=vec3(0.);
    if(p.x<${f(D - 0.06)}||uZonK.y<.02)return l;
    vec2 a=p.xz-vec2(${f(M)},0.);
    for(int i=0;i<5;i++){
      float d=dot(BU[i],uZonK.xz);
      if(d<.05)continue;
      float t=(${f(APO)}-dot(a,BU[i]))/d,y=(p.y+uZonK.y*t-${f(RAAM[0])})/${f(RAAM[1] - RAAM[0])};
      if(t<0.||y<0.||y>1.)continue;
      float s=dot(a+uZonK.xz*t,vec2(-BU[i].y,BU[i].x)),r=t*.012;
      if(abs(s)>${f(APO * Math.tan(Math.PI / 5))})continue;
      float sp=abs(fract(s/1.293)-.5)*1.293;
      l+=glas(i,vec2(s,y))*smoothstep(0.,.03+r,min(y,1.-y))*mix(.35,1.,smoothstep(.04-r,.04+r,.6465-sp));
    }
    return l*(1.-uAvond);
  }
  float flakker(float i){return .86+.1*sin(uKlok*(7.3+i)+i*2.)*sin(uKlok*4.1+i)+.06*sin(uKlok*17.+i*5.);}
  vec3 kerklicht(vec3 p,vec3 n,vec3 V,vec3 k,float glans,float ruw,float ao){
    float dag=1.-uAvond;
    vec3 R=reflect(-V,n),W=vec3(0.);
    vec3 L=mix(vec3(.25,.215,.18),vec3(.34,.345,.36),n.y*.5+.5)*mix(.17,1.,dag)+vec3(.012,.018,.034)*uAvond;
    for(int i=0;i<7;i++){
      // van het portaal zie je de lampen van de kerk maar half, en andersom
      if((i>4)!=(p.x<${f(D)})&&(i>4||p.x<1.5))continue;
      vec3 d=LA[i]-p;
      float q=dot(d,d)+.2,s=inversesqrt(q);
      d*=s;
      vec3 c=vec3(7.4,5.9,4.1)*(i>4?.62:1.)*s*s*mix(.035,1.,dag);
      L+=c*max(dot(n,d)*.82+.18,0.);
      W+=c*pow(max(dot(R,d),0.),ruw)*2.;
    }
    // strooilicht van de ramen, gekleurd vlak eronder
    vec2 a=p.xz-vec2(${f(M)},0.);
    float muur=1e3;
    if(p.x>${f(D)})for(int i=0;i<5;i++){
      float e=${f(APO)}-dot(a,BU[i]);
      muur=min(muur,e);
      float s=dot(a,vec2(-BU[i].y,BU[i].x));
      vec3 d=normalize(vec3(BU[i].x*e,${f((RAAM[0] + RAAM[1]) / 2)}-p.y,BU[i].y*e)+1e-3);
      L+=mix(vec3(.55,.60,.66),glas(i,vec2(s,.5)),.35)*(.9/(1.+e*e*.16+abs(p.y-3.8)*.3))*max(dot(n,d)*.7+.3,0.)*dag*.6;
    }
    // hoeken en onder de meubels is het donkerder
    vec3 an=abs(n);
    if(p.x>${f(D)})ao*=mix(mix(.6,1.,smoothstep(0.,.8,muur)),1.,step(.5,1.-an.y))*mix(mix(.62,1.,smoothstep(0.,.7,p.y)),1.,an.y);
    else ao*=mix(mix(.6,1.,smoothstep(0.,.6,min(p.x,${f(H)}-abs(p.z)))),1.,1.-an.y)*mix(mix(.62,1.,smoothstep(0.,.6,p.y)),1.,an.y);
    if(p.y<.35&&n.y>.5){
      ${['altaar', 'glas', 'kaarsen', 'vont', 'rek']
        .map((w) => `ao*=1.-.5*vak(p.xz,vec4(${SPUL[w].map(f)}),.5);`)
        .join('\n      ')}
      // onder elke bank een streep schaduw
      float b=vak(p.xz,vec4(${SPUL.bankL.map(f)}),.3)+vak(p.xz,vec4(${SPUL.bankR.map(f)}),.3);
      ao*=1.-b*mix(.30,.62,smoothstep(.42,.12,abs(fract((p.x-8.4)/1.1)-.22)));
    }
    // kaarslicht: de bak, het altaar en je lampion
    vec3 warm=vec3(1.,.47,.13);
    for(int i=0;i<4;i++){
      vec3 o=i==0?${v3([12.9, 1.24, -8.02])}:i==1?${v3(ALTAARLICHT[0].map((q, i) => q + (i === 1 ? 0.06 : 0)))}:i==2?${v3(ALTAARLICHT[1].map((q, i) => q + (i === 1 ? 0.06 : 0)))}:uLan;
      float g=i==0?uBrand*.30:i<3?.5:uLicht*2.5;
      if(g<=0.)continue;
      vec3 d=o-p;
      float q=dot(d,d)+(i==0?.12:.05),s=inversesqrt(q);
      d*=s;
      vec3 c=warm*g*s*s*flakker(float(i)*1.7)*(1.+.6*uAvond);
      L+=c*max(dot(n,d)*.8+.2,0.);
      W+=c*pow(max(dot(R,d),0.),ruw)*1.5;
    }
    vec3 zonlicht=zon(p);
    vec3 z=zonlicht*max(dot(n,uZonK),0.)*13.;
    W+=zonlicht*pow(max(dot(R,uZonK),0.),ruw)*9.;
    vec3 c=k*(L*ao+z)+W*glans*ao;
    return c+L*glans*pow(1.-max(dot(n,V),0.),4.)*.35*ao;
  }
  /** stof in de lucht: de bundels tussen jou en wat je ziet */
  vec3 bundels(vec3 p){
    if(uAvond>.98)return vec3(0.);
    vec3 d=p-uOogK;
    float l=length(d),w=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec3 s=vec3(0.);
    for(int i=0;i<${STAP};i++)s+=zon(uOogK+d*((float(i)+w)/${f(STAP)}));
    return s*(min(l,18.)/${f(STAP)})*.075*(.5+1.6*pow(max(dot(d/l,uZonK),0.),3.));
  }
  vec4 uit(vec3 c){return vec4(afwerking(c*mix(.36,.62,uAvond)),236./255.);}
`;
const vert =
  KOP +
  `
    in vec3 position,a_n;
    in float a_k;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    out vec3 vL,vN,vE;
    flat out int vK;
    void main(){
      vec4 w=modelMatrix*vec4(position,1.);
      vL=(uHuis*w).xyz;
      vN=mat3(uHuis)*(mat3(modelMatrix)*a_n);
      vE=position;
      vK=int(a_k+.5);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
// Lichte interieurshader: geen geneste lichtlussen of reflecties per pixel.
const frag =
  KOP +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform vec3 uOogK,uLan;
    uniform float uAvond,uBrand,uLicht;
    out vec4 o;
    void main(){
      vec3 n=normalize(vN);
      if(dot(n,uOogK-vL)<0.)n=-n;
      vec3 k=vec3(.55,.49,.40);
      if(vK==0)k=vec3(.38,.35,.30);
      else if(vK==2||vK==5)k=vec3(.42,.23,.11);
      else if(vK==3||vK==6||vK==13)k=vec3(.76,.72,.64);
      else if(vK==8||vK==20)k=vec3(.08,.07,.06);
      else if(vK==9)k=vec3(.88,.81,.65);
      else if(vK==10)k=vec3(.52,.32,.12);
      else if(vK==15)k=vec3(.12,.24,.28);
      else if(vK==17)k=vec3(.14,.35,.10);
      else if(vK==4||vK==14||vK==18){
        vec2 q=floor(vec2(vL.x+vL.z,vL.y)*4.);
        k=.5+.4*cos(vec3(0.,2.1,4.2)+q.x*1.7+q.y*2.3);
      }
      else if(vK>=21)k=vec3(.95,.36,.08);
      float licht=(.65+.35*abs(n.y))*mix(1.,.24,uAvond);
      vec3 d=uLan-vL;
      licht+=uLicht*.8/(1.+dot(d,d));
      vec3 c=k*licht;
      if(vK==7)c=vec3(1.,.88,.65)*mix(1.,.2,uAvond);
      o=vec4(clamp(c,0.,1.),236./255.);
    }
  `;
// vlammetjes die naar je toe staan; a_v = opzij, omhoog en het nummer
const vlamVert =
  KOP +
  `
    in vec3 position,a_v;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
    uniform float uBrand,uKlok,uGloei;
    out vec2 vU;
    flat out float vNr;
    void main(){
      vU=a_v.xy;vNr=a_v.z;
      vec4 w=modelMatrix*vec4(position,1.);
      bool aan=a_v.z>${f(NK - 0.5)}||a_v.z<uBrand*${f(NK)}-.5;
      vec3 re=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
      float zw=sin(uKlok*3.1+a_v.z*1.9)*.006+sin(uKlok*7.7+a_v.z)*.003;
      if(uGloei>.5)w.xyz+=(re*a_v.x+vec3(0.,1.,0.)*(a_v.y-.38))*.26+vec3(0.,.04,0.);
      else w.xyz+=re*(a_v.x*.021+zw*a_v.y)+vec3(0.,a_v.y*.082-.004,0.);
      gl_Position=aan?projectionMatrix*(viewMatrix*w):vec4(2.,2.,2.,1.);
    }
  `;
const vlamFrag =
  KOP +
  LICHT +
  `
    in vec2 vU;
    flat in float vNr;
    uniform float uKlok,uGloei,uAvond;
    out vec4 o;
    void main(){
      float t=.88+.12*sin(uKlok*9.+vNr*2.3)*sin(uKlok*5.+vNr);
      if(uGloei>.5){
        float r=length(vec2(vU.x,(vU.y-.38)*1.));
        o=vec4(vec3(1.,.42,.10)*pow(max(1.-r,0.),2.6)*mix(.16,.36,uAvond)*t,0.);
        return;
      }
      float h=vU.y,b=sqrt(max(h,0.))*pow(max(1.-h,0.),.75)*1.75;
      float a=smoothstep(b,b*.45,abs(vU.x))*step(.01,b);
      vec3 c=mix(vec3(.25,.35,1.),vec3(3.6,1.9,.55),smoothstep(.02,.24,h));
      c=mix(c,vec3(3.2,1.1,.12),smoothstep(.55,1.,h));
      o=vec4(afwerking(c*.6*t)*a,a);
    }
  `;

const A = new T.Vector3(),
  B = new T.Vector3(),
  C = new T.Vector3();

export class Maartenbeeld {
  /** W = wat er gebeurt, uit maartenskerk.js; S = de speler, voor de lampion in je hand */
  constructor(M3, W, S) {
    Object.assign(this, { M3, W, S });
    this.oog = new T.Vector3();
    const [a, b] = DEUR.u,
      g = (this.g = new T.Group()),
      sc = (this.sc = new T.Scene());
    g.matrixAutoUpdate = false;
    g.matrix.set(a, 0, -b, DEUR.x, 0, 1, 0, 0, b, 0, a, DEUR.z, 0, 0, 0, 1);
    sc.matrixWorldAutoUpdate = false;
    sc.add(g);
    this.terug = g.matrix.clone().invert();
    this.eigen = {
      uHuis: { value: this.terug },
      uOogK: { value: this.oog },
      uZonK: { value: new T.Vector3(0, 1, 0) },
      uLan: { value: new T.Vector3() },
      uAvond: { value: 0 },
      uBrand: { value: 0 },
      uLicht: { value: 0 },
      uKlok: { value: 0 },
    };
    const mat = (vertexShader, fragmentShader, uGloei = 0, los = false) =>
        new T.RawShaderMaterial({
          glslVersion: T.GLSL3,
          side: T.DoubleSide,
          vertexShader,
          fragmentShader,
          uniforms: { ...M3.U, ...this.eigen, uGloei: { value: uGloei } },
          // de alfa van het beeld blijft staan: daar zit in wat er beweegt
          ...(los && {
            transparent: true,
            depthWrite: false,
            blending: T.CustomBlending,
            blendSrc: T.OneFactor,
            blendDst: T.OneMinusSrcAlphaFactor,
            blendSrcAlpha: T.ZeroFactor,
            blendDstAlpha: T.OneFactor,
          }),
        }),
      vast = mat(vert, frag);
    this.driehoeken = 0;
    const erbij = (vorm, m, orde = 0) => {
      const q = new T.Mesh(vorm, m);
      q.frustumCulled = false;
      q.renderOrder = orde;
      g.add(q);
      this.driehoeken += vorm.index.count / 3;
      return q;
    };
    erbij(kerk().klaar(), vast);
    this.klok = erbij(klok().klaar(), vast);
    this.klepel = erbij(klepel().klaar(), vast);
    for (const q of [this.klok, this.klepel]) q.position.set(...KLOK);
    this.touw = erbij(touw().klaar(), vast);
    this.lampion = erbij(lampion().klaar(), vast);
    this.lampion.matrixAutoUpdate = false;
    const vlam = this.vlammen();
    erbij(vlam, mat(vlamVert, vlamFrag, 1, true), 1);
    erbij(vlam, mat(vlamVert, vlamFrag, 0, true), 2);
    this.klep = this.klepv = 0;
  }
  vlammen() {
    const p = [],
      v = [],
      ix = [];
    VLAMMEN.forEach((q, i) => {
      const n = p.length / 3;
      for (const [a, b] of [
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1],
      ]) {
        p.push(...q);
        // de gloed is breder dan de vlam: die rekent van -1 tot 1 in beide richtingen
        v.push(a, b, i);
      }
      ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
    });
    return new T.BufferGeometry()
      .setAttribute('position', new T.Float32BufferAttribute(p, 3))
      .setAttribute('a_v', new T.Float32BufferAttribute(v, 3))
      .setIndex(ix);
  }
  tik(dt) {
    const { W, eigen: e } = this,
      naar = (u, w, k) => (u.value += (w - u.value) * (1 - Math.exp(-dt * k)));
    e.uKlok.value = (e.uKlok.value + dt) % 600;
    naar(e.uAvond, W.lampion ? 1 : 0, 2.4);
    naar(e.uLicht, W.lampion ? 1 : 0, 5);
    e.uBrand.value = W.kaarsen / NK;
    this.klok.rotation.z = W.hoek;
    this.klepel.rotation.z = Math.max(-0.75, Math.min(0.75, W.hoek * 1.12 + W.vaart * 0.05));
    this.touw.position.y = -W.touw;
  }
  /** vlak voor het tekenen: waar is het oog, in maten van de kerk */
  bij(p) {
    const { W, S, M3, eigen: e } = this;
    this.oog.copy(p).applyMatrix4(this.terug);
    e.uZonK.value.copy(M3.U.uZon.value).transformDirection(this.terug);
    this.lampion.visible = W.lampion;
    if (W.lampion) {
      const [l, r] = naarKerk(S.x, S.z),
        [a, b] = DEUR.u,
        vx = -Math.sin(S.kijk),
        vz = -Math.cos(S.kijk),
        t = e.uKlok.value;
      // hij gaat met je mee opzij, maar niet omhoog en omlaag
      C.set(-(vx * a + vz * b), 0, -(-vx * b + vz * a)).normalize();
      A.set(0, 1, 0).cross(C).normalize();
      B.set(0.03 * Math.sin(t * 1.7), 1, 0.02 * Math.sin(t * 1.3)).normalize();
      this.lampion.matrix.makeBasis(A, B, C);
      const m = [l - C.x * 0.5 + A.x * 0.36, S.oog - 0.3, r - C.z * 0.5 + A.z * 0.36];
      this.lampion.matrix.setPosition(...m);
      e.uLan.value.set(m[0] - C.x * 0.62, m[1] - 0.06, m[2] - C.z * 0.62);
    }
    this.g.updateMatrixWorld(true);
  }
}
