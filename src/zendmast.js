// De zendmast van Lopik (Gerbrandytoren) bij IJsselstein, bijna negentien kilometer hiervandaan: alleen als silhouet aan de horizon.
// Zo ver tekent het spel niet. Daarom staat er een verkleinde mast dichterbij, precies in dezelfde richting en even groot in beeld.
// In de winter branden 's avonds de lampen langs de tuien: dan is het de grootste kerstboom.
import * as T from 'three';
import { KOP, LICHT } from './glsl.js';

// 52.010067 N, 5.053575 O; zelfde omrekening als in bouw/bakens.py
export const PLEK = [-9056, 16452];
export const HOOG = 366.8,
  BETON = 100, // tot hier beton, daarboven een stalen buis
  TUIEN = [155, 226, 297, 350], // zo hoog zitten ze vast, elk naar drie blokken: twaalf kabels
  BLOK = 210, // de blokken op de grond liggen zo ver van de voet, volgt uit de lengte van de tuien
  PER = 10; // lampen langs elke kabel
const RICHTING = 0.35, // hoe de drie blokken om de toren liggen is geschat
  KROMMING = 2 * 7.43e6; // de aarde is rond: zo ver weg zakt de voet achter de horizon

/** punten van kabel i (0 tot en met 11), op t van 0 (blok) tot 1 (mast); hij hangt een beetje door */
export function kabel(i, t) {
  const a = RICHTING + ((i % 3) * 2 * Math.PI) / 3,
    r = BLOK * (1 - t),
    hoog = TUIEN[Math.floor(i / 3)];
  return [Math.cos(a) * r, hoog * t - 9 * 4 * t * (1 - t) * 0.5, Math.sin(a) * r];
}
/** alle lampen: langs de kabels, de piek (soort 1), de voet (2), en rood voor vliegtuigen (3) */
export function lampen() {
  const L = [];
  for (let i = 0; i < TUIEN.length * 3; i++) for (let j = 1; j <= PER; j++) L.push([...kabel(i, j / (PER + 0.5)), 0]);
  L.push([0, HOOG - 2, 0, 1]);
  for (let i = 0; i < 6; i++) L.push([Math.cos(i * 1.047) * 14, 8, Math.sin(i * 1.047) * 14, 2]);
  for (const y of [HOOG, 226, BETON]) L.push([0, y, 0, 3]);
  return L;
}
/** waar de verkleinde mast staat: schaal, en hoe ver de echte voet onder de horizon zakt */
export function schijn(oog, bereik) {
  const ver = Math.hypot(PLEK[0] - oog.x, PLEK[1] - oog.z);
  return { ver, k: Math.min(1, bereik / ver), zak: ver ** 2 / KROMMING };
}

const KERN =
  KOP +
  `
    uniform mat4 viewMatrix,projectionMatrix;
    uniform vec3 uOog,uVoetT;
    uniform float uK,uPunt;
  `;
const MENG = {
  transparent: true,
  depthWrite: false,
  // de alfa van het beeld is het nummer voor de bewegingsvector, daar blijft dit van af
  blending: T.CustomBlending,
  blendSrcAlpha: T.ZeroFactor,
  blendDstAlpha: T.OneFactor,
};

export class Zendmast {
  constructor(M) {
    this.M = M;
    this.U = {
      ...M.U,
      uVoetT: { value: new T.Vector3() }, // de echte plek van de voet
      uK: { value: 1 },
      uPunt: { value: 0.001 }, // hoe groot een beeldpunt is op een meter afstand
      uFeest: { value: 0 }, // de lampen van de kerstboom
    };
    this.g = new T.Group();
    this.mast = this.silhouet();
    this.licht = this.lichtjes();
    this.g.add(this.mast, this.licht);
    M.voertuigen.add(this.g);
    M.leven.push(this);
  }
  bij(oog) {
    const { M, U } = this,
      { cam } = M,
      // net voor de afstand waar alles in de nevel verdwijnt: anders staan er bomen voor die je zelf niet ziet
      { ver, k, zak } = schijn(oog, Math.min(cam.far * 0.92, M.U.uVer.value.y * 0.85)),
      dag = M.U.uDaglicht.value;
    U.uVoetT.value.set(PLEK[0], -zak, PLEK[1]);
    U.uK.value = k;
    U.uPunt.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / (M.h * M.s.in);
    U.uFeest.value = M.jaar === 'winter' ? 1 : 0;
    this.ver = ver;
    // in dichte regen zie je hem niet, en overdag branden de lampen niet
    this.g.visible = M.U.uRegen.value < 0.9;
    this.licht.visible = dag.z > 0.02;
  }
  /** linten die naar je toe draaien: hoogte, richting en halve dikte */
  silhouet() {
    const P = [],
      R = [],
      S = [],
      I = [],
      lint = (punten, dik, soort) =>
        punten.forEach((p, i) => {
          const a = punten[Math.max(0, i - 1)],
            b = punten[Math.min(punten.length - 1, i + 1)],
            k = S.length / 2;
          for (const s of [-1, 1]) {
            P.push(...p);
            R.push(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
            S.push(s * dik[i], soort);
          }
          if (i) I.push(k - 2, k - 1, k, k, k - 1, k + 1);
        });
    const recht = (H, D, soort) =>
      lint(
        H.map((y) => [0, y, 0]),
        D,
        soort,
      );
    // schacht, kraag met schotels, en de buis met antennes bovenin
    recht([0, 30, 60, BETON], [5.45, 5.45, 5.45, 5.45], 0);
    recht([BETON - 9, BETON - 4], [7.4, 7.4], 0);
    recht([BETON, 200, 290, HOOG - 11], [1, 1, 1, 1], 1);
    recht([HOOG - 60, HOOG - 14], [1.5, 1.5], 1);
    recht([HOOG - 11, HOOG], [0.5, 0.2], 1);
    for (let i = 0; i < TUIEN.length * 3; i++)
      lint(
        Array.from({ length: 9 }, (_, j) => kabel(i, j / 8)),
        Array(9).fill(0.05),
        2,
      );
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3));
    g.setAttribute('a_r', new T.BufferAttribute(new Float32Array(R), 3));
    g.setAttribute('a_s', new T.BufferAttribute(new Float32Array(S), 2));
    g.setIndex(I);
    return this.maak(
      new T.Mesh(
        g,
        new T.RawShaderMaterial({
          ...MENG,
          glslVersion: T.GLSL3,
          uniforms: this.U,
          side: T.DoubleSide,
          blendSrc: T.SrcAlphaFactor,
          blendDst: T.OneMinusSrcAlphaFactor,
          vertexShader:
            KERN +
            `
              in vec3 position,a_r;
              in vec2 a_s;
              uniform vec4 uDaglicht;
              out vec3 vR;
              out float vD;
              flat out float vS;
              void main(){
                vec3 r=position+uVoetT-uOog;
                float w=abs(a_s.x),b=max(w,length(r)*uPunt*.95);
                // nooit smaller dan een beeldpunt; wat te breed is, wordt doorzichtig. De buis blijft altijd net te zien
                vD=min(1.,w/b);
                if(a_s.y<1.5)vD=max(vD,mix(.35,.85,uDaglicht.x));
                vS=a_s.y;
                vR=r+normalize(cross(a_r,r))*sign(a_s.x)*b;
                gl_Position=projectionMatrix*(viewMatrix*vec4(uOog+vR*uK,1.));
              }
            `,
          fragmentShader:
            KOP +
            LICHT +
            `
              in vec3 vR;
              in float vD;
              flat in float vS;
              out vec4 o;
              void main(){
                vec3 d=normalize(vR);
                vec3 a=vS<.5?vec3(.20,.195,.185):vec3(.11,.115,.12);
                vec3 lucht_=hem(lucht(normalize(vec3(d.x,max(d.y,0.)+.03,d.z)),4.));
                vec3 c=mix(lucht_,afwerking(a*omgeving(vec3(-d.x,.0,-d.z))*PI1),.88);
                // op de grond verdwijnt de voet achter wat er tussen ligt
                float voet=max(uVlieg.x,smoothstep(-.0006,.0022,d.y));
                o=vec4(c,vD*voet*(1.-smoothstep(.0,.8,uRegen)));
              }
            `,
        }),
      ),
    );
  }
  lichtjes() {
    const L = lampen(),
      g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(L.flatMap((l) => l.slice(0, 3))), 3));
    g.setAttribute('a_k', new T.BufferAttribute(new Float32Array(L.map((l) => l[3])), 1));
    return this.maak(
      new T.Points(
        g,
        new T.RawShaderMaterial({
          ...MENG,
          glslVersion: T.GLSL3,
          uniforms: this.U,
          blendSrc: T.OneFactor,
          blendDst: T.OneFactor,
          vertexShader:
            KERN +
            `
              uniform float uFeest,uRegen;
              uniform vec4 uDaglicht,uVlieg;
              in vec3 position;
              in float a_k;
              out vec3 vC;
              void main(){
                vec3 r=position+uVoetT-uOog;
                float d=length(r),
                  // zo dik ziet een felle lamp eruit door de damp ertussen, met een ondergrens in beeldpunten
                  maat=(a_k<.5?9.:a_k<1.5?26.:14.)/(d*uPunt),klein=a_k<.5?1.7:a_k<1.5?4.:2.6;
                gl_PointSize=max(maat,klein);
                vC=a_k<.5?vec3(1.,.80,.48)*1.3:a_k<1.5?vec3(1.,.93,.80)*1.6:a_k<2.5?vec3(1.,.80,.52)*.6:vec3(1.,.10,.05)*1.1;
                // van heel ver vallen de lampen over elkaar: dan elk wat zwakker, anders wordt het een witte vlek
                vC*=pow(min(1.,maat/klein),.72);
                vC*=a_k<2.5?uFeest:1.;
                vC*=uDaglicht.z*(1.-smoothstep(0.,.8,uRegen))*max(uVlieg.x,smoothstep(-.0006,.0016,r.y/d));
                gl_Position=projectionMatrix*(viewMatrix*vec4(uOog+r*uK,1.));
              }
            `,
          fragmentShader:
            KOP +
            `
              in vec3 vC;
              out vec4 o;
              void main(){
                float r=length(gl_PointCoord-.5)*2.;
                o=vec4(vC*pow(max(1.-r*.8,0.),1.5),0.);
              }
            `,
        }),
      ),
    );
  }
  maak(o) {
    o.frustumCulled = false;
    o.matrixAutoUpdate = false;
    o.renderOrder = 8;
    return o;
  }
}
