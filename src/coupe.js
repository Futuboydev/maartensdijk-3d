// Een rijtuig van de stoptrein van binnen: banken, ramen, deuren en lampen. Past precies in de bak uit trein.js.
import * as T from 'three';
import { KOP, LICHT } from './glsl.js';
import { SPOOR } from './trein.js';
import { Vorm } from './vorm.js';

const VLOER = SPOOR + 0.58,
  DAK = SPOOR + 2.98,
  WAND = 1.36, // binnenkant van de zijwand
  EIND = 11.7,
  RAAM = 1.9, // elke zoveel meter een raam, net als in de shader van trein.js
  HALF = 0.78,
  ONDER = SPOOR + 1.69,
  BOVEN = SPOOR + 2.59,
  DEUR = [5.7, -6.5],
  OPENING = 0.68,
  // soorten materiaal
  TAPIJT = 0,
  LICHTWAND = 1,
  BANK = 2,
  LAMP = 3,
  GEEL = 4,
  GRIJS = 5,
  DONKER = 6,
  // banken bij deze ramen; bij de deuren is het open
  BIJ = [-5, -2, -1, 0, 1, 2, 4, 5];
/** zo hoog zit je op de bank */
export const ZITTING = VLOER + 0.49;
/** je ogen: vooruit, omhoog en opzij, aan een van de twee kanten bij het raam */
export const stoel = (kant) => [-0.72, SPOOR + 1.98, kant * 0.92];

/** wat er van a tot b overblijft als deze stukken eruit gaan */
export function rest(a, b, uit) {
  const L = [];
  for (const [p, q] of [...uit].sort((m, n) => m[0] - n[0])) {
    if (p > a) L.push([a, Math.min(p, b)]);
    a = Math.max(a, q);
  }
  if (a < b) L.push([a, b]);
  return L.filter(([p, q]) => q - p > 0.01);
}

function schil() {
  const V = new Vorm(),
    deuren = DEUR.map((d) => [d - OPENING, d + OPENING]),
    ramen = [];
  for (let k = -6; k <= 6; k++)
    for (const r of rest(
      k * RAAM - HALF,
      k * RAAM + HALF,
      deuren.map(([a, b]) => [a - 0.18, b + 0.18]),
    ))
      if (r[0] > -EIND + 0.2 && r[1] < EIND - 0.2) ramen.push(r);
  V.doos(-EIND, EIND, VLOER - 0.04, VLOER, -WAND, WAND, TAPIJT);
  V.doos(-EIND, EIND, DAK, DAK + 0.03, -1.1, 1.1, LICHTWAND);
  for (const z of [-0.42, 0.42]) V.doos(-EIND + 0.4, EIND - 0.4, DAK - 0.02, DAK, z - 0.08, z + 0.08, LAMP);
  for (const s of [-1, 1]) {
    const wand = (a, b, y0, y1, k = LICHTWAND) =>
      V.doos(a, b, y0, y1, Math.min(s * WAND, s * (WAND + 0.05)), Math.max(s * WAND, s * (WAND + 0.05)), k);
    // schuin stuk naar het plafond, met een bagagerek eronder
    V.blok([0, DAK - 0.1, s * 1.24], [EIND, 0, 0], [0, 0.13, -s * 0.13], [0, 0.012, s * 0.012], LICHTWAND);
    for (const [a, b] of rest(-EIND, EIND, deuren)) {
      wand(a, b, VLOER, ONDER);
      wand(a, b, BOVEN, DAK - 0.2);
      if (b - a > 3) {
        V.doos(a + 0.15, b - 0.15, SPOOR + 2.66, SPOOR + 2.685, s > 0 ? 0.98 : -WAND, s > 0 ? WAND : -0.98, GRIJS);
        V.doos(a + 0.15, b - 0.15, SPOOR + 2.66, SPOOR + 2.73, s * 0.97 - 0.012, s * 0.97 + 0.012, GRIJS);
        // vensterbank met de verwarming eronder
        V.doos(a, b, ONDER - 0.03, ONDER, s > 0 ? WAND - 0.06 : -WAND, s > 0 ? WAND : -WAND + 0.06, GRIJS);
        V.doos(a, b, VLOER, VLOER + 0.16, s > 0 ? WAND - 0.1 : -WAND, s > 0 ? WAND : -WAND + 0.1, DONKER);
      }
    }
    for (const [a, b] of rest(-EIND, EIND, [...deuren, ...ramen])) wand(a, b, ONDER, BOVEN);
    for (const [a, b] of ramen)
      for (const [p, q, y0, y1] of [
        [a, a + 0.03, ONDER, BOVEN],
        [b - 0.03, b, ONDER, BOVEN],
        [a, b, ONDER, ONDER + 0.025],
        [a, b, BOVEN - 0.025, BOVEN],
      ])
        V.doos(p, q, y0, y1, s > 0 ? WAND - 0.012 : -WAND, s > 0 ? WAND : -WAND + 0.012, DONKER);
    for (const [a, b] of deuren) {
      wand(a, b, SPOOR + 2.86, DAK - 0.2, GEEL);
      // glazen schot en een stang naast de deur
      for (const x of [a - 0.2, b + 0.2]) {
        V.doos(x - 0.02, x + 0.02, VLOER, VLOER + 0.95, s > 0 ? 0.62 : -WAND, s > 0 ? WAND : -0.62, GRIJS);
        V.rol([x, (VLOER + DAK) / 2, s * 0.62], 1, 0.018, (DAK - VLOER) / 2, GEEL, 8);
      }
    }
    for (const k of BIJ)
      for (const r of [-1, 1]) {
        // r = de kant van het raam waar de rugleuning staat; je kijkt naar de overkant
        const x = k * RAAM + r * 0.9,
          z0 = s > 0 ? 0.4 : -1.32,
          z1 = z0 + 0.92,
          m = (z0 + z1) / 2;
        V.blok([x - r * 0.27, VLOER + 0.43, m], [0.25, 0, 0], [0, 0.06, 0], [0, 0, 0.46], BANK);
        V.blok([x - r * 0.02, VLOER + 0.75, m], [0.045, 0, 0], [r * 0.05, 0.33, 0], [0, 0, 0.46], BANK);
        V.doos(x - 0.03, x + 0.03, VLOER, VLOER + 0.4, m - 0.1, m + 0.1, DONKER);
        for (const z of [z0 + 0.23, z1 - 0.23])
          V.blok([x + r * 0.02, VLOER + 1.09, z], [0.05, 0, 0], [r * 0.01, 0.1, 0], [0, 0, 0.17], BANK);
        // greep aan de kant van het gangpad
        const g = s > 0 ? z0 : z1;
        V.doos(x - 0.04, x + 0.08, VLOER + 1.04, VLOER + 1.16, g - 0.015, g + 0.015, GEEL);
      }
    // tafeltje bij het raam
    for (const k of BIJ)
      V.doos(
        k * RAAM - 0.2,
        k * RAAM + 0.2,
        ONDER - 0.1,
        ONDER - 0.07,
        s > 0 ? 0.98 : -WAND,
        s > 0 ? WAND : -0.98,
        GRIJS,
      );
  }
  // kopwanden met een deur naar het volgende rijtuig
  for (const e of [-1, 1]) {
    const x = e * EIND;
    for (const s of [-1, 1])
      V.doos(x - 0.02, x + 0.02, VLOER, DAK, s > 0 ? 0.45 : -WAND, s > 0 ? WAND : -0.45, LICHTWAND);
    V.doos(x - 0.02, x + 0.02, VLOER + 2.05, DAK, -0.45, 0.45, LICHTWAND);
    V.doos(x + e * 0.03, x + e * 0.05, VLOER, VLOER + 2.05, -0.45, 0.45, DONKER);
    for (const s of [-1, 1]) V.doos(x - 0.03, x + 0.03, VLOER, VLOER + 2.05, s * 0.45 - 0.03, s * 0.45 + 0.03, GEEL);
  }
  return V;
}
/** een helft van een deur, met een raam erin; het midden zit op 0 */
function deur() {
  const V = new Vorm(),
    h = OPENING / 2,
    d = (a, b, y0, y1, k = GEEL) => V.doos(a, b, SPOOR + y0, SPOOR + y1, -0.02, 0.02, k);
  d(-h, h, 0.58, 1.56);
  d(-h, h, 2.6, 2.86);
  d(-h, -0.21, 1.56, 2.6);
  d(0.21, h, 1.56, 2.6);
  d(-h, -h + 0.012, 0.58, 2.86, DONKER);
  d(h - 0.012, h, 0.58, 2.86, DONKER);
  return V;
}

export class Coupe {
  constructor(M) {
    this.g = new T.Group();
    this.g.visible = false;
    this.U = { ...M.U, uNr: { value: 20 }, uDraai: { value: new T.Vector2(1, 0) } };
    const mat = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        uniforms: this.U,
        side: T.DoubleSide,
        vertexShader:
          KOP +
          `
            in vec3 position,a_n;
            in float a_k;
            uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
            out vec3 vP,vN,vL;
            flat out float vK;
            void main(){
              vP=(modelMatrix*vec4(position,1.)).xyz;
              vN=mat3(modelMatrix)*a_n;
              vL=position;
              vK=a_k;
              gl_Position=projectionMatrix*(viewMatrix*vec4(vP,1.));
            }
          `,
        fragmentShader:
          KOP +
          LICHT +
          `
            in vec3 vP,vN,vL;
            flat in float vK;
            uniform float uNr;
            uniform vec2 uDraai;
            out vec4 o;
            void main(){
              vec3 N=normalize(vN),V=normalize(uOog-vP);
              if(dot(N,V)<0.)N=-N;
              vec4 r=texture(tRuis,vL.xz*2.3+vL.y*1.7);
              vec3 a=vK<.5?vec3(.055,.060,.075)*(.7+.6*r.g):vK<1.5?vec3(.52,.53,.52):vK<2.5?vec3(.020,.042,.115):vK<3.5?vec3(1.):vK<4.5?vec3(.72,.43,.018):vK<5.5?vec3(.24,.25,.26):vec3(.02);
              // de stof van de banken heeft een ruitje
              if(vK>1.5&&vK<2.5)a*=.75+.35*r.b+.35*step(.82,fract(vL.y*9.+vL.x*9.))*step(.5,fract(vL.z*7.));
              // hoe dichter bij een raam, hoe meer daglicht; van boven komen de lampen
              float hoog=vL.y-${SPOOR.toFixed(2)},raam=smoothstep(.0,1.36,abs(vL.z))*.55+.45,laag=mix(.35,1.,smoothstep(.58,1.7,hoog));
              vec3 om=(omgeving(N)*.34+omgeving(vec3(0.,1.,0.))*.20)*raam*laag;
              // zon door de ramen: vanaf hier naar de zon, en kijken of daar glas zit
              vec3 z=vec3(uDraai.x*uZon.x-uDraai.y*uZon.z,uZon.y,uDraai.y*uZon.x+uDraai.x*uZon.z);
              float ver=(${WAND.toFixed(2)}*sign(z.z)-vL.z)/(abs(z.z)<.02?.02*sign(z.z+1e-5):z.z);
              vec3 q=vL+z*ver;
              float w=abs(fract(q.x/${RAAM.toFixed(1)}+.5)-.5)*${RAAM.toFixed(1)},h=q.y-${SPOOR.toFixed(2)};
              float zon=smoothstep(.80,.76,w)*smoothstep(1.67,1.71,h)*smoothstep(2.61,2.57,h)*step(.86,abs(abs(q.x+.4)-6.1))*step(.05,ver);
              vec3 c=a*(om*3.14+EZ*max(dot(N,uZon),0.)*zon*.8)*PI1;
              // de lampen
              c+=a*vec3(1.,.93,.82)*(.10+.10*max(N.y,0.))*mix(.7,1.,laag);
              if(vK>2.5&&vK<3.5)c=vec3(1.9,1.8,1.65);
              c+=lin(lucht(reflect(-V,N),4.))*.05*pow(1.-max(dot(N,V),0.),4.)*step(.5,vK)*(1.-step(1.5,vK)*step(vK,2.5));
              o=vec4(klaar(c,vP),1.-uNr/255.);
            }
          `,
      }),
      mesh = (v) => {
        const o = new T.Mesh(v.klaar ? v.klaar() : v, mat);
        o.frustumCulled = false;
        this.g.add(o);
        return o;
      };
    mesh(schil());
    const blad = deur().klaar();
    // per deur en kant twee helften: [mesh, midden, kant, links of rechts]
    this.deuren = DEUR.flatMap((d) => [-1, 1].flatMap((kant) => [-1, 1].map((s) => ({ o: mesh(blad), d, kant, s }))));
    M.voertuigen.add(this.g);
  }
  /** k = de bak uit trein.js, nr = nummer voor de beweging, open = hoe ver de deuren aan de kant van het perron open zijn, perron = 1 rechts, -1 links */
  zet(k, nr, open, perron = 1) {
    this.U.uNr.value = nr;
    this.U.uDraai.value.set(Math.cos(k.r), Math.sin(k.r));
    this.g.position.set(k.x, 0, k.z);
    this.g.rotation.y = k.r;
    for (const { o, d, kant, s } of this.deuren)
      o.position.set(d + s * (OPENING / 2 + (kant === perron ? open * 0.62 : 0)), 0, kant * (WAND + 0.045));
  }
}
