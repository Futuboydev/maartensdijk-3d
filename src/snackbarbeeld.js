// De snackbar in beeld: bruisend vet, friet die goudbruin wordt, warme lampen, lichtbakken met de prijzen en de klant. De vormen staan
// in snackbarvorm.js, wat er gebeurt in snackbar.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { DAMPFRAG, dampvorm, DAMPVERT } from './bakkerbeeld.js';
import { KOP, LICHT } from './glsl.js';
import { DEUR, FRIET, MEUBELS, PLEK, PORTIES, REK, SOORTEN, STUKS, ZAAL } from './snackbar.js';
import {
  bakje,
  BAKPLEK,
  BLAD,
  BORDEN,
  dienblad,
  glas,
  hap,
  K,
  KASSA,
  klodder,
  LAMPEN,
  mand,
  NEERZET,
  PANX,
  PUI,
  schaal,
  VET,
  WERK,
  zaal,
} from './snackbarvorm.js';
import { t } from './taal.js';
import { BUITEN, f, glasfrag, klem, PLAAT, toeval, uv, vert, winkellicht, Winkelbeeld, zacht } from './winkelbeeld.js';

const HOEVEEL = [420, 24, 24, 24], // zoveel happen van een soort tegelijk
  PORTIE = 22; // frietjes in een bakje
export const NAAM = [() => t('Friet'), () => t('Kroket'), () => t('Frikandel'), () => t('Kaassoufflé')];

const GLSL = winkellicht({
  zaal: ZAAL,
  pui: PUI,
  lampen: LAMPEN,
  meubels: MEUBELS,
  lamp: 'vec3(2.25,2.0,1.65)',
  om: ['vec3(.20,.15,.11)', 'vec3(.29,.265,.225)'],
  extra: `{
      // de lichtbakken met de prijzen, en de warme lamp boven de schepbak
      vec3 d=vec3(6.0,2.38,clamp(p.z,-2.6,2.5))-p;float q=dot(d,d)+.3;d/=sqrt(q);
      L+=vec3(1.0,.96,.85)/(q*.6+sqrt(q)*.5)*(p.x<6.05?1.:0.)*max(dot(n,d)*.7+.3,0.);
      d=vec3(6.14,1.48,.6)-p;q=dot(d,d)+.02;d/=sqrt(q);
      L+=vec3(.42,.17,.05)/(q+.05)*max(d.y,0.)*max(dot(n,d)*.8+.2,0.);
      d=vec3(6.02,1.42,clamp(p.z,1.3,2.9))-p;q=dot(d,d)+.02;d/=sqrt(q);
      if(p.z>1.24&&p.z<2.96&&p.x>5.93&&p.y<1.47)L+=vec3(.34,.17,.06)/(q+.06)*max(dot(n,d)*.8+.2,0.);
    }`,
});
const VLAKKEN = {
    bord: [0, 0, 512, 186],
    scherm: [512, 190, 512, 400],
    kaart: [0, 400, 512, 122],
  },
  KIER = 190;
const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    uniform vec2 uBakt;
    out vec4 o;
    ${BUITEN}
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=texture(tRuis,m*.21).r,fijn=texture(tRuis,m*2.3).r;
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LAMP}){licht(vec3(5.0,4.2,3.0));return;}
      if(vK==${K.WARM}){licht(vec3(5.2,2.3,.75));return;}
      if(vK==${K.KOELWIT}){licht(vec3(.80,.92,.97)*(p.x>5.?.42+.2*fijn:.5+.3*smoothstep(.2,1.8,p.y)));return;}
      if(vK==${K.SCHERM}){
        licht(tekst(${uv(VLAKKEN.scherm, `(${f(KASSA + 0.17)}-p.z)/.34`, `(p.y-${f(BLAD + 0.14)})/.22`)})*1.7+.01);
        return;
      }
      if(vK==${K.BORD}){
        float r=p.z<${f((BORDEN[0][1] + BORDEN[1][0]) / 2)}?0.:p.z<${f((BORDEN[1][1] + BORDEN[2][0]) / 2)}?1.:2.;
        float z=r<.5?${f(BORDEN[0][0])}:r<1.5?${f(BORDEN[1][0])}:${f(BORDEN[2][0])};
        vec2 u=${uv(VLAKKEN.bord, `(p.z-z)/${f(BORDEN[0][1] - BORDEN[0][0])}`, '(p.y-2.09)/.6')};
        u+=r<.5?vec2(0.):r<1.5?vec2(.5,0.):vec2(0.,-${f(KIER / PLAAT)});
        licht(tekst(u)*1.35+.01);
        return;
      }
      if(vK==${K.VLOER}){
        // zwart en wit geblokt
        vec2 u=p.xz/.30,c=floor(u);
        float w=mod(c.x+c.y,2.);
        k=mix(vec3(.54,.52,.46),vec3(.040,.040,.042),w)*(.86+.2*texture(tRuis,c*.37).r+.1*fijn);
        k*=1.-.4*max(naad(u.x,.012),naad(u.y,.012));
        if(p.x<.0)k=vec3(.10,.085,.065)*(.7+.6*fijn);
        glans=.06;ruw=60.;
      } else if(vK==${K.MUUR}){
        vec2 u=vec2(an.x>.6?p.z:p.x,p.y)/vec2(.15,.15);
        if(p.x>2.95||p.y<1.15){
          k=vec3(.69,.71,.70)*(.93+.1*texture(tRuis,floor(u)*.31).r)*(1.-.30*max(naad(u.x,.025),naad(u.y,.025)));
          glans=.07;ruw=60.;
          // rode rand
          if(p.x<=2.95&&p.y>1.05)k=vec3(.42,.035,.030)*(.9+.2*vuil);
        } else k=vec3(.68,.55,.33)*(.92+.12*vuil);
      } else if(vK==${K.PLAFOND}){
        // systeemplafond
        vec2 u=p.xz/.6;
        k=vec3(.66,.655,.63)*(.94+.1*fijn)*(1.-.35*max(naad(u.x,.012),naad(u.y,.012)));
      } else if(vK==${K.STAAL}){
        vec3 R=reflect(-V,n);
        float b=texture(tRuis,vec2((p.x+p.z)*.6,p.y*7.)).r,op=smoothstep(-.25,.55,R.y+.12*(b-.5));
        k=mix(vec3(.16,.155,.15),vec3(.50,.505,.50),op)*(.86+.2*b);
        glans=.30;ruw=46.;
      } else if(vK==${K.ROOD}){k=vec3(.44,.028,.026)*(.9+.2*vuil);glans=.10;ruw=36.;}
      else if(vK==${K.WIT}){k=vec3(.66,.655,.62)*(.93+.1*vuil);glans=.06;}
      else if(vK==${K.ZWART}){k=vec3(.022)*(.8+.4*fijn);glans=.05;ruw=40.;}
      else if(vK==${K.GRIJS}){k=vec3(.17,.175,.18)*(.9+.2*fijn);glans=.06;}
      else if(vK==${K.HOUT}){
        float q=texture(tRuis,vec2(p.z*.12,p.x*2.6)).r,r=texture(tRuis,vec2(p.z*.4,p.x*8.)+.3).r;
        k=vec3(.40,.245,.125)*(.62+.45*q+.30*r);glans=.09;ruw=50.;
      } else if(vK==${K.OLIE}){
        // heet vet: goud, met belletjes als er iets in ligt
        float b=p.z<${f((PLEK.pan[0][1] + PLEK.pan[1][1]) / 2)}?uBakt.x:uBakt.y;
        vec2 c=vec2(p.x-${f(PANX)},p.z-(p.z<${f((PLEK.pan[0][1] + PLEK.pan[1][1]) / 2)}?${f(PLEK.pan[0][1])}:${f(PLEK.pan[1][1])}));
        float in0=1.-smoothstep(.8,1.25,length(c/vec2(.22,.19))),s=0.;
        for(int i=0;i<3;i++){
          vec2 u=c*(26.+17.*float(i))+vec2(float(i)*3.1,-float(i)*1.7),g=floor(u),h=fract(u)-.5;
          float r=fract(sin(dot(g,vec2(12.9,78.2)))*43758.5),l=fract(uKlok*(1.1+r)+r*9.);
          s=max(s,smoothstep(.12,.0,abs(length(h)-.42*l))*(1.-l));
        }
        n=normalize(n+vec3(s-.3,0.,.3-s)*b*in0*.5);
        k=mix(vec3(.26,.125,.018),vec3(.74,.52,.20),b*in0*(.35*s+.45*smoothstep(.45,.75,texture(tRuis,c*7.+uKlok*.35).r)));
        glans=.12;ruw=90.;
      } else if(vK==${K.KAART}){
        float r=floor((p.z-${f(REK[0] - 0.275)})/.55);
        k=tekst(${uv(VLAKKEN.kaart, `(p.z-(${f(REK[0])}+r*.55)+.23)/.46`, '(p.y-1.51)/.11')}-vec2(0.,r*${f(VLAKKEN.kaart[3] / PLAAT)}));
      } else if(vK==${K.MAYO}){k=vec3(.78,.71,.47);glans=.14;ruw=60.;}
      else if(vK==${K.KETCHUP}){k=vec3(.50,.018,.010);glans=.16;ruw=70.;}
      else if(vK==${K.DRAAD}){
        // gaas van staaldraad
        vec2 u=(an.y>.6?vE.xz:abs(vE.x)>.199?vE.zy:vE.xy)/.0145,g=abs(fract(u)-.5);
        float w=max(fwidth(u.x),fwidth(u.y));
        if(max(g.x,g.y)<.38-min(w,.5)*.2)discard;
        k=vec3(.34,.335,.32);glans=.3;ruw=40.;
      } else if(vK==${K.PAPIER}){k=vec3(.70,.68,.63)*(.93+.1*fijn);}
      else if(vK==${K.SCHAAL}){k=vec3(.50,.58,.64)*(.93+.1*fijn);glans=.05;}
      else if(vK==${K.BLIK}){
        float r=floor((p.y-.13)/.32),q=floor(fract(sin(r*7.+floor((p.x-2.14)/.162)*3.)*43.)*5.);
        k=q<1.?vec3(.50,.03,.02):q<2.?vec3(.62,.30,.03):q<3.?vec3(.05,.22,.08):q<4.?vec3(.05,.10,.34):vec3(.55,.56,.57);
        glans=.16;ruw=50.;
      }
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;
// het eten: a_z = hoe gaar, en een tint
const HAPVERT =
  KOP +
  `
    in vec3 position,a_n;in vec2 a_z;in mat4 instanceMatrix;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    out vec3 vL,vN,vE;flat out vec2 vZ;
    void main(){
      vZ=a_z;vE=position;
      mat4 m=modelMatrix*instanceMatrix;
      vec4 w=m*vec4(position,1.);
      vL=(uHuis*w).xyz;
      vN=mat3(uHuis)*(mat3(m)*a_n);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
const HAPFRAG =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;flat in vec2 vZ;
    uniform int uSoort;
    out vec4 o;
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),k;
      if(dot(n,V)<0.)n=-n;
      float a=texture(tRuis,vec2(vE.x+vE.z,vE.y)*11.+vZ.y*7.).r,b=texture(tRuis,vec2(vE.x-vE.z,vE.y)*43.+vZ.y).r;
      float g=vZ.x*(.88+.24*vZ.y)+(a-.5)*.22,glans=.05;
      if(uSoort==0){
        // de punten kleuren het eerst
        g+=.22*smoothstep(.022,.036,abs(vE.y))*vZ.x;
        k=mix(vec3(.80,.72,.50),vec3(.80,.55,.17),smoothstep(.15,.85,g));
        k=mix(k,vec3(.55,.27,.055),smoothstep(.95,1.5,g));
      } else if(uSoort==2){
        k=mix(vec3(.42,.27,.20),vec3(.27,.115,.050),smoothstep(.1,.95,g));
        k=mix(k,vec3(.13,.050,.022),smoothstep(1.05,1.6,g));glans=.12;
      } else {
        // paneermeel
        k=mix(vec3(.74,.55,.30),uSoort==1?vec3(.52,.245,.060):vec3(.62,.34,.085),smoothstep(.1,.95,g));
        k=mix(k,vec3(.26,.105,.030),smoothstep(1.05,1.6,g));
        k*=.72+.56*b;n=normalize(n+(b-.5)*.5);
      }
      k=mix(k,vec3(.020,.015,.012),smoothstep(1.65,2.1,g));
      o=uit(zaallicht(vL,n,V,k,glans,22.,.8+.2*b));
    }
  `;

export class Snackbarbeeld extends Winkelbeeld {
  /** model = speler.json, W = wat er gebeurt, uit snackbar.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    super(M, W, S, DEUR);
    this.eigen.uBakt = { value: new T.Vector2() };
    const { erbij, mat } = this,
      bakt = { uBakt: this.eigen.uBakt },
      vast = mat(vert, frag, bakt),
      rij = (vorm, n) => {
        const klaar = vorm.klaar();
        return Array.from({ length: n }, () => {
          const q = erbij(klaar, vast);
          q.matrixAutoUpdate = q.visible = false;
          return q;
        });
      };
    erbij(zaal().klaar(), vast);
    this.mand = rij(mand(), 3); // links, rechts, in je hand
    [this.schaal] = rij(schaal(), 1);
    this.blad = rij(dienblad(), 3); // in je hand, op de toonbank, bij de klant
    this.bakje = rij(bakje(), 6);
    this.klodder = [0, 1].map((s) => rij(klodder(s), 6));
    this.hap = HOEVEEL.map((aantal, soort) => {
      const vorm = hap(soort).klaar();
      vorm.setAttribute('a_z', new T.InstancedBufferAttribute(new Float32Array(aantal * 2), 2));
      const q = erbij(
        vorm,
        mat(HAPVERT, HAPFRAG, { uSoort: { value: soort } }),
        (v, m) => new T.InstancedMesh(v, m, aantal),
        aantal / 2,
      );
      q.count = 0;
      return q;
    });
    this.volk(M, model, GLSL);
    const los = { transparent: true, depthWrite: false };
    erbij(glas().klaar(), mat(vert, glasfrag(GLSL, LAMPEN), {}, los)).renderOrder = 2;
    this.damp = PLEK.pan.map(([, z]) => {
      const uDamp = { value: new T.Vector4(PANX, VET, z, 0) },
        q = erbij(dampvorm(), mat(DAMPVERT, DAMPFRAG, { uDamp, uDampkleur: { value: new T.Vector3(1, 1, 1) } }, los));
      q.renderOrder = 3;
      return q;
    });
  }
  /** de prijzen, de kaartjes bij de vitrine, en op de kassa wat er nog bij moet */
  schrijf(p = this.plaat) {
    const { W } = this,
      x = this.doek.getContext('2d'),
      zet = (tekst, a, b, maat, kleur, breed = 999, dik = 700) => {
        x.fillStyle = kleur;
        x.font = `${dik} ${maat}px Arial, sans-serif`;
        x.fillText(tekst, a, b, breed);
      },
      bord = (i, kop, regels) => {
        const [a, b] = [(i % 2) * 512, Math.floor(i / 2) * KIER];
        x.fillStyle = '#fff3d6';
        x.fillRect(a, b, 512, 186);
        x.fillStyle = '#b3201c';
        x.fillRect(a, b, 512, 48);
        x.textAlign = 'center';
        zet(kop, a + 256, b + 37, 36, '#fff3d6', 480);
        regels.forEach(([naam, prijs], j) => {
          x.textAlign = 'left';
          zet(naam, a + 26, b + 86 + j * 40, 32, '#33241c', 330, 600);
          x.textAlign = 'right';
          zet(prijs, a + 486, b + 86 + j * 40, 32, '#b3201c', 130);
        });
      };
    x.textBaseline = 'alphabetic';
    bord(0, t('Friet'), [
      [t('Friet zonder'), '€ 2,50'],
      [t('Friet met mayonaise'), '€ 3,00'],
      [t('Friet met ketchup'), '€ 3,00'],
    ]);
    bord(1, t('Snacks'), [
      [NAAM[1](), '€ 2,25'],
      [NAAM[2](), '€ 2,25'],
      [NAAM[3](), '€ 2,50'],
    ]);
    bord(2, t('Vers gebakken'), [
      [t('Limonade'), '€ 2,00'],
      [t('Water'), '€ 1,50'],
      [t('Eet smakelijk!'), ''],
    ]);
    const [, ky, kb, kh] = VLAKKEN.kaart;
    x.textAlign = 'center';
    [1, 2, 3].forEach((i, j) => {
      x.fillStyle = '#fff3d6';
      x.fillRect(0, ky + j * kh, kb, kh);
      zet(NAAM[i](), kb / 2, ky + j * kh + 84, 68, '#b3201c', 470);
    });
    const [sx, sy, sb, sh] = VLAKKEN.scherm;
    x.fillStyle = '#0f1a1c';
    x.fillRect(sx, sy, sb, sh);
    const { nog, wens } = W;
    if (nog) {
      const regels = nog.flatMap((q, i) => (wens[i] ? [[NAAM[i](), q]] : []));
      if (W.klant.saus < 2) regels.push([W.klant.saus ? t('Ketchup') : t('Mayonaise'), W.sausNodig ? 1 : 0]);
      regels.forEach(([naam, q], j) => {
        const y = sy + 66 + j * 68;
        x.textAlign = 'left';
        zet(naam, sx + 28, y, 44, q ? '#ffffff' : '#5f7a70', 330, 400);
        x.textAlign = 'right';
        zet(q ? `${q}×` : '✓', sx + sb - 24, y, 46, q ? '#ffd166' : '#6fd08c', 100);
      });
    }
    p.needsUpdate = true;
  }
  /** nog een hap van soort s; E = de draai, P = de plek, in de maten van m */
  leg(s, g, tint, m) {
    const q = this.hap[s];
    if (q.count >= HOEVEEL[s]) return;
    X.compose(P, Q.setFromEuler(E), SC.set(1, 1, 1));
    if (m) X.premultiply(m);
    q.setMatrixAt(q.count, X);
    q.geometry.getAttribute('a_z').setXY(q.count, g, tint);
    q.count++;
  }
  /** een berg friet: aantal, plek van het midden, halve maten en hoe hoog hij wordt; boven op de berg liggen ze in het midden */
  berg(aantal, [x, y, z], [bx, bz, h], g, zaad, m) {
    for (let i = 0; i < aantal; i++) {
      const q = i / aantal,
        smal = 1 - 0.55 * q * q;
      P.set(
        x + (toeval(i, zaad) * 2 - 1) * bx * smal,
        y + 0.008 + h * q,
        z + (toeval(i, zaad + 1) * 2 - 1) * bz * smal,
      );
      E.set(Math.PI / 2 + (toeval(i, zaad + 2) - 0.5) * 0.8, 0, toeval(i, zaad + 3) * 6.28, 'YXZ');
      E.y = toeval(i, zaad + 4) * 6.28;
      this.leg(FRIET, g, toeval(i, zaad + 5), m);
    }
  }
  /** wat er in een mandje of schaal ligt */
  inMand(soort, g, m, tt = 0) {
    if (!soort) return this.berg(PORTIES * PORTIE, [0, 0, 0], [0.13, 0.11, 0.075], g, 3, m);
    for (let i = 0; i < STUKS; i++) {
      P.set(0.01 * i, 0.045 + 0.004 * Math.sin(tt * 9 + i * 2), (i - 1) * 0.1);
      E.set(0, 0, Math.PI / 2 + 0.06 * Math.sin(i * 5), 'XYZ');
      this.leg(soort, g, toeval(i, 7), m);
    }
  }
  /** een dienblad met alles wat erop ligt; nr = welk blad */
  dien(nr, bos, m) {
    const w = this.blad[nr];
    w.visible = !!bos;
    for (let i = 0; i < 2; i++) {
      const q = this.bakje[nr * 2 + i],
        er = !!bos && i < bos.n[FRIET];
      q.visible = er;
      for (const s of [0, 1]) this.klodder[s][nr * 2 + i].visible = er && bos.saus === s + 1;
      if (!er) continue;
      q.matrix.copy(m).multiply(Y.makeTranslation(-0.055, 0.009, (i - 0.5) * 0.17 * (bos.n[FRIET] > 1 ? 1 : 0)));
      this.berg(PORTIE, [0, 0.004, 0], [0.036, 0.045, 0.045], this.W.gaar[FRIET], 11 + i * 7, q.matrix);
      if (bos.saus)
        this.klodder[bos.saus - 1][nr * 2 + i].matrix.copy(q.matrix).multiply(Y.makeTranslation(0, 0.062, 0));
    }
    if (!bos) return;
    w.matrix.copy(m);
    let j = 0;
    for (let s = 1; s < SOORTEN; s++)
      for (let i = 0; i < bos.n[s]; i++, j++) {
        P.set(0.055 + 0.035 * Math.floor(j / 2), 0.03, (j % 2 ? 0.07 : -0.07) * (som(bos.n) - bos.n[0] > 1 ? 1 : 0));
        E.set(Math.PI / 2, 0, 0, 'XYZ');
        this.leg(s, this.W.gaar[s], toeval(j, 5), m);
      }
  }
  /** blik = waar jij staat, in maten van de snackbar */
  tik(dt, blik) {
    this.tijd += dt;
    const { W, eigen: e, tijd: tt } = this,
      { hand, klant, voorraad, gaar } = W,
      [a, b] = DEUR.u,
      sleutel = JSON.stringify([W.nog, W.wens, W.sausNodig]);
    if (sleutel !== this.was) {
      this.was = sleutel;
      this.schrijf();
    }
    e.uKlok.value = tt;
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    for (const q of this.hap) q.count = 0;
    // de schepbak en de vitrine
    const n = Math.min(voorraad[FRIET], 9);
    this.berg(n * PORTIE, BAKPLEK, [0.19, 0.36, 0.05 + 0.022 * n], gaar[FRIET], 31);
    for (let s = 1; s < SOORTEN; s++)
      for (let i = 0; i < Math.min(voorraad[s], 10); i++) {
        P.set(
          6.13 + 0.2 * (Math.floor(i / 5) % 2),
          WERK + 0.066,
          REK[s - 1] - 0.18 + 0.09 * (i % 5) + 0.01 * Math.floor(i / 5),
        );
        E.set(0, 0.1 * (toeval(i, s) - 0.5), Math.PI / 2, 'XYZ');
        this.leg(s, gaar[s], toeval(i, s + 4));
      }
    // de frituur: het mandje hangt erboven, of zit in het vet
    W.pan.forEach((p, i) => {
      const g = W.hoeGaar(i),
        m = this.mand[i],
        rook = zacht((g - 1.55) * 2);
      m.visible = true;
      m.matrix.makeTranslation(PANX, p ? VET - 0.045 + 0.003 * Math.sin(tt * 21 + i) : WERK + 0.1, PLEK.pan[i][1]);
      if (p) this.inMand(p.soort, g, m.matrix, tt);
      e.uBakt.value.setComponent(i, p ? 1 - 0.55 * zacht(g) : 0);
      const u = this.damp[i].material.uniforms;
      this.damp[i].visible = !!p;
      u.uDamp.value.w = 0.16 + 1.9 * rook;
      u.uDampkleur.value.setScalar(0.9 - 0.7 * rook);
    });
    // wat je in je handen hebt, laag in beeld
    const k = this.S.kijk ?? 0,
      wx = -Math.sin(k),
      wz = -Math.cos(k),
      vl = wx * a + wz * b,
      vr = -wx * b + wz * a,
      h = Math.atan2(vr, vl),
      rauw = hand?.wat === 'rauw',
      gebakken = hand?.wat === 'mand';
    V.compose(
      P.set(blik[0] + vl * 0.64, 1.15 + 0.005 * Math.sin(tt * 2), blik[1] + vr * 0.64),
      Q.setFromEuler(E.set(0, -h, 0, 'YXZ')),
      SC.set(1, 1, 1),
    );
    this.schaal.visible = rauw;
    this.mand[2].visible = gebakken;
    this.schaal.matrix.copy(V);
    this.mand[2].matrix.copy(V);
    if (rauw || gebakken) this.inMand(hand.soort, hand.g || 0, V);
    this.dien(0, hand?.wat === 'blad' ? hand : null, V);
    this.dien(1, W.blad, Z.makeTranslation(...NEERZET));
    const mee = this.deKlant(tt, blik);
    this.dien(2, mee ? klant.blad : null, mee);
    for (const q of this.hap) q.instanceMatrix.needsUpdate = q.geometry.getAttribute('a_z').needsUpdate = true;
    e.uVolk.value.set(klant?.l ?? 0, klant?.r ?? 0, klant ? 1 : 0, 0);
  }
  /** geeft waar het dienblad van de klant is, of niets */
  deKlant(tt, blik) {
    const { W, mensen: m } = this,
      p = W.klant;
    let mee = null;
    if (!p) m.weg(0);
    else {
      this.kleed(p, p.nr + 4);
      const c = Math.cos(p.h),
        s = Math.sin(p.h),
        wacht = p.fase === 'wacht',
        hand = [null, null];
      if (p.fase === 'weg') {
        const op = (v, q) => [p.l + v * c - q * s, 1.02, p.r + v * s + q * c];
        hand[0] = [op(0.36, -0.16), 1];
        hand[1] = [op(0.36, 0.16), 1];
        mee = V.compose(P.set(...op(0.4, 0)), Q.setFromEuler(E.set(0, -p.h, 0, 'YXZ')), SC.set(1, 1, 1));
      }
      m.zet(0, {
        l: p.l,
        r: p.r,
        h: p.h,
        stap: p.stap,
        loopt: p.loopt,
        draai: wacht ? klem(p.h - Math.atan2(blik[1] - p.r, blik[0] - p.l), -0.8, 0.8) : 0,
        knik: wacht ? 0.04 * zacht(Math.sin(tt * 1.7)) : 0,
        buig: 0.012 * Math.sin(tt * 1.4),
        hand,
      });
    }
    m.klaar();
    return mee;
  }
}
const som = (q) => q.reduce((a, b) => a + b, 0),
  P = new T.Vector3(),
  Q = new T.Quaternion(),
  E = new T.Euler(),
  SC = new T.Vector3(),
  X = new T.Matrix4(),
  Y = new T.Matrix4(),
  Z = new T.Matrix4(),
  V = new T.Matrix4();
