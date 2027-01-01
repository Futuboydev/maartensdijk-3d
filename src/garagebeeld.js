// De garage, het onderhoudsveld voor vliegtuigen en de borden met een steeksleutel, in beeld. Waar ze staan weet garage.js.
import * as T from 'three';
import { GARAGES, HAL, uit, VELD } from './garage.js';
import { KOP, LICHT, VLAKTE } from './glsl.js';
import { staaf } from './schuurvorm.js';
import { Vorm } from './vorm.js';

const VER = 520,
  K = Object.fromEntries(
    'VLOER PLAAT DAK KADER BORD PAAL BANK ROOD BAND LAMP STREEP STAAL VELD CONTAINER ZAK'
      .split(' ')
      .map((n, i) => [n, i]),
  ),
  f = (n) => n.toFixed(2);

/** x = links, y = omhoog, z = naar de open kant */
function bord(v, [z, l]) {
  for (const s of [-0.7, 0.7]) v.doos(l + s - 0.04, l + s + 0.04, -0.1, 2.75, z - 0.04, z + 0.04, K.PAAL);
  v.doos(l - 0.85, l + 0.85, 1.35, 2.7, z + 0.04, z + 0.075, K.PAAL);
  v.vlak(
    [
      [l - 0.83, 1.37, z + 0.078],
      [l + 0.83, 1.37, z + 0.078],
      [l + 0.83, 2.68, z + 0.078],
      [l - 0.83, 2.68, z + 0.078],
    ],
    [0, 0, 1],
    K.BORD,
  );
}
function band(v, [x, y, z], r = 0.33) {
  v.rol([x, y, z], 1, r, 0.11, K.BAND, 20);
  v.rol([x, y + 0.112, z], 1, r * 0.55, 0.004, K.STAAL, 16);
}
function hal() {
  const v = new Vorm(),
    { half: H, voor: V, achter: A, hoog: Y, wand: D } = HAL;
  v.doos(-H, H, -0.1, 0.05, -A, V + 0.35, K.VLOER);
  // wanden van geprofileerd staal, op een plint
  v.doos(-H, H, 0, Y, -A, -A + D, K.PLAAT);
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [H - D, H] : [-H, -H + D];
    v.doos(a, b, 0, Y, -A, V, K.PLAAT);
    v.doos(a - 0.02, b + 0.02, 0, 0.35, -A - 0.02, V, K.KADER);
    // stijlen en gele palen bij de opening
    v.doos(s > 0 ? H - 0.3 : -H, s > 0 ? H : -H + 0.3, 0, Y, V - 0.12, V + 0.05, K.KADER);
    v.rol([s * (H + 0.35), 0.5, V + 0.5], 1, 0.085, 0.5, K.STREEP, 14);
  }
  v.doos(-H, H, 0, 0.35, -A - 0.02, -A, K.KADER);
  // dak met een flauwe helling en een brede lichtbak voor
  const op = (z) => Y + 0.55 - ((V + 0.7 - z) / (V + A + 0.9)) * 0.42;
  for (const [y, n] of [
    [0, 1],
    [-0.14, -1],
  ])
    v.vlak(
      [
        [-H - 0.3, op(-A - 0.2) + y, -A - 0.2],
        [H + 0.3, op(-A - 0.2) + y, -A - 0.2],
        [H + 0.3, op(V + 0.7) + y, V + 0.7],
        [-H - 0.3, op(V + 0.7) + y, V + 0.7],
      ],
      [0, n, 0],
      K.DAK,
    );
  for (const s of [-1, 1])
    v.doos(s > 0 ? H + 0.28 : -H - 0.34, s > 0 ? H + 0.34 : -H - 0.28, Y - 0.05, Y + 0.6, -A - 0.2, V + 0.7, K.KADER);
  v.doos(-H - 0.34, H + 0.34, Y - 0.1, Y + 0.72, V + 0.7, V + 0.8, K.KADER);
  v.doos(-H, H, Y - 0.05, Y + 0.45, -A, -A + D, K.PLAAT);
  for (const z of [-2.2, 0.4, 3]) {
    v.doos(-H, H, Y - 0.02, Y + 0.12, z - 0.08, z + 0.08, K.KADER);
    for (const x of [-2.8, 2.8]) v.doos(x - 1.1, x + 1.1, Y - 0.12, Y - 0.05, z + 0.5, z + 0.7, K.LAMP);
  }
  // een hefbrug op twee kolommen
  for (const s of [-1, 1]) {
    v.doos(-2.6 + s * 1.75 - 0.13, -2.6 + s * 1.75 + 0.13, 0.05, 2.9, -1.1, -0.75, K.ROOD);
    v.doos(-2.6 + s * 1.2 - 0.45, -2.6 + s * 1.2 + 0.45, 0.06, 0.14, -0.4, -0.28, K.STAAL);
    v.doos(-2.6 + s * 1.2 - 0.45, -2.6 + s * 1.2 + 0.45, 0.06, 0.14, -1.6, -1.48, K.STAAL);
  }
  v.doos(-4.35, -0.85, 2.9, 3.02, -1.02, -0.84, K.ROOD);
  // werkbank met een gatenbord, gereedschap en een bankschroef
  v.doos(-4.9, 2.6, 0.82, 0.9, -3.95, -3.2, K.BANK);
  for (let i = 0; i < 5; i++) {
    const x = -4.9 + i * 1.5;
    v.doos(x, x + 1.46, 0.08, 0.82, -3.95, -3.3, i % 2 ? K.KADER : K.ROOD);
    for (let j = 0; j < 3; j++) v.doos(x + 0.3, x + 1.16, 0.25 + j * 0.22, 0.28 + j * 0.22, -3.3, -3.27, K.STAAL);
  }
  v.doos(-4.9, 2.6, 1.15, 2.35, -4.03, -4, K.KADER);
  for (let i = 0; i < 22; i++) {
    const x = -4.6 + i * 0.33,
      l = 0.18 + 0.3 * Math.abs(Math.sin(i * 7.3));
    staaf(v, [x, 2.2, -3.97], [x, 2.2 - l, -3.97], 0.016 + 0.008 * (i % 3), i % 4 ? K.STAAL : K.ROOD);
    v.rol([x, 2.2 - l, -3.965], 2, 0.035, 0.012, K.STAAL, 10);
  }
  v.doos(1.7, 1.95, 0.9, 1.12, -3.5, -3.2, K.STAAL);
  // stapels banden en een rode gereedschapskar
  for (const [x, z, n] of [
    [4, -3.45, 5],
    [4.75, -3.5, 6],
    [5.25, -2.95, 3],
  ])
    for (let i = 0; i < n; i++) band(v, [x + 0.02 * Math.sin(i * 5), 0.17 + i * 0.225, z]);
  v.doos(-5.45, -4.95, 0.2, 0.95, 0.4, 1.3, K.ROOD);
  for (let j = 0; j < 4; j++) v.doos(-4.95, -4.92, 0.3 + j * 0.16, 0.33 + j * 0.16, 0.5, 1.2, K.STAAL);
  bord(v, GARAGES[0].bord);
  return v;
}
function veld() {
  const v = new Vorm(),
    { half: H, voor: V, achter: A } = VELD;
  v.doos(-H, H, -0.1, 0.05, -A, V, K.VELD);
  // een container met gereedschap
  v.doos(-4, 2, 0.12, 2.6, -15.2, -12.8, K.CONTAINER);
  for (const x of [-4, 2])
    for (const z of [-15.2, -12.8]) v.doos(x - 0.07, x + 0.07, 0, 2.66, z - 0.07, z + 0.07, K.KADER);
  for (const x of [-2.6, -1.4, -1.1, 0.1]) v.doos(x - 0.02, x + 0.02, 0.2, 2.5, -12.78, -12.73, K.STAAL);
  // de windzak
  const m = [-9.05, 0, -13.05];
  staaf(v, m, [m[0], 6.2, m[2]], 0.05, K.PAAL);
  const n = 14,
    P = (i, q) => {
      const a = (i / n) * 2 * Math.PI,
        r = 0.42 - 0.24 * q;
      return [m[0] + 0.1 + 2.6 * q, 5.8 + Math.sin(a) * r - 0.75 * q * q, m[2] + Math.cos(a) * r];
    };
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * 2 * Math.PI;
      v.vlak(
        [P(i, j / 5), P(i + 1, j / 5), P(i + 1, (j + 1) / 5), P(i, (j + 1) / 5)],
        [0.1, Math.sin(a), Math.cos(a)],
        K.ZAK,
      );
    }
  // lage blauwe lampjes op de hoeken
  for (const x of [-H + 0.4, H - 0.4])
    for (const z of [-A + 0.4, V - 0.4]) v.rol([x, 0.1, z], 1, 0.09, 0.06, K.LAMP, 12);
  // een kar met raketten en kisten: hier laadt de F-35 bij
  v.doos(3.6, 7.2, 0.42, 0.52, -14.3, -13.1, K.KADER);
  for (const x of [4.1, 6.7]) for (const z of [-14.3, -13.1]) v.rol([x, 0.24, z], 2, 0.24, 0.06, K.BAND, 14);
  for (const [z, y] of [
    [-14.05, 0.64],
    [-13.7, 0.64],
    [-13.35, 0.64],
    [-13.87, 0.86],
    [-13.52, 0.86],
  ]) {
    staaf(v, [3.9, y, z], [6.6, y, z], 0.09, K.PLAAT);
    staaf(v, [6.6, y, z], [6.9, y, z], 0.06, K.ROOD);
  }
  for (const [x, y] of [
    [7.9, 0],
    [7.9, 0.5],
    [8.9, 0],
  ]) {
    v.doos(x - 0.42, x + 0.42, y + 0.02, y + 0.46, -14.1, -13.3, K.CONTAINER);
    v.doos(x - 0.43, x + 0.43, y + 0.3, y + 0.35, -14.11, -13.29, K.STREEP);
  }
  bord(v, GARAGES[3].bord);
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
      if(vK==${K.VLOER}||vK==${K.VELD})gl_Position.z-=.00004*gl_Position.w;
    }
  `;
const frag =
  KOP +
  LICHT +
  VLAKTE +
  `
    in vec3 vP,vN,vL;
    flat in int vK;
    uniform vec4 uDeel;
    out vec4 o;
    float lijn(float d,float b,float w){return smoothstep(b+w,b-w,abs(d));}
    float stuk(vec2 p,vec2 a,vec2 b){vec2 q=b-a;return length(p-a-q*clamp(dot(p-a,q)/dot(q,q),0.,1.));}
    /** een steeksleutel, schuin; geeft de afstand tot de rand */
    float sleutel(vec2 p){
      p=mat2(.7071,-.7071,.7071,.7071)*p;
      float d=stuk(p,vec2(-.30,0.),vec2(.27,0.))-.065;
      d=min(d,length(p-vec2(-.33,0.))-.155);
      d=max(d,-(length(p-vec2(-.33,0.))-.065));
      float kop=length(p-vec2(.34,0.))-.185;
      kop=max(kop,-max(abs(p.y)-.075,.27-p.x));
      return min(d,kop);
    }
    void main(){
      vec3 N=normalize(vN),V=normalize(uOog-vP),k;
      if(dot(N,V)<0.)N=-N;
      vec4 r1=texture(tRuis,vP.xz*.045),r2=texture(tRuis,vP.xz*.31),r3=texture(tRuis,(vP.xz+vP.y)*1.7);
      float glans=0.,ao=1.,licht=0.,W=max(fwidth(vL.x),fwidth(vL.z));
      bool binnen=uDeel.x>.5&&abs(vL.x)<${f(HAL.half - 0.05)}&&vL.z<${f(HAL.voor + 0.6)}&&vL.z>${f(-HAL.achter + 0.04)}&&vL.y<${f(HAL.hoog + 0.5)};
      if(vK==${K.VLOER}||vK==${K.VELD}){
        vec2 d=abs(fract(vL.xz/vec2(5.5,5.5)+.5)-.5)*5.5;
        float naad=(1.-smoothstep(.012,.024+W,min(d.x,d.y)))*min(1.,.03/W);
        k=vec3(.30,.29,.27)*(.72+.38*r2.r+.2*r3.g)*(.82+.36*r1.r);
        k=mix(k,vec3(.05),naad*.7);
        if(vK==${K.VLOER}){
          // olievlekken, en gele strepen om de werkplekken
          k*=1.-.5*smoothstep(.52,.85,texture(tRuis,vP.xz*.09+.37).g*.8+r2.g*.25);
          float g=max(lijn(vL.x-.2,.05,W),lijn(abs(vL.x)-5.3,.05,W))*step(-2.8,vL.z)*step(vL.z,3.9);
          k=mix(k,vec3(.62,.42,.03),g*(.5+.5*smoothstep(.35,.6,r3.r)));
          glans=.12;
        } else {
          // een landingsplek: gele ring met een H, en een witte rand
          float r=length(vL.xz),h=max(max(lijn(vL.x-1.5,.28,W)*step(abs(vL.z),2.3),lijn(vL.x+1.5,.28,W)*step(abs(vL.z),2.3)),lijn(vL.z,.28,W)*step(abs(vL.x),1.5));
          float slijt=.35+.65*smoothstep(.28,.55,r3.r*.6+r2.r*.5);
          k=mix(k,vec3(.66,.46,.03),lijn(r-5.,.22,W)*slijt);
          k=mix(k,vec3(.66),h*slijt);
          vec2 e=vec2(${f(VELD.half)})-abs(vL.xz);
          k=mix(k,vec3(.62),lijn(min(e.x,e.y)-.55,.12,W)*slijt);
          if(min(e.x,e.y)<r2.r*.08)discard;
        }
        N=normalize(vec3((r3.r-.5)*.1,1.,(r3.b-.5)*.1));
      } else if(vK==${K.PLAAT}){
        float u=abs(normalize(vN).x)>.5?vL.z:vL.x,g=fract(u/.25),w=fwidth(u/.25);
        float rib=smoothstep(.0,.12,g)*smoothstep(.62,.5,g);
        k=binnen?vec3(.46,.47,.46):vec3(.085,.115,.135);
        k*=mix(mix(.72,1.12,rib),.95,clamp(w*2.,0.,1.))*(.85+.25*r3.b)*mix(.75,1.,smoothstep(.3,1.3,vL.y));
        glans=.12;
      } else if(vK==${K.DAK}){k=vN.y>0.?vec3(.20,.205,.21)*(.8+.35*r2.r):vec3(.42,.43,.43);}
      else if(vK==${K.KADER}){k=vec3(.055,.06,.066)*(.8+.4*r3.r);glans=.1;}
      else if(vK==${K.PAAL}||vK==${K.STAAL}){k=vec3(.36,.37,.38)*(.75+.4*r3.r);glans=.35;}
      else if(vK==${K.BANK}){k=vec3(.30,.19,.10)*(.6+.7*texture(tRuis,vL.xz*vec2(.5,5.)).r);}
      else if(vK==${K.ROOD}){k=vec3(.42,.022,.018)*(.8+.35*r3.r);glans=.3;}
      else if(vK==${K.BAND}){k=vec3(.017)*(.7+.7*r3.g);glans=.04;}
      else if(vK==${K.STREEP}){k=mix(vec3(.68,.44,.02),vec3(.02),smoothstep(.45,.55,fract(vL.y*2.2)))*(.8+.3*r3.r);}
      else if(vK==${K.CONTAINER}){
        float u=abs(normalize(vN).x)>.5?vL.z:vL.x,rib=smoothstep(.1,.3,abs(fract(u/.28)-.5));
        k=vec3(.10,.19,.24)*mix(.75,1.1,rib)*(.75+.4*r3.r);
        k=mix(k,vec3(.18,.08,.03),smoothstep(.62,.75,texture(tRuis,vL.xy*.5+vL.z).r)*.7);
      } else if(vK==${K.ZAK}){
        float q=floor((vL.x+8.95)/.52);
        k=mod(q,2.)<.5?vec3(.72,.16,.02):vec3(.70);
        licht=.0;
      } else if(vK==${K.LAMP}){
        k=vec3(.7);
        licht=uDeel.x>.5?1.:.6;
      } else {
        // blauw bord met een witte steeksleutel
        vec2 q=vec2(vL.x-uDeel.y,vL.y-2.025),e=vec2(.83,.655)-abs(q);
        float w=fwidth(vL.y)+.002;
        k=mix(vec3(.72),vec3(.010,.060,.26),smoothstep(-w,w,min(e.x,e.y)-.045));
        k=mix(vec3(.75),k,smoothstep(-w,w,sleutel(q)));
        glans=.03;
      }
      vec4 l1,l2;
      plek(vP,l1,l2);
      vec3 om=omgevingp(N,l1,l2);
      if(binnen){
        // onder het dak komt het licht van de open kant en van de lampen
        float diep=clamp((${f(HAL.voor)}-vL.z)/8.4,0.,1.);
        om=om*mix(.8,.28,diep)+vec3(.95,.92,.84)*(.42+.35*max(N.y,0.)+.25*max(-vN.y,0.));
      } else if(vK==${K.VLOER}||vK==${K.VELD})om*=voerao(vP);
      vec3 R=reflect(-V,N),z=EZ*zonlicht(vP,normalize(vN));
      vec3 c=(k*(z*max(dot(N,uZon),0.)+om)+glans*(z*.05*pow(max(dot(R,uZon),0.),24.)+om*.35*pow(1.-max(dot(N,V),0.),4.)))*PI1;
      c+=k*licht*(uDeel.x>.5?vec3(2.2,2.1,1.9):vec3(.1,.35,1.6));
      o=vec4(klaar(c,vP),1.);
    }
  `;

export class Garagebeeld {
  constructor(M) {
    const diep = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        vertexShader:
          KOP +
          `in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;void main(){gl_Position=projectionMatrix*(viewMatrix*(modelMatrix*vec4(position,1.)));}`,
        fragmentShader: KOP + `out vec4 o;void main(){o=vec4(1.);}`,
      }),
      los = (p) => {
        const v = new Vorm();
        bord(v, p.bord);
        return v;
      };
    this.driehoeken = 0;
    this.delen = GARAGES.map((p) => {
      const g = (p.id === 'garage' ? hal() : p.id === 'veld' ? veld() : los(p)).klaar(),
        mat = new T.RawShaderMaterial({
          glslVersion: T.GLSL3,
          uniforms: { ...M.U, uDeel: { value: new T.Vector4(p.id === 'garage' ? 1 : 0, p.bord[1], 0, 0) } },
          side: T.DoubleSide,
          vertexShader: vert,
          fragmentShader: frag,
        }),
        [lx, lz] = uit({ ...p, x: 0, z: 0 }, 0, 1),
        [vx, vz] = uit({ ...p, x: 0, z: 0 }, 1, 0),
        zet = (stof, waar) => {
          const m = new T.Mesh(g, stof);
          m.matrixAutoUpdate = false;
          m.matrix.set(lx, 0, vx, p.x, 0, 1, 0, 0, lz, 0, vz, p.z, 0, 0, 0, 1);
          m.matrixWorld.copy(m.matrix);
          waar.add(m);
          return m;
        };
      this.driehoeken += g.index.count / 3;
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
