// De bloemenwinkel in beeld: ochtendzon door de pui, warme lampen, bloemen met doorschijnende bladen, en de klant. De vormen staan in
// bloemistvorm.js, de mensen in raadhuismens.js, wat er gebeurt in bloemist.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { BROEK, HAAR, HUID, TRUI } from './bakkerbeeld.js';
import { DEUR, MEUBELS, SNEE, SOORTEN, VAK, ZAAL } from './bloemist.js';
import {
  BIND,
  BLADHOOG,
  bloem,
  doos,
  F,
  glas,
  K,
  LAMPEN,
  PUI,
  snippers,
  strik,
  TREDE,
  VAST,
  wikkel,
  zaal,
} from './bloemistvorm.js';
import { KOP, LICHT } from './glsl.js';
import { mensFrag, mensVert } from './raadhuisbeeld.js';
import { Mensen } from './raadhuismens.js';
import { t } from './taal.js';
import { Voertuig } from './voertuig.js';

const f = (q) => (q < 0 ? `(${q.toFixed(3)})` : q.toFixed(3)),
  { half: H, hoog: Y, deur: DB, deurhoog: DH, diep: D } = ZAAL,
  klem = (q, a = 0, b = 1) => Math.max(a, Math.min(b, q)),
  zacht = (q) => {
    const k = klem(q);
    return k * k * (3 - 2 * k);
  },
  toeval = (i, q = 0) => {
    const s = Math.sin((i + 1) * 12.9898 + q * 78.233) * 43758.5453;
    return s - Math.floor(s);
  },
  LOS = 64; // zoveel van een soort tegelijk
export const NAAM = [
  () => t('Roos'),
  () => t('Tulp'),
  () => t('Zonnebloem'),
  () => t('Gerbera'),
  () => t('Ridderspoor'),
  () => t('Margriet'),
  () => t('Eucalyptus'),
];

const GLSL = `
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
    float d=min(min(z-${f(PUI[2])},${f(H - 0.1)}-z),min(e.y-${f(PUI[0])},${f(PUI[1])}-e.y));
    d=min(d,min(abs(z-${f((PUI[2] + H - 0.08) / 2)}),abs(e.y-${f(PUI[3])}))-.035);
    d=max(d,min(${f(DB - 0.12)}-z,min(e.y-.36,${f(DH - 0.14)}-e.y)));
    // het zonnescherm houdt hoge zon tegen
    return smoothstep(-w,w,d)*smoothstep(.0,.25,2.7-(e.y+1.25*uZonK.y/-uZonK.x))*uDaglicht.x*(1.-uRegen);
  }
  vec3 zaallicht(vec3 p,vec3 n,vec3 V,vec3 k,float glans,float ruw,float ao){
    vec3 R=reflect(-V,n),L,S=vec3(0.),an=abs(n);
    float dl=dag();
    L=mix(vec3(.17,.16,.12),vec3(.26,.26,.235),n.y*.5+.5)*(.75+.45*dl);
    ${LAMPEN.map(
      ([a, b, c]) => `{
      vec3 d=vec3(${f(a)},${f(b)},${f(c)})-p;float q=dot(d,d)+.10;d/=sqrt(q);
      vec3 e=vec3(2.5,1.85,1.15)/(q+.35)*(.25+.75*smoothstep(-.15,.45,d.y));
      L+=e*max(dot(n,d)*.8+.2,0.);S+=e*pow(max(dot(R,d),0.),ruw)*.9;
    }`,
    ).join('\n    ')}
    {
      vec3 d=vec3(-.15,1.55,clamp(p.z+R.z*.3,-3.1,3.1))-p;
      float q=dot(d,d)+.7;d/=sqrt(q);
      vec3 e=vec3(4.9,5.25,5.6)*dl/(q*.40+sqrt(q)*.75)*max(-d.x*.85+.15,0.);
      L+=e*max(dot(n,d)*.72+.28,0.);S+=e*pow(max(dot(R,d),0.),ruw*.3)*1.2;
    }
    {
      // het koele licht uit de koeling
      vec3 d=vec3(7.,1.3,-2.75)-p;float q=dot(d,d)+.4;d/=sqrt(q);
      L+=vec3(1.0,1.2,1.3)/q*(p.x<6.7?max(d.x,0.):1.)*max(dot(n,d)*.7+.3,0.);
    }
    vec3 e=vec3(min(p.x+.1,${f(D)}-p.x),min(p.y,${f(Y)}-p.y),${f(H)}-abs(p.z));
    vec3 s=mix(vec3(.58),vec3(1.),smoothstep(vec3(0.),vec3(.6),max(e,0.)));
    ao*=mix(s.x,1.,an.x)*mix(s.y,1.,an.y)*mix(s.z,1.,an.z);
    if(n.y>.5&&p.y<.05){
      ${Object.values(MEUBELS)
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
const vert =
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
/** de plaat met tekst: links de zeven kaartjes, rechts het scherm van de kassa en het krijtbord */
const DOEK = [1024, 1024],
  RIJ = 146,
  VLAKKEN = { kaart: [0, 0, 512, RIJ], scherm: [512, 0, 512, 400], bord: [512, 400, 512, 624] },
  uv = ([x, y, b, h], u, v) =>
    `vec2((${f(x)}+(${u})*${f(b)})/${f(DOEK[0])},1.-(${f(y)}+(1.-(${v}))*${f(h)})/${f(DOEK[1])})`;
const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    out vec4 o;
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
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.,door=0.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=texture(tRuis,m*.21).r,fijn=texture(tRuis,m*2.3).r;
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LAMP}){licht(vec3(5.2,4.1,2.7));return;}
      if(vK==${K.KOELWIT}){licht(vec3(.85,.95,.97)*(.55+.35*smoothstep(.2,1.98,p.y)));return;}
      if(vK==${K.SCHERM}){
        licht(tekst(${uv(VLAKKEN.scherm, '(1.12-p.z)/.34', '(p.y-1.08)/.22')})*1.7+.01);
        return;
      }
      if(vK==${K.VLOER}){
        // grijze plavuizen, met een natte plek bij de emmers
        vec2 u=p.xz/.45,c=floor(u);
        k=vec3(.235,.225,.205)*(.80+.28*texture(tRuis,c*.37).r+.22*vuil+.1*fijn)*(1.-.42*max(naad(u.x,.012),naad(u.y,.012)));
        if(p.x<.0)k=vec3(.10,.085,.065)*(.7+.6*fijn);
        float nat=smoothstep(.50,.66,texture(tRuis,p.xz*.9).r)*smoothstep(1.7,2.7,abs(p.z))*step(1.,p.x)*step(p.x,4.6);
        k*=1.-.35*nat;
        glans=.05+.10*nat;ruw=50.;
      } else if(vK==${K.MUUR}){
        float s=an.x>.6?p.z:p.x;
        k=vec3(.135,.195,.125)*(.92+.14*vuil);
        // onderaan houten delen in gebroken wit
        if(p.y<.98){k=vec3(.56,.55,.48)*(.92+.12*vuil)*(1.-.40*naad(s/.12,.045));glans=.05;}
        if(abs(p.y-1.0)<.025){k=vec3(.60,.59,.53);glans=.05;}
        if(p.x<.02&&p.y>.98)k=vec3(.56,.55,.49)*(.92+.1*vuil);
      } else if(vK==${K.PLAFOND})k=vec3(.66,.65,.60)*(1.-.18*naad(p.z/.14,.04));
      else if(vK==${K.EIKEN}){
        vec2 u=an.y>.6?p.zx:an.x>.6?p.zy:p.xy;
        if(an.y>.6&&p.x>1.&&p.x<4.6)u=p.xz;
        float q=texture(tRuis,vec2(u.x*.12,u.y*2.6)).r,r=texture(tRuis,vec2(u.x*.4,u.y*8.)+.3).r;
        k=vec3(.36,.225,.115)*(.62+.45*q+.30*r);
        glans=.06;ruw=34.;
      } else if(vK==${K.BRUIN}){k=vec3(.095,.045,.022)*(.9+.2*vuil);glans=.07;ruw=40.;}
      else if(vK==${K.WIT}){k=vec3(.62,.61,.55)*(.93+.1*vuil);glans=.05;}
      else if(vK==${K.ZINK}||vK==${K.STAAL}){
        vec3 R=reflect(-V,n);
        float b=texture(tRuis,vec2((p.x+p.z)*2.6,p.y*5.)).r,op=smoothstep(-.35,.65,R.y+.35*(b-.5));
        k=vK==${K.ZINK}?mix(vec3(.13,.14,.145),vec3(.42,.44,.45),op)*(.70+.5*b):mix(vec3(.15,.145,.135),vec3(.55,.56,.555),op);
        glans=vK==${K.ZINK}?.16:.32;ruw=vK==${K.ZINK}?16.:46.;
      } else if(vK==${K.ZWART}){k=vec3(.022)*(.8+.4*fijn);glans=.05;ruw=40.;}
      else if(vK==${K.WATER}){k=vec3(.020,.032,.026);glans=.10;ruw=120.;ao=.8;}
      else if(vK==${K.POT}){k=vec3(.42,.17,.085)*(.8+.3*fijn);glans=.02;}
      else if(vK==${K.AARDE}){k=vec3(.035,.022,.013)*(.5+1.1*fijn);}
      else if(vK==${K.BLAD}||vK==${K.STEEL}){
        k=mix(vec3(.040,.110,.022),vec3(.095,.185,.040),texture(tRuis,p.xz*3.1+p.y*2.).r)*(.8+.35*fijn);
        glans=.045;ruw=22.;door=.35;
      } else if(vK==${K.BLOEM}){
        float r=texture(tRuis,floor(p.xz*2.7+.5)*.37).r;
        k=r<.44?vec3(.62,.16,.36):r<.56?vec3(.74,.70,.68):vec3(.40,.10,.42);
        k*=.85+.3*fijn;door=.4;
      } else if(vK==${K.KRAFT}){k=vec3(.47,.325,.19)*(.80+.16*fijn+.12*vuil);door=.12;}
      else if(vK==${K.KARTON}){k=vec3(.60,.58,.52)*(.85+.2*fijn);ao=.45+.55*smoothstep(0.,.18,vE.y);}
      else if(vK==${K.ROL}){k=p.y>1.4?vec3(.22,.36,.20):vec3(.62,.30,.34);k*=.95+.1*fijn;glans=.04;}
      else if(vK==${K.LINT}){
        float r=floor((p.z+1.4)/.29+.02);
        k=.5+.42*cos(6.283*(r*.23+vec3(.02,.36,.62)));k*=k;glans=.12;ruw=24.;
      } else if(vK==${K.TOUW})k=vec3(.42,.30,.16)*(.6+.6*step(.5,fract(vE.y*190.+(vE.x+vE.z)*60.)));
      else if(vK==${K.BORD})k=tekst(${uv(VLAKKEN.bord, '(p.z-2.02)/.88', '(p.y-1.22)/1.04')})*(.85+.3*fijn);
      else if(vK==${K.KAART}){
        bool l=p.z<0.;
        float r=l?floor((p.x-1.15)/.82):floor((p.x-1.14)/.84),u=(p.x-(1.56+r*(l?.82:.84)))/.48;
        u=l?.5+u:.5-u;
        if(!l)r+=4.;
        k=tekst(${uv(VLAKKEN.kaart, 'u', '(p.y-1.27)/.18')}-vec2(0.,r*${f(RIJ / DOEK[1])}));
      }
      if(door>0.){
        // bladen laten wat licht van achteren door
        vec3 c=zaallicht(p,n,V,k,glans,ruw,ao),a=zaallicht(p,-n,V,k*vec3(1.1,1.15,.7),0.,ruw,ao);
        o=uit(c+a*door);
      } else o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;
// de losse bloemen: a_z = tint, waar de steel is afgeknipt, en hoe diep hij in de emmer staat
const BLOEMVERT =
  KOP +
  `
    in vec3 position,a_n;in float a_k;in vec2 a_z;in mat4 instanceMatrix;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    out vec3 vL,vN,vE;flat out int vK;flat out vec2 vZ;
    void main(){
      vK=int(a_k+.5);vZ=a_z;
      vec3 q=position;q.y=max(q.y,a_z.y);vE=q;
      mat4 m=modelMatrix*instanceMatrix;
      vec4 w=m*vec4(q,1.);
      vL=(uHuis*w).xyz;
      vN=mat3(uHuis)*(mat3(m)*a_n);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
const BLOEMFRAG =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;flat in int vK;flat in vec2 vZ;
    uniform int uSoort;
    out vec4 o;
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),q=vE-vec3(0.,.52,0.),k;
      if(dot(n,V)<0.)n=-n;
      float r=length(q.xz),a=texture(tRuis,vE.xz*9.+vZ.x*3.).r,ao=1.,door=.45,glans=.03;
      if(vK==${F.KROON}){
        if(uSoort==0){
          k=mix(vec3(.36,.006,.018),vec3(.52,.026,.050),smoothstep(.01,.05,r))*(.75+.45*vZ.x);
          ao=.35+.65*smoothstep(.0,.040,r+max(q.y-.03,0.)*.5);
        } else if(uSoort==1){
          k=mix(vec3(.80,.62,.08),mix(vec3(.80,.18,.05),vec3(.78,.44,.04),step(.5,vZ.x)),smoothstep(.0,.03,q.y));
          k*=.9+.2*a;ao=.6+.4*smoothstep(0.,.05,q.y);
        } else if(uSoort==2){k=mix(vec3(.72,.27,.010),vec3(.86,.50,.020),smoothstep(.035,.07,r));ao=.55+.45*smoothstep(.03,.06,r);}
        else if(uSoort==3){
          k=vZ.x<.5?vec3(.80,.20,.36):vec3(.86,.29,.05);
          k=mix(k*.65,k,smoothstep(.01,.04,r));ao=.6+.4*smoothstep(.01,.03,r);
        } else if(uSoort==4){k=mix(vec3(.10,.10,.52),vec3(.22,.13,.58),a+.4*(vZ.x-.5));ao=.5+.5*smoothstep(.01,.035,r);}
        else k=vec3(.80,.80,.76);
        k*=.88+.24*a;
      } else if(vK==${F.HART}){
        door=0.;
        k=uSoort==2?vec3(.050,.025,.010)*(.5+1.3*texture(tRuis,vE.xz*60.).r):uSoort==3?mix(vec3(.10,.09,.02),vec3(.50,.42,.06),step(.009,r)):vec3(.78,.50,.03);
      } else {
        bool eu=uSoort==6;
        k=eu?mix(vec3(.145,.215,.165),vec3(.22,.30,.235),a):mix(vec3(.045,.125,.025),vec3(.10,.20,.045),a);
        if(eu&&vK==${F.STEEL})k=vec3(.20,.12,.07);
        k*=.85+.3*vZ.x;door=.3;glans=.05;
        // onderin een bos is het donker
        ao=.35+.65*smoothstep(.12,.48,vE.y);
      }
      vec3 c=zaallicht(vL,n,V,k,glans,20.,ao),b=zaallicht(vL,-n,V,k,0.,20.,ao);
      o=uit(c+b*door);
    }
  `;
const GLASFRAG =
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

export class Bloemistbeeld {
  /** model = speler.json, W = wat er gebeurt, uit bloemist.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    Object.assign(this, { W, S });
    this.tijd = 0;
    this.oog = new T.Vector3();
    const [a, b] = DEUR.u,
      g = (this.g = new T.Group()),
      sc = (this.sc = new T.Scene());
    g.matrixAutoUpdate = false;
    g.matrix.set(a, 0, -b, DEUR.x, 0, 1, 0, 0, b, 0, a, DEUR.z, 0, 0, 0, 1);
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
    const mat = (vertexShader, fragmentShader, uniforms, meer) =>
      new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        vertexShader,
        fragmentShader,
        uniforms: { ...M.U, ...e, ...uniforms },
        ...meer,
      });
    this.driehoeken = 0;
    const erbij = (vorm, m, maak = (...q) => new T.Mesh(...q), n = 1) => {
        const q = maak(vorm, m);
        q.frustumCulled = false;
        g.add(q);
        this.driehoeken += (vorm.index.count / 3) * n;
        return q;
      },
      vast = mat(vert, frag);
    erbij(zaal().klaar(), vast);
    this.doos = erbij(doos().klaar(), vast);
    const strikvorm = strik().klaar(),
      papiervorm = wikkel().klaar();
    // touw en papier: op tafel, in je hand en bij de klant
    this.strik = [0, 1, 2].map(() => erbij(strikvorm, vast));
    this.papier = [0, 1, 2].map(() => erbij(papiervorm, vast));
    for (const q of [...this.strik, ...this.papier]) q.matrixAutoUpdate = false;
    this.snippers = erbij(snippers().klaar(), vast);
    this.snippers.position.set(5.26, BLADHOOG, -0.22);
    this.bloem = Array.from({ length: SOORTEN }, (_, soort) => {
      const vorm = bloem(soort).klaar();
      vorm.setAttribute('a_z', new T.InstancedBufferAttribute(new Float32Array(LOS * 2), 2));
      const q = erbij(
        vorm,
        mat(BLOEMVERT, BLOEMFRAG, { uSoort: { value: soort } }),
        (v, m) => new T.InstancedMesh(v, m, LOS),
        24,
      );
      q.count = 0;
      return q;
    });
    const uMa = { value: new Voertuig(M, model, 0).U.uMa.value.map((q) => q.clone()) };
    this.mensen = new Mensen(model, 1, (deel) =>
      mat(mensVert, mensFrag(uMa.value.length, GLSL), { uMa, uDeel: { value: deel } }),
    );
    g.add(this.mensen.g);
    this.driehoeken += this.mensen.driehoeken;
    erbij(glas().klaar(), mat(vert, GLASFRAG, {}, { transparent: true, depthWrite: false })).renderOrder = 2;
  }
  maakPlaat() {
    const c = (this.doek = document.createElement('canvas'));
    [c.width, c.height] = DOEK;
    const p = new T.CanvasTexture(c);
    p.anisotropy = 4;
    this.schrijf(p);
    return p;
  }
  /** de kaartjes en het krijtbord, en op de kassa wat er nog in het boeket moet */
  schrijf(p = this.plaat) {
    const { W } = this,
      x = this.doek.getContext('2d'),
      zet = (tekst, a, b, maat, kleur, breed = 999, dik = 600) => {
        x.fillStyle = kleur;
        x.font = `${dik} ${maat}px Georgia, serif`;
        x.fillText(tekst, a, b, breed);
      };
    x.textBaseline = 'alphabetic';
    x.textAlign = 'center';
    NAAM.forEach((n, i) => {
      x.fillStyle = '#f6efdf';
      x.fillRect(0, i * RIJ, 512, RIJ);
      x.strokeStyle = '#7d8f69';
      x.lineWidth = 6;
      x.strokeRect(12, i * RIJ + 12, 488, RIJ - 24);
      zet(n(), 256, i * RIJ + 94, 66, '#2f3b2c', 440);
    });
    x.fillStyle = '#2b302b';
    x.fillRect(512, 400, 512, 624);
    zet(t('Boeket'), 768, 520, 84, '#f1ead8', 440);
    zet(t('op bestelling'), 768, 590, 52, '#e9c46a', 440, 400);
    [t('Kiezen'), t('Snijden'), t('Binden'), t('Inpakken')].forEach((q, i) =>
      zet(`${i + 1}. ${q}`, 768, 700 + i * 78, 54, i % 2 ? '#b9c9bd' : '#f1ead8', 440, 400),
    );
    x.fillStyle = '#0f1a1c';
    x.fillRect(512, 0, 512, 400);
    const { nog, wens } = W;
    if (nog)
      nog
        .flatMap((q, i) => (wens[i] || q ? [[i, q]] : []))
        .slice(0, 6)
        .forEach(([i, q], j) => {
          const y = 66 + j * 62;
          x.textAlign = 'left';
          zet(NAAM[i](), 540, y, 44, q ? '#ffffff' : '#5f7a70', 330, 400);
          x.textAlign = 'right';
          zet(q ? `${q}×` : '✓', 1000, y, 46, q < 0 ? '#ff8f7a' : q ? '#ffd166' : '#6fd08c', 100);
        });
    p.needsUpdate = true;
  }
  /** blik = waar jij staat, in maten van de winkel */
  tik(dt, blik) {
    this.tijd += dt;
    const { W, eigen: e, tijd: tt } = this,
      { hand, tafel, klant } = W,
      [a, b] = DEUR.u,
      sleutel = JSON.stringify([W.nog, W.wens]);
    if (sleutel !== this.was) {
      this.was = sleutel;
      this.schrijf();
    }
    e.uKlok.value = tt;
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    this.bloem.forEach((q) => (q.count = 0));
    /** n bloemen los in een emmer: van het midden naar buiten, en schuin over de rand */
    const inEmmer = (s, n, x, y, z, r, zaad) => {
      for (let i = 0; i < n; i++) {
        const h = i * 2.39996 + zaad,
          q = Math.sqrt((i + 0.4) / 14);
        E.set(0.3 * q * Math.sin(h), 6.28 * toeval(i, zaad), -0.3 * q * Math.cos(h), 'XZY');
        P.set(x + r * q * Math.cos(h), y + 0.03 + 0.05 * toeval(i, zaad + 2) - 0.05 * q, z + r * q * Math.sin(h));
        this.zet(s, X.compose(P, Q.setFromEuler(E), SC.setScalar(0.94 + 0.12 * toeval(i, zaad + 1))), toeval(i, zaad));
      }
    };
    W.voorraad.forEach((n, s) => inEmmer(s, n, VAK[s][0], TREDE, VAK[s][1], 0.075, s + 1));
    VAST.forEach(([x, y, z, s, n], i) => inEmmer(s, n, x, y, z, 0.055, i + 20));
    // de bos op tafel ligt, met de bloemen naar links
    const op = [null, null, null];
    if (tafel) {
      E.set(-Math.PI / 2 + 0.2, 0, 0, 'XYZ');
      op[0] = [
        tafel,
        new T.Matrix4().compose(P.set(5.24, BLADHOOG + 0.06, -0.42), Q.setFromEuler(E), SC.set(1, 1, 0.82)),
      ];
    }
    this.snippers.visible = !!tafel && (tafel.snee > 0 || tafel.fase > 0) && tafel.fase < 3;
    this.snippers.scale.setScalar(tafel ? 0.55 + (0.45 * tafel.snee) / SNEE : 1);
    // wat je in je handen hebt, laag in beeld
    const k = this.S.kijk ?? 0,
      wx = -Math.sin(k),
      wz = -Math.cos(k),
      vl = wx * a + wz * b,
      vr = -wx * b + wz * a,
      h = Math.atan2(vr, vl),
      adem = 0.005 * Math.sin(tt * 2);
    this.doos.visible = hand?.wat === 'krat';
    if (hand?.wat === 'krat') {
      this.doos.position.set(blik[0] + vl * 0.62, 0.85 + adem, blik[1] + vr * 0.62);
      this.doos.rotation.y = -h;
      const c = Math.cos(h),
        d = Math.sin(h);
      for (let i = 0; i < 10; i++) {
        const u = ((i % 2) - 0.5) * 0.13,
          w = (Math.floor(i / 2) - 2) * 0.085;
        E.set(0.12 * (toeval(i, 3) - 0.5), i, 0.12 * (toeval(i, 4) - 0.5));
        P.set(
          this.doos.position.x + u * c - w * d,
          this.doos.position.y + 0.02 + 0.03 * toeval(i, 5),
          this.doos.position.z + u * d + w * c,
        );
        this.zet(hand.soort, X.compose(P, Q.setFromEuler(E), SC.setScalar(0.95)), toeval(i, 6));
      }
    } else if (hand) {
      E.set(0, -h, -0.32, 'YXZ');
      op[1] = [
        hand,
        new T.Matrix4().compose(
          P.set(blik[0] + vl * 0.5 - vr * 0.17, 0.9 + adem, blik[1] + vr * 0.5 + vl * 0.17),
          Q.setFromEuler(E),
          SC.set(1, 1, 1),
        ),
      ];
    }
    op[2] = this.deKlant(tt, blik);
    op.forEach((q, i) => this.boeket(i, q));
    for (const q of this.bloem) q.instanceMatrix.needsUpdate = q.geometry.getAttribute('a_z').needsUpdate = true;
    e.uVolk.value.set(klant?.l ?? 0, klant?.r ?? 0, klant ? 1 : 0, 0);
  }
  /** nog een bloem van soort s op plek m; snee = waar de steel is afgeknipt */
  zet(s, m, tint, snee = -0.02) {
    const q = this.bloem[s];
    if (q.count >= LOS) return;
    q.setMatrixAt(q.count, m);
    q.geometry.getAttribute('a_z').setXY(q.count, tint, snee);
    q.count++;
  }
  /** een bos: de stelen kruisen elkaar bij het touw, de bloemen staan er als een bol boven; wat = [bos, plek] */
  boeket(nr, wat) {
    const bos = wat?.[0];
    this.strik[nr].visible = bos?.fase > 1;
    this.papier[nr].visible = bos?.fase > 2;
    if (!wat) return;
    this.strik[nr].matrix.copy(wat[1]);
    this.papier[nr].matrix.copy(wat[1]);
    const n = bos.volg.length,
      schuin = 0.12 + 0.034 * Math.min(n, 9);
    bos.volg.forEach((s, i) => {
      // het groen komt aan de buitenkant
      const q = s === SOORTEN - 1 ? 1.25 : Math.sqrt((i + 0.15) / n),
        h = i * 2.39996;
      E.set(schuin * q * Math.sin(h), 0, -schuin * q * Math.cos(h), 'XZY');
      Q.setFromEuler(E);
      const laag = -0.055 * q * q,
        // elke knip maakt de stelen gelijker
        ruw = -0.085 + 0.085 * toeval(i, 8),
        snee = ruw + ((0.02 - ruw) * Math.min(bos.snee, SNEE)) / SNEE;
      P.set(0, laag - BIND, 0)
        .applyQuaternion(Q)
        .add(V.set(0, BIND, 0));
      this.zet(s, X.compose(P, Q, SC.setScalar(1)).premultiply(wat[1]), toeval(i, s), snee);
    });
  }
  /** geeft het boeket dat de klant meeneemt, of niets */
  deKlant(tt, blik) {
    const { W, mensen: m } = this,
      p = W.klant;
    let mee = null;
    if (!p) m.weg(0);
    else {
      if (this.wie !== p) {
        this.wie = p;
        const i = p.nr + 2;
        m.kleed(0, {
          trui: TRUI[(i * 3 + 1) % TRUI.length],
          mouw: i % 3 === 1 ? 0.45 : 1,
          broek: BROEK[i % BROEK.length],
          haar: HAAR[(i * 2 + 1) % HAAR.length],
          huid: HUID[(i * 3) % HUID.length],
        });
      }
      const c = Math.cos(p.h),
        s = Math.sin(p.h),
        weg = p.fase === 'weg',
        wacht = p.fase === 'wacht',
        hand = [null, null];
      if (weg) {
        const u = [p.l + 0.34 * c - 0.1 * s, 1.0, p.r + 0.34 * s + 0.1 * c];
        hand[1] = [u, 1];
        E.set(0, -p.h, -0.22, 'YXZ');
        mee = [p.bos, new T.Matrix4().compose(P.set(u[0], u[1] - BIND, u[2]), Q.setFromEuler(E), SC.set(1, 1, 1))];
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
  /** vlak voor het tekenen: waar is het oog, in maten van de winkel */
  bij(p) {
    this.oog.copy(p).applyMatrix4(this.terug);
    this.g.updateMatrixWorld(true);
  }
}
const P = new T.Vector3(),
  V = new T.Vector3(),
  Q = new T.Quaternion(),
  E = new T.Euler(),
  SC = new T.Vector3(),
  X = new T.Matrix4();
