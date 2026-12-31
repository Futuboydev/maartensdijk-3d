// De inleverplekken voor balen in beeld: een betonvloer, een rij stapelblokken en een houten bord met een ronde baal erop.
import * as T from 'three';
import { BLOK, BORD, PLEKKEN, uit, VLOER } from './baalplek.js';
import { KOP, LICHT, VLAKTE } from './glsl.js';
import { Vorm } from './vorm.js';

const VER = 420,
  K = { BETON: 0, HOUT: 1, BORD: 2, PLAAT: 3 },
  f = (n) => n.toFixed(2);

/** x = links, y = omhoog, z = naar de open kant */
function vorm() {
  const v = new Vorm(),
    { half, voor, achter } = VLOER;
  v.doos(-half, half, -0.1, 0.04, -achter, voor, K.PLAAT);
  for (let i = 0; i < BLOK.aantal; i++) {
    const m = (i - (BLOK.aantal - 1) / 2) * BLOK.lang,
      h = BLOK.lang / 2 - 0.012;
    v.doos(m - h, m + h, 0, BLOK.hoog, BLOK.v - BLOK.half, BLOK.v + BLOK.half, K.BETON);
    // de noppen waarmee je ze op elkaar zet
    for (const n of [-0.4, 0.4])
      v.doos(m + n - 0.15, m + n + 0.15, BLOK.hoog, BLOK.hoog + 0.09, BLOK.v - 0.15, BLOK.v + 0.15, K.BETON);
  }
  const { l, v: z } = BORD;
  for (const s of [-0.62, 0.62]) v.doos(l + s - 0.05, l + s + 0.05, -0.1, 2.55, z - 0.05, z + 0.05, K.HOUT);
  for (let i = 0; i < 5; i++) v.doos(l - 0.8, l + 0.8, 1.26 + i * 0.25, 1.49 + i * 0.25, z + 0.05, z + 0.09, K.HOUT);
  v.doos(l - 0.72, l + 0.72, 1.34, 2.4, z + 0.09, z + 0.11, K.BORD);
  return v;
}
const vert =
  KOP +
  `
    in vec3 position,a_n;
    in float a_k;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
    out vec3 vP,vN,vL;
    flat out int vK;
    void main(){
      vec4 w=modelMatrix*vec4(position,1.);
      vP=w.xyz;
      vN=mat3(modelMatrix)*a_n;
      vL=position;
      vK=int(a_k+.5);
      gl_Position=projectionMatrix*(viewMatrix*w);
      if(vK==${K.PLAAT})gl_Position.z-=.00004*gl_Position.w;
    }
  `;
const frag =
  KOP +
  LICHT +
  VLAKTE +
  `
    in vec3 vP,vN,vL;
    flat in int vK;
    out vec4 o;
    void main(){
      vec3 N=normalize(vN),k;
      vec4 r1=texture(tRuis,vP.xz*.045),r2=texture(tRuis,vP.xz*.31),r3=texture(tRuis,(vP.xz+vP.y)*1.7);
      float rand=1.;
      if(vK==${K.PLAAT}){
        // een bijna rechte rand; naden om de vier meter
        vec2 e=min(vL.xz-vec2(${f(-VLOER.half)},${f(-VLOER.achter)}),vec2(${f(VLOER.half)},${f(VLOER.voor)})-vL.xz);
        if(min(e.x,e.y)<r2.r*.09)discard;
        vec2 d=abs(vL.xz);
        float w=max(fwidth(vL.x),fwidth(vL.z)),naad=(1.-smoothstep(.012,.024+w,min(d.x,d.y)))*min(1.,.03/w);
        k=vec3(.285,.272,.245)*(.70+.42*r2.r+.22*r3.g)*(.80+.40*r1.r);
        // sprieten en modder van het lossen
        k=mix(k,vec3(.30,.235,.115),smoothstep(.55,.80,r3.b*.5+r2.g*.6)*.5);
        k=mix(k,vec3(.045,.05,.03),naad*.8);
        N=normalize(vec3((r3.r-.5)*.14,1.,(r3.b-.5)*.14));
      } else if(vK==${K.BETON}){
        float v=texture(tRuis,vec2(vL.x*.7+vL.z,vL.y*.35)).r;
        k=vec3(.33,.315,.285)*(.62+.42*v+.25*r3.b)*mix(.62,1.,smoothstep(0.,.45,vL.y));
        // groene aanslag bovenop
        k=mix(k,vec3(.10,.125,.055),smoothstep(.45,.75,r3.r)*max(N.y,0.)*.6);
      } else if(vK==${K.HOUT})
        k=vec3(.27,.175,.10)*(.55+.75*texture(tRuis,abs(N.y)>.5?vL.xz*vec2(.6,4.):vL.y<1.2?vec2(vL.x*9.,vL.y*.4):vec2(vL.x*.35,vL.y*5.)).r);
      else {
        // groen bord met een witte rand en een ronde baal, schuin van voren
        vec2 q=vL.xy-vec2(${f(BORD.l)},1.87),e=vec2(.72,.53)-abs(q);
        float w=fwidth(vL.y)*.8+.001;
        k=mix(vec3(.62),vec3(.016,.085,.035),smoothstep(-w,w,min(e.x,e.y)-.05));
        vec2 a=(q-vec2(-.17,-.01))/vec2(.27,.34),b=(q-vec2(.25,-.01))/vec2(.27,.34);
        float kop=length(a),rug=min(length(b),max(abs(q.x-.04)/.21,abs(b.y))),W=w*3.;
        k=mix(vec3(.50,.32,.075)*(.82+.18*sin(q.y*70.)),k,smoothstep(1.-W,1.+W,rug));
        k=mix(vec3(.10,.055,.012),k,smoothstep(1.06-W,1.06+W,kop));
        k=mix(mix(vec3(.66,.45,.13),vec3(.36,.22,.05),smoothstep(.55,.85,sin(kop*21.-atan(a.y,a.x)))),k,smoothstep(1.-W,1.+W,kop));
        k*=.85+.25*r3.b;
      }
      vec4 l1,l2;
      plek(vP,l1,l2);
      vec3 c=k*(EZ*max(dot(N,uZon),0.)*zonlicht(vP,normalize(vN))+omgevingp(N,l1,l2)*(vK==${K.PLAAT}?voerao(vP):1.))*PI1;
      o=vec4(klaar(c,vP),1.);
    }
  `;

export class Baalplekbeeld {
  constructor(M) {
    const g = vorm().klaar(),
      mat = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        uniforms: M.U,
        side: T.DoubleSide,
        vertexShader: vert,
        fragmentShader: frag,
      }),
      diep = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        vertexShader:
          KOP +
          `in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;void main(){gl_Position=projectionMatrix*(viewMatrix*(modelMatrix*vec4(position,1.)));}`,
        fragmentShader: KOP + `out vec4 o;void main(){o=vec4(1.);}`,
      });
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 7.5);
    this.delen = PLEKKEN.map((p) => {
      const [lx, lz] = uit({ ...p, x: 0, z: 0 }, 0, 1),
        [vx, vz] = uit({ ...p, x: 0, z: 0 }, 1, 0),
        zet = (stof, waar) => {
          const m = new T.Mesh(g, stof);
          m.matrixAutoUpdate = false;
          m.matrix.set(lx, 0, vx, p.x, 0, 1, 0, 0, lz, 0, vz, p.z, 0, 0, 0, 1);
          m.matrixWorld.copy(m.matrix);
          waar.add(m);
          return m;
        };
      zet(diep, M.sch);
      return { p, m: zet(mat, M.sc) };
    });
    M.schp = null; // de vaste schaduwkaart opnieuw
    M.leven.push(this);
  }
  bij(oog) {
    for (const { p, m } of this.delen) m.visible = Math.hypot(p.x - oog.x, p.z - oog.z) < VER;
  }
}
