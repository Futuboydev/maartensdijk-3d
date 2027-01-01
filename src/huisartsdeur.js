// De voordeur van de huisarts aan het Maertensplein. In de gevel zaten alleen ramen, dus hij staat als een smal portaaltje voor de muur,
// tussen twee ramen in. Dat het hier zit klopt ongeveer; hoe de deur eruitziet is een aanname. Zonder naam van de praktijk.
import * as T from 'three';
import { KOP, LICHT, VLAKTE } from './glsl.js';
import { DEUR } from './huisarts.js';
import { t } from './taal.js';
import { Vorm } from './vorm.js';

const VER = 190,
  K = { KADER: 0, GLAS: 1, STAAL: 2, STEEN: 3, BORD: 4 },
  BORD = [0.66, 2.3, 2.62]; // half breed, van en tot omhoog
function portaal() {
  const v = new Vorm();
  // x gaat naar binnen, en z naar rechts als je naar binnen kijkt
  for (const s of [-1, 1]) v.doos(0, 0.6, 0, 2.72, Math.min(s * 0.56, s * 0.78), Math.max(s * 0.56, s * 0.78), K.KADER);
  v.doos(0, 0.6, 2.18, 2.72, -0.56, 0.56, K.KADER);
  v.doos(-0.55, 0.6, 2.72, 2.8, -1.0, 1.0, K.STAAL);
  v.vlak(
    [
      [0.1, 0, -0.56],
      [0.1, 0, 0.56],
      [0.1, 2.18, 0.56],
      [0.1, 2.18, -0.56],
    ],
    [-1, 0, 0],
    K.GLAS,
  );
  for (const s of [-1, 1])
    v.doos(0.05, 0.12, 0.04, 2.16, Math.min(s * 0.45, s * 0.54), Math.max(s * 0.45, s * 0.54), K.KADER);
  for (const [a, b] of [
    [0.04, 0.3],
    [1.02, 1.1],
    [2.06, 2.16],
  ])
    v.doos(0.05, 0.12, a, b, -0.54, 0.54, K.KADER);
  v.rol([0.0, 1.2, 0.4], 1, 0.014, 0.2, K.STAAL, 12);
  for (const y of [1.03, 1.37]) v.doos(0, 0.06, y - 0.01, y + 0.01, 0.39, 0.41, K.STAAL);
  v.doos(-0.6, 0.1, -0.1, 0.03, -0.9, 0.9, K.STEEN);
  const [b, y0, y1] = BORD;
  v.vlak(
    [
      [-0.012, y0, -b],
      [-0.012, y0, b],
      [-0.012, y1, b],
      [-0.012, y1, -b],
    ],
    [-1, 0, 0],
    K.BORD,
  );
  return v;
}
function bord() {
  const c = document.createElement('canvas');
  c.width = 528;
  c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#f4f7f7';
  x.fillRect(0, 0, 528, 128);
  x.fillStyle = '#1d5a70';
  x.font = '700 76px Verdana, sans-serif';
  x.textAlign = 'center';
  x.fillText(t('Huisarts'), 264, 90, 490);
  const p = new T.CanvasTexture(c);
  p.anisotropy = 4;
  return p;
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
      }
    `,
  frag =
    KOP +
    LICHT +
    VLAKTE +
    `
      in vec3 vP,vN,vL;
      flat in int vK;
      uniform sampler2D uPlaat;
      out vec4 o;
      void main(){
        vec3 N=normalize(vN),V=normalize(uOog-vP),k,licht=vec3(0.);
        if(dot(N,V)<0.)N=-N;
        float r=texture(tRuis,vP.xz*.5+vP.y*.4).r,glans=.04,nacht=uDaglicht.z;
        vec3 R=reflect(-V,N);
        if(vK==${K.GLAS}){
          // de verlichte gang achter het glas
          float y=vL.y/2.18,d=abs(vL.z)/.56;
          k=vec3(.05);
          licht=mix(vec3(.10,.11,.10),vec3(.34,.33,.28),smoothstep(.1,1.,y))*(1.-.35*d)*(.55+.45*nacht);
          float fr=.05+.95*pow(1.-max(dot(N,V),0.),5.);
          licht=mix(licht,lin(lucht(vec3(R.x,max(R.y,.04),R.z),3.))*(R.y<0.?.35:.8),fr);
        } else if(vK==${K.STAAL}){k=vec3(.34,.35,.36)*(.8+.3*r);glans=.12;}
        else if(vK==${K.STEEN})k=vec3(.33,.32,.30)*(.7+.5*r);
        else if(vK==${K.BORD}){
          vec3 b=texture(uPlaat,vec2(vL.z/${(2 * BORD[0]).toFixed(3)}+.5,(vL.y-${BORD[1].toFixed(3)})/${(BORD[2] - BORD[1]).toFixed(3)})).rgb;
          k=b*b*.75;licht=b*b*.45*nacht;
        } else k=vec3(.018,.105,.155)*(.9+.2*r);
        vec4 l1,l2;
        plek(vP,l1,l2);
        vec3 c=k*(EZ*max(dot(N,uZon),0.)*zonlicht(vP,N)+omgevingp(N,l1,l2)+kunstlicht(vP,N))*PI1+licht;
        if(vK!=${K.GLAS})c+=omgevingp(R,l1,l2)*glans*PI1;
        o=vec4(klaar(c,vP),1.);
      }
    `;

export class Huisartsdeur {
  constructor(M) {
    const g = portaal().klaar(),
      [a, b] = DEUR.u,
      diep = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        vertexShader:
          KOP +
          `in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;void main(){gl_Position=projectionMatrix*(viewMatrix*(modelMatrix*vec4(position,1.)));}`,
        fragmentShader: KOP + `out vec4 o;void main(){o=vec4(1.);}`,
      }),
      mat = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        uniforms: { ...M.U, uPlaat: { value: bord() } },
        vertexShader: vert,
        fragmentShader: frag,
      });
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 1.4, 0), 2.2);
    for (const [m, waar] of [
      [mat, M.sc],
      [diep, M.sch],
    ]) {
      const q = new T.Mesh(g, m);
      q.matrixAutoUpdate = false;
      q.matrix.set(a, 0, -b, DEUR.x, 0, 1, 0, 0.02, b, 0, a, DEUR.z, 0, 0, 0, 1);
      q.matrixWorld.copy(q.matrix);
      waar.add(q);
      if (m === mat) this.beeld = q;
    }
    this.deur = DEUR;
    M.schp = null; // de vaste schaduwkaart opnieuw
    M.leven.push(this);
  }
  bij(oog) {
    this.beeld.visible = Math.hypot(oog.x - DEUR.x, oog.z - DEUR.z, oog.y) < VER;
  }
}
