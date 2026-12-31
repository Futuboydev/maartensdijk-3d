// Vuur, rook, stoom en vallend water: honderden vlakjes in een net, elk beeld opnieuw gelegd. Voor de brand in het dorp
// (blusbeeld.js) en de bosbrand (bosbeeld.js).
import * as T from 'three';
import { KOP, LICHT } from './glsl.js';

/** wat er op een vlakje staat */
export const WATER = 0,
  STOOM = 1,
  ROOK = 2,
  VLAM = 3,
  GLOED = 4,
  BLAUW = 5,
  ROET = 6;

const vert =
    KOP +
    `
      in vec3 position;
      in vec4 a_v;
      in float a_z;
      uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
      out vec4 vU;
      out vec3 vP;
      flat out float vZ;
      void main(){
        vU=a_v;vZ=a_z;
        vec4 w=modelMatrix*vec4(position,1.);
        vP=w.xyz;
        gl_Position=projectionMatrix*(viewMatrix*w);
      }
    `,
  frag =
    KOP +
    LICHT +
    `
      in vec4 vU;
      in vec3 vP;
      flat in float vZ;
      uniform float uKlok;
      out vec4 o;
      void main(){
        float r=length(vU.xy),k=vU.w,dag=clamp(uDaglicht.x,0.,1.);
        vec3 boven=(EZ*.42+omgeving(vec3(0.,1.,0.)))*PI1;
        if(vU.z<.5){
          float a=smoothstep(1.,.2,abs(vU.x))*smoothstep(1.,.4,abs(vU.y))*.55*k;
          if(a<.004)discard;
          o=vec4(horizon(afwerking(vec3(.62,.70,.78)*boven*1.5),vP)*a,a);
        } else if(vU.z<2.5){
          float q=texture(tRuis,vU.xy*.17+vZ*3.7+uKlok*.013).r,q2=texture(tRuis,vU.xy*.41-vZ*1.9-uKlok*.02).r;
          float a=smoothstep(1.,.15,r+(q-.5)*1.1+(q2-.5)*.5)*smoothstep(1.,.72,r)*k;
          if(a<.004)discard;
          // bol: de bovenkant vangt licht
          float l=.62+.38*(vU.y*.6+q-.2);
          vec3 c=vU.z<1.5?vec3(.80):vec3(.075,.070,.066);
          o=vec4(horizon(afwerking(c*boven*l*1.4),vP)*a,a);
        } else if(vU.z<3.5){
          // een vlam: likt omhoog, van geel onderin naar diep oranje
          float t=uKlok,h=vU.y*.5+.5,x=vU.x;
          vec2 q=vec2(x*.30+vZ*.37,h*.34-t*.46-vZ*.11);
          float a=texture(tRuis,q).r,b=texture(tRuis,q*2.3+vec2(a*.12,-t*.27)).r;
          x+=(a-.5)*.9*h;
          float hoog=.40+.75*k,breed=(1.-pow(clamp(h/hoog,0.,1.),1.5))*(.55+.45*k);
          float s=(a*.62+b*.5-.52)*1.8+breed-abs(x)*1.02-h*.22;
          float w=smoothstep(.10,.55,s)*smoothstep(0.,.10,h)*smoothstep(1.,.80,abs(vU.x))*smoothstep(1.,.80,h);
          if(w<.004)discard;
          vec3 c=mix(vec3(.85,.05,.002),vec3(2.7,.62,.02),smoothstep(.15,.75,s));
          c=mix(c,vec3(4.4,2.4,.45),smoothstep(.75,1.35,s));
          // overdag moet een vlam het van de zon winnen
          o=vec4(horizon(afwerking(c*mix(.42,.6,dag)),vP)*w,w*mix(.75,.9,dag));
        } else if(vU.z<5.5){
          // gloed: alleen licht erbij, overdag bijna niets
          float a=pow(max(0.,1.-r),2.2)*k*mix(1.,.22,dag);
          if(a<.004)discard;
          o=vec4((vU.z<4.5?vec3(1.,.42,.10):vec3(.10,.34,1.))*a,0.);
        } else {
          float q=texture(tRuis,vP.xz*.31).r*.6+texture(tRuis,vP.xz*1.3).r*.4;
          float a=smoothstep(1.,.45,r+(q-.5)*.9)*k*.86;
          if(a<.004)discard;
          o=vec4(horizon(afwerking(vec3(.012,.011,.010)*boven),vP)*a,a);
        }
      }
    `;

const A = new T.Vector3(),
  B = new T.Vector3(),
  C = new T.Vector3(),
  OP = new T.Vector3(0, 1, 0);
const naarOog = (oog, m) => C.set(oog.x - m[0], oog.y - m[1], oog.z - m[2]).normalize();

export class Vuurvel {
  /** vellen = zoveel vlakjes tegelijk */
  constructor(M, vellen) {
    this.vellen = vellen;
    const net = new T.BufferGeometry(),
      I = [];
    for (let i = 0; i < vellen; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    for (const [naam, n] of [
      ['position', 3],
      ['a_v', 4],
      ['a_z', 1],
    ])
      net.setAttribute(naam, new T.BufferAttribute(new Float32Array(vellen * 4 * n), n).setUsage(T.DynamicDrawUsage));
    net.setIndex(I);
    net.setDrawRange(0, 0);
    this.uKlok = { value: 0 };
    this.o = new T.Mesh(
      net,
      new T.RawShaderMaterial({
        name: 'Vuur, rook en bluswater',
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: { ...M.U, uKlok: this.uKlok },
        transparent: true,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneFactor,
      }),
    );
    this.o.frustumCulled = false;
    this.o.renderOrder = 13;
    this.o.visible = false;
    M.sc.add(this.o);
  }
  tik(dt) {
    this.uKlok.value = (this.uKlok.value + dt) % 600;
  }
  /** alles staat ten opzichte van deze plek */
  midden(x, y, z) {
    this.o.position.set(x, y, z);
    this.o.updateMatrixWorld(true);
  }
  leeg() {
    this.o.geometry.setDrawRange(0, 0);
  }
  /** opnieuw beginnen; oog = waar de camera is, vanaf het midden gemeten */
  begin(oog) {
    this.oog = oog;
    this.n = 0;
  }
  /** midden, halve as opzij, halve as omhoog; wat het eerst komt, ligt achteraan */
  vlak(m, u, h, soort, sterk, zaad = 0) {
    if (this.n >= this.vellen) return;
    const { position: P, a_v: V, a_z: Z } = this.o.geometry.attributes,
      p = P.array,
      v = V.array;
    for (let q = 0; q < 4; q++) {
      const i = q === 1 || q === 2 ? 1 : -1,
        j = q > 1 ? 1 : -1,
        o = this.n * 4 + q;
      p[o * 3] = m[0] + u.x * i + h.x * j;
      p[o * 3 + 1] = m[1] + u.y * i + h.y * j;
      p[o * 3 + 2] = m[2] + u.z * i + h.z * j;
      v[o * 4] = i;
      v[o * 4 + 1] = j;
      v[o * 4 + 2] = soort;
      v[o * 4 + 3] = sterk;
      Z.array[o] = zaad;
    }
    this.n++;
  }
  /** altijd met de voorkant naar je toe */
  bol(m, maat, soort, sterk, zaad) {
    naarOog(this.oog, m);
    A.crossVectors(OP, C).normalize().multiplyScalar(maat);
    B.crossVectors(C, A).normalize().multiplyScalar(maat);
    this.vlak(m, A, B, soort, sterk, zaad);
  }
  /** plat op de grond */
  plat(m, maat, soort, sterk) {
    this.vlak(m, A.set(maat, 0, 0), B.set(0, 0, maat), soort, sterk);
  }
  /** een vlam staat rechtop en draait met je mee */
  vlam(m, breed, hoog, sterk, zaad) {
    A.set(this.oog.z - m[2], 0, -(this.oog.x - m[0]))
      .normalize()
      .multiplyScalar(breed);
    this.vlak(m, A, B.set(0, hoog, 0), VLAM, sterk, zaad);
  }
  /** een druppel met snelheid v als streep */
  streep(m, v, lang, dik, sterk = 1) {
    naarOog(this.oog, m);
    B.set(...v).multiplyScalar(lang);
    A.copy(B).cross(C).normalize().multiplyScalar(dik);
    this.vlak(m, A, B, WATER, sterk);
  }
  klaar() {
    const g = this.o.geometry;
    for (const n of ['position', 'a_v', 'a_z']) g.attributes[n].needsUpdate = true;
    g.setDrawRange(0, this.n * 6);
  }
}
