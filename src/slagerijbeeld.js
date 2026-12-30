// De productieslagerij in beeld: het licht in de hal, de machines die draaien, het vlees op weg van kist naar pallet, en de
// collega's. De vormen staan in slagerijvorm.js, wat er gebeurt in slagerij.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { KOP, LICHT } from './glsl.js';
import {
  AANTAL,
  BAKPLEK,
  CEL,
  DEUR,
  GROEN,
  KRUIDEN,
  LAADDEUR,
  MAAT,
  naarHal,
  PLEK,
  POT,
  potL,
  SLUIS,
  SPUL,
} from './slagerij.js';
import * as V from './slagerijvorm.js';
import { DOEK, schermen, vast, VLAK } from './slagerijplaat.js';
import { AFSTAND, Armen, Collega } from './slagerijvolk.js';
import { stofNr } from './voertuig.js';

const {
    K,
    LAMPEN,
    SLUISLAMP,
    CELLAMP,
    LAMPHOOG,
    GATEN,
    PLAATJE,
    CUTTER,
    BLAD,
    DEKSEL,
    KASTDEUR,
    KASTRAAM,
    TUIT,
    WORSTLANG,
  } = V,
  f = (q) => (q < 0 ? `(${q.toFixed(3)})` : q.toFixed(3)),
  { links: LI, rechts: RE, hoog: H, diep: D } = MAAT,
  // schaduw onder alles wat op de vloer staat; van een tafel is die lichter
  VAKKEN = Object.values(SPUL);

const GLSL = `
  uniform mat4 uHuis;
  uniform vec3 uOogK,uZonK;
  uniform float uPerron,uKlok;
  uniform vec4 uBakS;
  float vak(vec2 p,vec4 v,float w){
    vec2 q=abs(p-vec2(v.x+v.y,v.z+v.w)*.5)-vec2(v.y-v.x,v.w-v.z)*.5;
    return 1.-smoothstep(-w*.6,w,length(max(q,0.))+min(max(q.x,q.y),0.));
  }
  bool sluis(vec3 p){return p.x<${f(SLUIS.diep + 0.05)}&&p.z<${f(SLUIS.rechts + 0.05)};}
  bool cel(vec3 p){return p.x>${f(CEL.van + 0.05)}&&p.x<${f(CEL.tot - 0.05)}&&p.z<${f(CEL.voor - 0.05)};}
  float dag(){return uDaglicht.x*(1.-.55*uRegen);}
  // zon door de deuren en ramen in de voorgevel
  float zonin(vec3 p){
    if(uZonK.x>-.02||cel(p))return 0.;
    vec3 e=p-uZonK*(p.x/uZonK.x);
    bool s=sluis(p);
    float a=0.;
    ${GATEN.map(([a, b, c, d], i) => {
      const zij = i < 2,
        boven = i === 3 ? `${f(d)}*uPerron` : f(d);
      return `if(s==${zij})a=max(a,smoothstep(-.02,.02,min(min(e.z-${f(a)},${f(b)}-e.z),min(e.y-${f(c || -1)},${boven}-e.y))));`;
    }).join('\n    ')}
    // de wand van de sluis houdt schuine zon tegen
    if(!s&&p.x>${f(SLUIS.diep)}){
      vec3 q=p-uZonK*((p.z-${f(SLUIS.rechts)})/uZonK.z);
      if(q.x>0.&&q.x<${f(SLUIS.diep)}&&(p.z-${f(SLUIS.rechts)})*(e.z-${f(SLUIS.rechts)})<0.)a=0.;
    }
    return a*uDaglicht.x*(1.-uRegen);
  }
  // hoeveel lamp er in een spiegeling te zien is: de straal gaat naar het plafond, w is hoe vaag
  float lampen(vec3 p,vec3 R,float ruw){
    if(R.y<.015)return 0.;
    float t=(${f(LAMPHOOG)}-p.y)/R.y,w=.012+ruw*t;
    vec2 q=p.xz+R.xz*t;
    float s=0.;
    if(sluis(p)){
      vec2 d=abs(q-vec2(${f(SLUISLAMP[0])},${f((SLUISLAMP[1] + SLUISLAMP[2]) / 2)}))-vec2(.12,${f((SLUISLAMP[2] - SLUISLAMP[1]) / 2)});
      return (1.-smoothstep(-w,w,max(d.x,d.y)))*min(1.,.24/w);
    }
    if(cel(p)){
      vec2 d=abs(q-vec2(${f((CELLAMP[0] + CELLAMP[1]) / 2)},${f(CELLAMP[2])}))-vec2(${f((CELLAMP[1] - CELLAMP[0]) / 2)},.06);
      return (1.-smoothstep(-w,w,max(d.x,d.y)))*min(1.,.12/w);
    }
    ${LAMPEN.map(([a, b, r]) => {
      const n = Math.ceil((b - 0.6 - a) / 2.1);
      return `{
      float u=q.x-${f(a)},c=clamp(floor(u/2.1),0.,${f(n - 1)});
      vec2 d=abs(vec2(u-c*2.1-.725,q.y-${f(r)}))-vec2(.705,.12);
      s+=(1.-smoothstep(-w,w,max(d.x,d.y)))*min(1.,.24/w);
    }`;
    }).join('\n    ')}
    return min(s,1.);
  }
  void buis(vec3 d,vec3 n,vec3 c,inout vec3 L){
    float q=dot(d,d)+.10,s=inversesqrt(q);
    d*=s;
    L+=c*s*s/(s+.30)*(.30+.70*max(d.y,0.))*max(dot(n,d)*.80+.20,0.);
  }
  vec3 hallicht(vec3 p,vec3 n,vec3 V,vec3 k,float glans,float ruw,float ao){
    vec3 R=reflect(-V,n),an=abs(n),L,W=vec3(0.);
    bool s=sluis(p),c=cel(p);
    // wat wanden en vloer terugkaatsen
    L=mix(vec3(.34,.325,.30),vec3(.36,.37,.375),n.y*.5+.5);
    if(s){
      buis(vec3(${f(SLUISLAMP[0])},${f(LAMPHOOG)},clamp(p.z,${f(SLUISLAMP[1])},${f(SLUISLAMP[2])}))-p,n,vec3(2.7,2.72,2.66),L);
    } else if(c){
      L*=vec3(.55,.66,.80);
      buis(vec3(clamp(p.x,${f(CELLAMP[0])},${f(CELLAMP[1])}),${f(LAMPHOOG)},${f(CELLAMP[2])})-p,n,vec3(1.55,1.95,2.4),L);
    } else {
      ${LAMPEN.map(([a, b, r]) => `buis(vec3(clamp(p.x,${f(a)},${f(b)}),${f(LAMPHOOG)},${f(r)})-p,n,vec3(2.25,2.27,2.22),L);`).join('\n      ')}
    }
    // daglicht door de voorgevel
    float dl=dag();
    if(!c&&dl>.01){
      vec3 d=(s?vec3(-.2,1.4,clamp(p.z,-.9,.9)):vec3(-.2,2.,clamp(p.z,3.2,4.1)))-p;
      float q=dot(d,d)+.9;
      d/=sqrt(q);
      L+=(s?vec3(5.2,5.6,6.):vec3(1.5,1.6,1.75))*dl/q*max(-d.x,0.)*max(dot(n,d)*.75+.25,0.);
      if(!s&&uPerron>.01){
        d=vec3(-.2,1.5*uPerron,clamp(p.z,${f(LAADDEUR.van)},${f(LAADDEUR.tot)}))-p;
        q=dot(d,d)+1.2;
        d/=sqrt(q);
        L+=vec3(19.,20.5,22.)*dl*uPerron/q*max(-d.x,0.)*max(dot(n,d)*.75+.25,0.);
        W+=vec3(9.,10.,11.)*dl*uPerron*smoothstep(.1,-.2,R.x)*pow(max(dot(R,d),0.),6.)/(1.+q*.15);
      }
    }
    // donkerder in hoeken en onder machines en tafels
    vec3 e=vec3(min(p.x,${f(D)}-p.x),min(p.y,${f(H)}-p.y),min(p.z-(${f(LI)}),${f(RE)}-p.z));
    if(!s)e.x=min(e.x,p.z<${f(SLUIS.rechts)}?abs(p.x-${f(SLUIS.diep + SLUIS.dik)}):9.);
    else e=vec3(min(p.x,${f(SLUIS.diep)}-p.x),e.y,min(p.z-(${f(LI)}),${f(SLUIS.rechts)}-p.z));
    if(!c&&!s&&p.x>${f(CEL.van - 0.8)}&&p.x<${f(CEL.tot + 0.8)}&&p.z>${f(CEL.voor)})e.z=min(e.z,p.x>${f(CEL.van)}&&p.x<${f(CEL.tot)}?p.z-${f(CEL.voor)}:9.);
    vec3 m=mix(vec3(.60),vec3(1.),smoothstep(vec3(0.),vec3(.55),max(e,0.)));
    ao*=mix(m.x,1.,an.x)*mix(m.y,1.,an.y)*mix(m.z,1.,an.z);
    if(n.y>.5&&p.y<.02){
      ${VAKKEN.map((v, i) => `ao*=1.-${i === 5 || i === 13 ? '.52' : '.66'}*vak(p.xz,vec4(${v.map(f)}),.30);`).join('')}
      if(uBakS.w>.5)ao*=1.-.55*vak(p.xz,vec4(uBakS.x-.3,uBakS.x+.3,uBakS.y-.3,uBakS.y+.3),.22);
    }
    ${[SPUL.tafel, SPUL.pak, SPUL.vultafel].map((v) => `if(p.y<.84&&p.y>.004)ao*=1.-.60*vak(p.xz,vec4(${v.map(f)}),.10);`).join('')}
    float zon=max(dot(n,uZonK),0.);
    if(zon>0.)zon*=zonin(p+n*.012);
    float sp=lampen(p,R,ruw),fr=glans+(1.-glans)*.35*pow(1.-max(dot(n,V),0.),5.)*step(.02,glans);
    vec3 z=vec3(10.5,8.8,6.6),lk=c?vec3(3.1,3.9,4.8):vec3(4.5,4.55,4.45);
    // onder een tafel of in een hoek zie je de lampen niet spiegelen
    return k*(L*ao+z*zon)+(lk*sp+W)*fr*smoothstep(.25,.8,ao)+L*fr*.30*ao+fr*z*zon*pow(max(dot(R,uZonK),0.),40.);
  }
  vec4 uit(vec3 c,vec3 p){
    // koude damp in de koelcel, en een heel klein beetje waas in de hal
    float l=length(p-uOogK);
    c+=vec3(.0016,.0017,.0018)*l;
    if(cel(uOogK)||cel(p)){
      float q=texture(tRuis,p.xz*.16+vec2(uKlok*.012,-uKlok*.02)).r*texture(tRuis,p.xz*.09-uKlok*.008).r;
      c=mix(c,vec3(.74,.83,.92),min(.55,q*1.5*smoothstep(1.0,.0,p.y))*smoothstep(.2,1.4,l));
    }
    return vec4(afwerking(c*.50),236./255.);
  }
`;
const vert =
  KOP +
  `
    in vec3 position,a_n;
    in float a_k;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    flat out int vK;
    out vec3 vL,vN,vO;
    void main(){
      vec4 w=modelMatrix*vec4(position,1.);
      vK=int(a_k+.5);
      vO=position;
      vL=(uHuis*w).xyz;
      vN=mat3(uHuis)*(transpose(inverse(mat3(modelMatrix)))*a_n);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
const [sa, sb, sy, sz] = PLAATJE.scherm,
  [za, zb, zy, zz] = PLAATJE.zuil,
  [ba, bb, by, bz] = PLAATJE.bord,
  uv = (naam, u, v) => {
    const [x, y, b, h] = VLAK[naam];
    return `(vec2(${f(x)}+(${u})*${f(b)},${f(y)}+(1.-(${v}))*${f(h)})/${f(DOEK)})`;
  };
const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vO;
    flat in int vK;
    uniform sampler2D uPlaat;
    uniform vec3 uDoel;   // waar je nu moet zijn, en hoe duidelijk
    uniform vec4 uMeter;  // wijzer, groen van en tot, en welke machine
    uniform vec4 uVar;    // hoe gerookt, soort vlees, draait of stroomt, en los van de hal
    uniform float uSein,uKastaan;
    out vec4 o;
    float naad(float a,float w){
      float f=fwidth(a),d=abs(fract(a)-.5)-.5+w;
      return smoothstep(-f,f,d)*clamp(1.6-f*3.,0.,1.);
    }
    void licht(vec3 c){o=vec4(afwerking(c),236./255.);}
    // rauw vlees: spier met vet erdoor; mager 1 is rund, 0 is varken
    vec3 vlees(vec3 q,float mager,out float nat){
      float a=texture(tRuis,q.xz*2.3+q.y*1.7).r,b=texture(tRuis,q.xy*6.1+q.z*2.3).r,c=texture(tRuis,vec2(q.x*2.1+q.z*1.7,q.y*3.4)).r;
      vec3 spier=mix(vec3(.62,.25,.20),vec3(.36,.045,.035),mager)*(.70+.55*b);
      float vet=smoothstep(mix(.50,.60,mager),mix(.62,.72,mager),a*.62+c*.38);
      nat=.5+.5*b;
      return mix(spier,vec3(.80,.66,.55),vet*.9);
    }
    // de straat voor de deur: lucht, huizen aan de overkant, klinkers
    vec3 straat(vec3 d){
      vec3 w=normalize(transpose(mat3(uHuis))*d);
      vec3 c=hem(lucht(normalize(vec3(w.x,max(w.y,.02),w.z)),1.));
      float dl=.05+.95*uDaglicht.x;
      // de panden aan de overkant staan op zestien meter
      float t=(-16.-uOogK.x)/min(d.x,-.001);
      vec3 g=uOogK+d*t;
      float huis=floor(g.z/9.),hoog=3.6+2.2*fract(sin(huis*12.9)*43.7),in_=step(.08,fract(g.z/9.));
      if(g.y<hoog*in_){
        vec3 steen=mix(vec3(.30,.13,.08),vec3(.42,.36,.27),fract(sin(huis*7.1)*91.3));
        vec2 r=abs(fract(vec2(g.z/2.25,(g.y-.3)/2.6))-.5);
        steen=mix(steen*(.8+.4*texture(tRuis,g.zy*.7).r),mix(vec3(.10,.13,.16),vec3(.9,.62,.28),uDaglicht.z),step(r.x,.22)*step(r.y,.26));
        c=afwerking(steen*dl*1.25);
      }
      if(d.y<0.){
        vec3 v=uOogK-d*(uOogK.y/d.y);
        if(v.x>-16.){
          vec2 u=v.zx*vec2(4.,8.);
          float weg=smoothstep(-4.9,-5.1,v.x)*smoothstep(-12.6,-12.4,v.x),r=texture(tRuis,v.xz*.35).r;
          vec3 k=mix(vec3(.33,.30,.28)*(1.-.35*max(naad(u.x+.5*floor(u.y),.03),naad(u.y,.05))),vec3(.17,.17,.18),weg)*(.75+.45*r);
          c=afwerking(k*(dl*1.5+uDaglicht.x*1.7*(1.-uRegen)*step(v.x,-1.1)));
        }
      }
      return c;
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,q=vO,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=.25,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=texture(tRuis,m*.21).r,fijn=texture(tRuis,m*2.3).r;
      if(vK==${K.LAMP}){licht(cel(p)?vec3(2.6,3.2,3.9):vec3(3.6,3.65,3.6));return;}
      if(vK==${K.BUITEN}){o=vec4(straat(-V),236./255.);return;}
      if(vK==${K.UV}){licht(vec3(.35,.45,2.6));return;}
      if(vK==${K.SCHERM}||vK==${K.ZUIL}){
        vec2 u=vK==${K.SCHERM}?${uv('scherm', `(p.x-${f(sa)})/${f(sb - sa)}`, `(p.y-${f(sy)})/${f(sz - sy)}`)}:${uv('zuil', `(p.z-${f(za)})/${f(zb - za)}`, `(p.y-${f(zy)})/${f(zz - zy)}`)};
        vec3 t=texture(uPlaat,u).rgb;
        licht(t*t*2.1+.02+.10*lampen(p,reflect(-V,n),.03));
        return;
      }
      if(vK==${K.SEIN}){
        float groen=step(p.y,1.67),aan=groen>.5?uSein:1.-uSein;
        licht(mix(vec3(.05),groen>.5?vec3(.05,1.9,.20):vec3(2.1,.05,.03),.06+.94*aan));
        return;
      }
      if(vK==${K.METER}){
        // een schermpje met een balk: hoe ver is deze machine
        int hier=p.x>12.8&&p.z<0.?1:p.x>13.&&p.z<4.?2:p.x>12.8&&p.z>9.?3:0;
        vec2 u=hier==2?vec2((p.z-2.61)/.30,(p.y-.92)/.11):hier==1?vec2((p.x-14.33)/.32,(p.y-1.30)/.15):vec2((p.x-13.02)/.54,(p.y-1.66)/.20);
        vec3 c=vec3(.02,.05,.06);
        if(hier>0&&hier==int(uMeter.w+.5)){
          float balk=step(.2,u.y)*step(u.y,.8);
          c=mix(c,vec3(.03,.42,.10),balk*step(uMeter.y,u.x)*step(u.x,uMeter.z));
          c=mix(c,vec3(2.4,2.3,1.9),balk*step(u.x,uMeter.x)*(.25+.75*step(uMeter.x-.03,u.x)));
        } else c+=vec3(.05,.22,.24)*step(.45,fract(q.x*60.+q.z*60.))*step(abs(fract(q.y*22.)-.5),.2);
        licht(c+.02);
        return;
      }
      if(vK==${K.GLOED}){
        float a=texture(tRuis,p.xy*3.1+vec2(0.,uKlok*.03)).r;
        licht(mix(vec3(.03,.015,.01),vec3(2.9,.62,.08),(.12+.88*uKastaan)*smoothstep(.38,.75,a)));
        return;
      }
      if(vK==${K.VLOER}){
        // gietvloer met een korrel, looproutes en een goot
        k=sluis(p)?vec3(.36,.39,.40):cel(p)?vec3(.38,.43,.47):vec3(.43,.42,.395);
        k*=.90+.12*vuil+.07*(fijn-.5);
        float nat=smoothstep(.50,.68,texture(tRuis,p.xz*.13+.37).r+.10*vuil);
        if(!sluis(p)&&!cel(p)){
          float g=abs(p.z-2.05)-.075,bin=step(4.4,p.x)*step(p.x,15.3);
          k=mix(k,vec3(.30)*(.35+.65*step(.42,fract(p.x*22.))),bin*(1.-smoothstep(-.004,.004,g)));
          nat=max(nat,bin*.6*smoothstep(.45,.05,g));
          // gele lijnen langs het laadvak
          float y=max(abs(p.z-6.84)-2.1,abs(p.x-1.9)-1.75);
          k=mix(k,vec3(.78,.52,.05)*(.85+.3*fijn),1.-smoothstep(.0,.008,abs(y)-.045));
        }
        if(p.x<0.&&p.x>-.55)k=vec3(.20,.20,.20);
        // een groene ring waar je moet zijn
        float r=length(p.xz-uDoel.xy),s=.40+.035*sin(uKlok*3.2);
        float ring=(1.-smoothstep(.0,.012,abs(r-s)-.026))+.30*(1.-smoothstep(s-.05,s,r));
        k=mix(k,vec3(.05,.55,.16),min(1.,ring)*uDoel.z);
        glans=mix(.045,.16,nat);
        ruw=mix(.10,.020,nat);
        n=normalize(n+vec3(fijn-.5,0.,texture(tRuis,p.zx*2.3+.5).r-.5)*mix(.040,.012,nat));
        o=uit(hallicht(p,n,V,k,glans,ruw,1.)+vec3(.02,.42,.10)*min(1.,ring)*uDoel.z*.8,p);
        return;
      }
      if(vK==${K.PLAFOND}){
        k=vec3(.74,.745,.74)*(1.-.30*max(naad(p.x/1.2+.5,.005),naad(p.z/4.7,.0014)));
        k*=.97+.05*vuil;
      } else if(vK==${K.PANEEL}){
        float u=an.x>.6?p.z:p.x;
        k=vec3(.735,.745,.745)*(.95+.07*vuil);
        k*=1.-.34*naad(u/1.15+.31,.0045);
        // onderaan spat het
        k*=mix(.88,1.,smoothstep(.0,.55,p.y+.12*fijn));
        glans=.045;ruw=.07;
      } else if(vK==${K.PLINT}){k=vec3(.42,.43,.43)*(.8+.35*fijn);glans=.03;}
      else if(vK==${K.RVS}){
        // geborsteld staal: spiegelt wanden, vloer en lampen, vager in de borstelrichting
        float b=texture(tRuis,vec2((q.x+q.z)*.6,q.y*7.+q.x*5.)).r;
        vec3 R=reflect(-V,normalize(n+(vec3(b,texture(tRuis,q.yz*5.).r,.5)-.5)*.05));
        float op=smoothstep(-.18,.42,R.y);
        k=mix(vec3(.17,.165,.155),vec3(.52,.53,.54),op)*(.84+.24*b);
        k*=1.-.30*smoothstep(.16,.0,abs(R.y+.03));
        glans=.52;ruw=.085;
      } else if(vK==${K.WIT}){k=vec3(.70,.71,.70)*(.92+.12*vuil);glans=.05;ruw=.06;}
      else if(vK==${K.ZWART}){k=vec3(.022,.023,.025)*(.8+.4*fijn);glans=.05;ruw=.10;}
      else if(vK==${K.KRAT}||vK==${K.KRATBLAUW}){
        k=(vK==${K.KRAT}?vec3(.46,.030,.024):vec3(.030,.10,.34))*(.82+.3*vuil);
        k*=1.-.35*naad((an.x>.6?q.z:q.x)*14.,.10)*step(an.y,.5);
        glans=.07;ruw=.09;
      } else if(vK==${K.RUND}||vK==${K.VARKEN}){
        float nat;
        k=vlees(q*1.6+p*uVar.w,vK==${K.RUND}?1.:.12,nat);
        n=normalize(n+(vec3(texture(tRuis,q.xz*7.).r,texture(tRuis,q.zy*7.+.3).r,texture(tRuis,q.xy*7.+.6).r)-.5)*.5);
        glans=.09*nat;ruw=.12;
      } else if(vK==${K.GEHAKT}){
        // korrels, en stroomt als de molen draait
        vec3 s=q+vec3(0.,uVar.z*uKlok*.55,0.);
        float a=texture(tRuis,s.xz*9.+s.y*7.).r,b=texture(tRuis,s.zy*14.+s.x*5.).r,c=texture(tRuis,s.xy*4.).r;
        vec3 rund=mix(vec3(.40,.060,.045),vec3(.72,.46,.38),smoothstep(.52,.72,a*.6+b*.4)),var=mix(vec3(.62,.29,.23),vec3(.82,.62,.52),smoothstep(.42,.66,a*.6+b*.4));
        k=mix(rund,var,uVar.y)*(.72+.5*c);
        n=normalize(n+(vec3(a,b,c)-.5)*1.1);
        ao*=.70+.5*b;
        glans=.05;ruw=.20;
      } else if(vK==${K.WORST}){
        // van bleekrood naar diep roodbruin in de rook
        float g=uVar.w>.5?uVar.x:.80,a=texture(tRuis,q.xz*11.+q.y*8.).r,b=texture(tRuis,q.xy*3.1+q.z*2.).r;
        vec3 rauw=mix(vec3(.50,.105,.085),vec3(.74,.45,.38),smoothstep(.55,.75,a)*.55),rook=mix(vec3(.235,.040,.024),vec3(.33,.085,.045),a);
        k=mix(rauw,rook,smoothstep(.0,.72,g))*mix(1.,.86,smoothstep(.2,.8,g));
        k=mix(k,vec3(.030,.016,.012),smoothstep(.78,1.05,g)*.9);
        k*=.80+.35*b;
        n=normalize(n+(vec3(a,b,a)-.5)*.10);
        glans=.10;ruw=.10;
      } else if(vK==${K.PATE}){
        float a=texture(tRuis,q.xz*13.+q.y*9.).r,b=texture(tRuis,q.zx*31.).r,g=uVar.w>.5?uVar.x:.75;
        k=mix(vec3(.62,.36,.29),vec3(.44,.215,.125),smoothstep(.1,.75,g))*(.80+.35*a);
        k=mix(k,vec3(.13,.17,.05),step(.80,b)*.8);
        k=mix(k,vec3(.10,.045,.022),smoothstep(.82,1.05,g)*.85);
        glans=.06;ruw=.14;
      } else if(vK==${K.TERRINE}){k=vec3(.72,.70,.64)*(.94+.08*vuil);glans=.09;ruw=.04;}
      else if(vK==${K.HOUT}){
        float a=texture(tRuis,vec2(p.x*.24+p.z*.24,(p.x-p.z)*2.6+p.y*4.)).r;
        k=vec3(.50,.35,.20)*(.62+.5*a+.2*fijn);
      } else if(vK==${K.KARTON}){k=vec3(.50,.345,.20)*(.86+.2*vuil)*(1.-.05*naad(q.x*70.,.2));}
      else if(vK==${K.ETIKET}){
        float i=uVar.w>.5?uVar.z:floor((p.x-${f(potL(0) - POT.stap / 2)})/${f(POT.stap)}),mid=uVar.w>.5?0.:${f(POT.l0)}+i*${f(POT.stap)},x=uVar.w>.5?q.x:p.x-mid,z=uVar.w>.5?q.z:p.z-(${f(POT.r)});
        float u=.5+atan(x,z)/${f(V.ETIKET.boog)},y=((uVar.w>.5?q.y:p.y-${f(POT.y)})+.12-${f(V.ETIKET.y[0])})/${f(V.ETIKET.y[1] - V.ETIKET.y[0])};
        k=texture(uPlaat,${uv('etiket', `(i+clamp(u,.01,.99))/${f(KRUIDEN.length)}`, 'clamp(y,.01,.99)')}).rgb;
        k*=k;
        glans=.03;
      } else if(vK==${K.KRUID}){
        // glas met kruiden erin
        float i=uVar.w>.5?uVar.z:floor((p.x-${f(potL(0) - POT.stap / 2)})/${f(POT.stap)}),y=uVar.w>.5?q.y+.12:p.y-${f(POT.y - 0.12)};
        vec3 c=i<.5?vec3(.78,.78,.76):i<1.5?vec3(.10,.085,.075):i<2.5?vec3(.62,.24,.06):i<3.5?vec3(.13,.050,.025):i<4.5?vec3(.15,.24,.08):vec3(.36,.19,.08);
        float g=texture(tRuis,m*14.).r;
        k=y<.180&&uVar.x<.5?c*(.60+.8*g):mix(vec3(.22,.24,.24),c*(.6+.8*g),step(.5,uVar.x));
        glans=uVar.x>.5?0.:.16;ruw=.03;
      } else if(vK==${K.BORD}){
        k=texture(uPlaat,${uv('bord', `(p.z-(${f(ba)}))/${f(bb - ba)}`, `(p.y-${f(by)})/${f(bz - by)}`)}).rgb;
        k*=k*.85;
      } else if(vK==${K.SCHUIFDEUR}){
        vec2 u=q.zy;
        vec2 r=abs(u-vec2(.80,1.55))-vec2(.42,.42);
        float ruit=1.-smoothstep(-.004,.004,length(max(r,0.))+min(max(r.x,r.y),0.)-.06);
        k=mix(vec3(.66,.68,.69),vec3(.10,.115,.12),ruit);
        glans=mix(.05,.35,ruit);ruw=.03;
      } else if(vK==${K.LAADDEUR}){
        float y=q.y/${f(LAADDEUR.hoog)}*5.,rij=floor(y);
        k=vec3(.66,.67,.67)*(1.-.5*naad(y,.012));
        vec2 r=abs(vec2(fract(q.z/.9)-.5,fract(y)-.5))-vec2(.36,.30);
        if(rij==2.&&max(r.x,r.y)<0.){licht(vec3(1.5,1.65,1.8)*(.03+.97*uDaglicht.x)*.9);return;}
        glans=.05;ruw=.07;
      } else if(vK==${K.GEEL})k=vec3(.80,.47,.03)*(.9+.15*fijn);
      else if(vK==${K.GROEN}){k=vec3(.035,.30,.10)*(.9+.2*fijn);glans=.08;ruw=.08;}
      else if(vK==${K.ROOD}){k=vec3(.52,.030,.022)*(.9+.2*fijn);glans=.09;ruw=.07;}
      else if(vK==${K.BLAUW}){k=vec3(.030,.13,.40)*(.9+.2*fijn);glans=.08;ruw=.08;}
      else if(vK==${K.DOEK}){k=vec3(.70,.71,.72)*(.84+.24*texture(tRuis,m*5.).r);}
      else if(vK==${K.PLANK}){k=vec3(.74,.745,.73)*(.93+.10*vuil)*(1.-.10*step(.62,texture(tRuis,vec2(p.x*.7,p.z*17.)).r));glans=.03;ruw=.12;}
      else if(vK==${K.KOELER}){
        // een ventilator achter een rooster
        vec2 u=p.xy-vec2(p.x<6.9?6.25:7.55,2.99);
        float r=length(u),h=atan(u.y,u.x);
        k=mix(vec3(.03),vec3(.16),smoothstep(-.3,.4,sin(h*5.+uKlok*(p.x<6.9?17.:-15.)+r*9.))*.7);
        k=mix(k,vec3(.62),max(naad(r*26.,.09),naad(h*1.9099,.03)));
      } else if(vK==${K.ROET}){
        // binnen in de kast: donker, met een warme lamp bovenin
        k=vec3(.10,.070,.052)*(.6+.8*vuil);
        o=uit(k*(.35+vec3(1.9,1.15,.55)*smoothstep(.1,2.4,p.y)),p);
        return;
      } else if(vK==${K.MIK}){
        // de plaat van de molen, met gaatjes
        vec2 u=(p.xy-vec2(${f((SPUL.molen[0] + SPUL.molen[1]) / 2)},.98))/.030;
        u.x+=.5*mod(floor(u.y),2.);
        float g=1.-smoothstep(.26,.34,length(fract(u)-.5));
        k=mix(vec3(.46,.47,.48),vec3(.035,.02,.018),g*step(length(p.xy-vec2(${f((SPUL.molen[0] + SPUL.molen[1]) / 2)},.98)),.128));
        glans=.3*(1.-g);ruw=.06;
      } else if(vK==${K.WATER}){
        n=normalize(n+vec3(texture(tRuis,p.xz*3.+uTijd*.09).r-.5,0.,texture(tRuis,p.zx*3.-uTijd*.07).r-.5)*.10);
        k=vec3(.30,.34,.35);glans=.35;ruw=.02;
      } else if(vK==${K.TOUW})k=vec3(.62,.52,.34);
      // in de rookkast is het donker en warm, buiten bereik van de lampen
      if(p.x>${f(KASTRAAM[0] - 0.16)}&&p.x<${f(KASTRAAM[1] + 0.14)}&&p.z>${f(SPUL.kast[2] + 0.09)}&&p.y>.21&&p.y<2.49){
        float a=.45+.75*max(n.y,0.)+.35*max(-n.z,0.);
        o=uit(k*(vec3(1.35,1.06,.78)*a+.10)*(.55+.45*smoothstep(.3,2.2,p.y)),p);
        return;
      }
      o=uit(hallicht(p,n,V,k,glans,ruw,ao),p);
    }
  `;
// glas en folie: bijna doorzichtig, met de lampen erin en in de kast een wolk rook
const glasFrag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vO;
    flat in int vK;
    uniform float uRook,uKastaan;
    out vec4 o;
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL;
      if(dot(n,V)<0.)n=-n;
      float fr=.05+.95*pow(1.-max(dot(n,V),0.),5.),s=lampen(p,reflect(-V,n),.015);
      vec3 c=vec3(.55,.60,.62)*.25+vec3(4.4)*s;
      float a=clamp(fr*.9+s*.55+.05,0.,1.);
      if(uRook>.001){
        vec3 d=p-V*.35;
        float w=texture(tRuis,vec2(d.x*.55+uKlok*.020,d.y*.38-uKlok*.085)).r*.6+texture(tRuis,vec2(d.x*1.3-uKlok*.03,d.y*.9-uKlok*.16)).r*.4;
        float r=uRook*(.30+.56*smoothstep(.24,.78,w));
        c=mix(c*a,vec3(.60,.52,.44)*(1.1+.5*smoothstep(.6,2.2,p.y)),r)/max(a+r*(1.-a),.001);
        a=a+r*(1.-a);
      }
      o=vec4(afwerking(c*.50),a);
    }
  `;
const mensVert =
  KOP +
  `
    in vec4 a_p,a_n,a_m;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    uniform float uMouw;
    flat out vec2 vM;
    out float vA,vH;
    out vec3 vL,vN;
    void main(){
      vec3 p=a_p.xyz*${AFSTAND};
      if(uMouw>0.){
        // de wijde mouw van het model wordt de mouw van een jas
        float r=length(p.xz);
        p.xz*=uMouw>.25?min(1.,mix(.085,.058,smoothstep(-.02,-.24,p.y))/max(r,1e-4)):1.+.30*smoothstep(-.21,-.04,p.y);
      }
      vec4 w=modelMatrix*vec4(p,1.);
      vL=(uHuis*w).xyz;
      vN=mat3(uHuis)*(mat3(modelMatrix)*a_n.xyz);
      vM=a_m.xy;vA=max(a_n.w,0.);vH=p.y;
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
const mensFrag = (n) =>
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN;
    in float vA,vH;
    flat in vec2 vM;
    uniform vec4 uMa[${n}];
    uniform float uMouw;
    out vec4 o;
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL);
      int a=int(vM.x+.5);
      vec3 k=uMa[a].rgb;
      // de jas loopt door tot de pols, met een blauwe handschoen eronder
      bool mouw=uMouw>0.&&vH>-uMouw;
      if(mouw||a==${stofNr('jas')})k=vec3(.62,.63,.62);
      bool stof=k.g>.4&&k.r>.4;
      k*=stof?.78+.36*texture(tRuis,(vL.xy+vL.z)*7.).r:.92+.14*texture(tRuis,vL.xy*9.).r;
      if(a==${stofNr('haar')}){
        // een haarnetje van dun vlies, met plooien
        k=vec3(.42,.55,.68)*(.70+.5*texture(tRuis,vL.xy*13.+vL.z*11.).r);
      }
      if(uMouw>0.&&abs(vH+uMouw)<.012)k*=.75;
      float huid=!stof&&k.r>k.b*1.4?1.:0.;
      vec3 c=hallicht(vL,n,V,k,huid*.02,.2,.45+.55*vA);
      o=uit(c+k*huid*vec3(.07,.02,.01),vL);
    }
  `;

const A = new T.Vector3(),
  B = new T.Vector3(),
  E = new T.Euler(0, 0, 0, 'YXZ'),
  klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  zacht = (v) => {
    const q = klem(v);
    return q * q * (3 - 2 * q);
  },
  mix = (a, b, t) => a + (b - a) * t;
/** drie dozen breed, twee diep, en dan een laag hoger */
export const DOZEN = Array.from({ length: 18 }, (_, i) => {
  const laag = Math.floor(i / 6),
    [a, , c] = SPUL.pallet;
  return [a + 0.22 + (i % 3) * 0.4, 0.145 + laag * 0.225, c + 0.32 + Math.floor((i % 6) / 3) * 0.62];
});

export class Slagerijbeeld {
  /** W = wat er gebeurt, uit slagerij.js; S = de speler, voor wat hij draagt; zin() = wat je nu moet doen */
  constructor(M, W, S, zin) {
    Object.assign(this, { M, W, S, zin });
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
    this.doek = Object.assign(document.createElement('canvas'), { width: DOEK, height: DOEK });
    this.plaat = new T.CanvasTexture(this.doek);
    this.plaat.flipY = false;
    this.plaat.anisotropy = 4;
    this.eigen = {
      uHuis: { value: this.terug },
      uOogK: { value: this.oog },
      uZonK: { value: new T.Vector3(0, 1, 0) },
      uPerron: { value: 0 },
      uKlok: { value: 0 },
      uBakS: { value: new T.Vector4() },
      uPlaat: { value: this.plaat },
      uDoel: { value: new T.Vector3() },
      uMeter: { value: new T.Vector4() },
      uSein: { value: 0 },
      uKastaan: { value: 0 },
      uRook: { value: 0 },
    };
    this.driehoeken = 0;
    const mat = (vertexShader, fragmentShader, x, meer) =>
        new T.RawShaderMaterial({
          glslVersion: T.GLSL3,
          side: T.DoubleSide,
          vertexShader,
          fragmentShader,
          uniforms: { ...M.U, ...this.eigen, ...x },
          ...meer,
        }),
      vastMat = mat(vert, frag, { uVar: { value: new T.Vector4(0.8, 0, 0, 0) } }),
      glas = {
        transparent: true,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.SrcAlphaFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneFactor,
      };
    /** een ding in de hal; eigen = { x: gerookt, y: soort, z: draait } als het een eigen kleur heeft */
    this.zet = (vorm, { ouder = g, eigen, ruit, rook } = {}) => {
      const geo = vorm.klaar ? vorm.klaar() : vorm,
        q = new T.Mesh(
          geo,
          ruit
            ? mat(vert, glasFrag, rook ? {} : { uRook: { value: 0 } }, glas)
            : eigen
              ? mat(vert, frag, { uVar: { value: new T.Vector4(eigen.x || 0, eigen.y || 0, eigen.z || 0, 1) } })
              : vastMat,
        );
      q.frustumCulled = false;
      if (ruit) q.renderOrder = 5;
      if (eigen) q.eigen = q.material.uniforms.uVar.value;
      ouder.add(q);
      this.driehoeken += geo.index.count / 3;
      return q;
    };
    const { zet } = this,
      groep = (x, y, z) => {
        const q = new T.Group();
        q.position.set(x, y, z);
        g.add(q);
        return q;
      };
    zet(V.hal());
    this.jas = zet(V.eenJas());
    this.schuif = zet(V.schuifdeur());
    this.schuif.position.set(SLUIS.diep + SLUIS.dik + 0.015, 0, SLUIS.deur[0] - 0.05);
    this.laad = zet(V.laaddeur());
    this.laad.position.set(0.05, 0, LAADDEUR.van);
    // water uit de kraan
    this.water = [1.38, 2.02].map((l) => {
      const q = zet(V.straal(K.WATER, 0.34));
      q.position.set(l, 1.12, 2.71);
      return q;
    });
    // de bak op wielen met zijn lading, en de slierten uit de molen
    this.bak = groep(...BAKPLEK.molen.map((q, i) => (i ? 0 : q)), 0);
    zet(V.bak(), { ouder: this.bak });
    this.lading = zet(V.berg(), { ouder: this.bak, eigen: {} });
    this.slierten = zet(V.slierten(), { eigen: { z: 1 } });
    // de cutter: kom en vlees draaien, de pot kantelt erboven
    this.kom = groep(...CUTTER);
    zet(V.kom(), { ouder: this.kom });
    this.vlees = zet(V.ring(), { ouder: this.kom, eigen: {} });
    this.pot = zet(V.eenPot(), { eigen: {} });
    this.straal = zet(V.straal(K.KRUID, 0.42), { eigen: { x: 1 } });
    this.trechter = zet(V.berg(1), { eigen: {} });
    // wat er uit de vuller komt
    this.vak = zet(V.worstvak());
    this.worst = Array.from({ length: AANTAL }, () => zet(V.eenWorst(), { eigen: {} }));
    this.terrine = Array.from({ length: AANTAL }, () => {
      const q = groep(0, 0, 0);
      zet(V.eenTerrine(), { ouder: q });
      q.vul = zet(V.vulling(), { ouder: q, eigen: {} });
      return q;
    });
    this.pateer = zet(V.straal(K.PATE, 0.1), { eigen: {} });
    // de rookkast
    this.deur = groep(...KASTDEUR);
    zet(V.kastdeur(), { ouder: this.deur });
    zet(V.kastruit(), { ouder: this.deur, ruit: true, rook: true });
    this.stok = [0, 1].map((i) => zet(V.stok(i), { eigen: {} }));
    // snijden en verpakken
    this.mes = zet(V.mes());
    this.mes.position.set(...BLAD);
    this.stuk = [zet(V.eenWorst(), { eigen: {} }), zet(V.vulling(), { eigen: {} })];
    this.plak = [0, 1].map((s) => Array.from({ length: 9 }, () => zet(V.plak(s), { eigen: {} })));
    this.deksel = groep(...DEKSEL);
    zet(V.dekselrand(), { ouder: this.deksel });
    zet(V.deksel(), { ouder: this.deksel, ruit: true });
    this.doosOpen = zet(V.doos(true));
    this.doosOpen.position.set(7.95, 0.9, 10.45);
    const doos = V.doos(false).klaar();
    this.doos = zet(doos);
    this.dozen = DOZEN.map((p) => {
      const q = zet(doos);
      q.position.set(...p);
      return q;
    });
    this.krat = [0, 1].map((p) => zet(V.eenKrat(p), { eigen: {} }));
    vast(this.doek);
    this.mensMat = (L, mouw) => mat(mensVert, mensFrag(L.length), { uMa: { value: L }, uMouw: { value: mouw } });
    this.hand = [
      [new T.Vector3(), new T.Vector3()],
      [new T.Vector3(), new T.Vector3()],
    ];
  }
  /** de collega's en je eigen armen; model = 'speler' uit voertuig.js, komt later binnen */
  volk(model) {
    const { M, g, mensMat } = this,
      [a, b, c, d] = SPUL.tafel;
    this.armen = new Armen(M, model, mensMat, g);
    const panden = V.panden().klaar();
    this.collega = [
      // snijdt vlees: een hand houdt vast, de andere gaat heen en weer
      new Collega(M, model, mensMat, g, {
        plek: [a + 1.05, c - 0.38],
        kijk: Math.PI,
        werk: (t, i) => (i ? [0.5 + 0.09 * Math.sin(t * 5), 1.07 + 0.012 * Math.sin(t * 10), 0.1] : [0.5, 1.03, -0.14]),
      }),
      // knoopt worsten: twee handen draaien om elkaar
      new Collega(M, model, mensMat, g, {
        plek: [b - 1.25, d + 0.38],
        kijk: 0,
        hoofd: 1,
        maat: 0.95,
        ritme: 0.9,
        huid: [0.42, 0.225, 0.145],
        werk: (t, i) => {
          const h = t * 4 + i * Math.PI,
            schuif = 0.12 * Math.sin(t * 0.5);
          return [0.44 + 0.03 * Math.cos(h), 1.1 + 0.035 * Math.sin(h), (i ? 0.09 : -0.09) + schuif];
        },
      }),
      // telt dozen op een lijst bij het perron
      new Collega(M, model, mensMat, g, {
        plek: [1.2, 9.05],
        kijk: Math.PI * 0.72,
        maat: 1.03,
        ritme: 0.7,
        huid: [0.56, 0.35, 0.26],
        werk: (t, i) => (i ? [0.3 + 0.02 * Math.sin(t * 9), 1.2, 0.04 + 0.03 * Math.sin(t * 4)] : [0.3, 1.14, -0.12]),
      }),
    ];
    for (const c of this.collega) this.zet(panden, { ouder: c.g });
  }
  /** plek voor je uit: ver naar voren, zoveel onder je oog, en opzij; in maten van de hal */
  voor(uit, ver, laag, opzij = 0) {
    const { S } = this,
      [l, r] = naarHal(S.x, S.z),
      h = this.kijkHal(),
      [c, s] = [Math.cos(h), Math.sin(h)];
    return uit.set(l + ver * c - opzij * s, S.oog - laag + this.deining, r + ver * s + opzij * c);
  }
  /** kijkrichting in de hal: 0 = recht naar binnen, met de klok mee */
  kijkHal() {
    const [a, b] = DEUR.u,
      x = -Math.sin(this.S.kijk),
      z = -Math.cos(this.S.kijk);
    return Math.atan2(-x * b + z * a, x * a + z * b);
  }
  tik(dt) {
    this.tijd += dt;
    const { W, S, eigen: e, tijd: t } = this,
      { fase, p } = W,
      pate = p === 1,
      soort = pate ? 1 : 0,
      na = (tempo) => 1 - Math.exp(-dt * tempo),
      h = this.kijkHal(),
      vaart = Math.hypot(S.vx || 0, S.vz || 0),
      na_ = (naam, doel, tempo) => (this[naam] = (this[naam] ?? doel) + (doel - (this[naam] ?? doel)) * na(tempo));
    this.pas = (this.pas || 0) + vaart * dt * 4.4;
    this.deining = 0.012 * Math.sin(this.pas) * klem(vaart);
    e.uKlok.value = t;
    e.uPerron.value = W.perron;
    e.uSein.value = W.schoon ? 1 : 0;
    // waar je moet zijn
    const doel = fase === 'krat' ? PLEK.cel : W.doel,
      sta = naarHal(S.x, S.z);
    e.uDoel.value.set(
      doel[0],
      doel[1],
      na_('ring', Math.hypot(sta[0] - doel[0], sta[1] - doel[1]) > 0.75 ? 1 : 0.25, 6),
    );
    const m = { mengt: 1, vult: 2, vul: 2, rookt: 3 }[fase] || 0,
      G = m === 1 ? GROEN.meng : m === 2 ? W.vulgroen : W.kastgroen;
    e.uMeter.value.set(fase === 'vul' ? 0 : W.meter, G[0], G[1], m);
    // ---- sluis ----
    this.jas.visible = fase === 'jas';
    const was = fase === 'wast';
    for (const q of this.water) q.visible = was && q === this.water[0];
    this.schuif.position.z = SLUIS.deur[0] - 0.05 + zacht(W.open) * 1.52;
    this.laad.position.y = zacht(W.perron) * 2.98;
    // ---- krat, bak en molen ----
    const maalt = fase === 'maalt' ? W.t : -1;
    this.krat.forEach((q, i) => {
      q.visible = i === soort && (fase === 'molen' || (maalt >= 0 && maalt < 0.95));
      if (!q.visible) return;
      if (fase === 'molen') {
        this.voor(q.position, 0.7, 0.52);
        q.rotation.set(0, -h - Math.PI / 2, 0, 'YXZ');
      } else {
        // omhoog, en omkiepen in de trechter
        const u = zacht(maalt / 0.55),
          k = zacht((maalt - 0.4) / 0.5);
        q.position.set(mix(10.3, 10.3, u), mix(1.0, 2.12, u), mix(-1.0, -1.75, u));
        q.rotation.set(-1.9 * k, 0, 0, 'YXZ');
      }
    });
    const duwt = W.draagt === 'bak',
      bak = this.bak.position;
    if (duwt) {
      // hij blijft voor je uit, maar niet door een machine heen
      let ver = 1.3;
      const [l, r] = sta;
      while (ver > 0.62 && W.vastIn(l + ver * Math.cos(h), r + ver * Math.sin(h))) ver -= 0.04;
      na_('duwver', ver, 14);
      bak.set(l + this.duwver * Math.cos(h), 0, r + this.duwver * Math.sin(h));
      this.bak.rotation.set(0, -h, 0);
    } else {
      bak.set(W.bakPlek[0], 0, W.bakPlek[1]);
      this.bak.rotation.set(0, fase === 'vul' || fase === 'vult' ? 0 : -Math.PI / 2, 0);
      // kiept leeg in de kom of de vuller
      const kiep = (fase === 'kruid' && !W.in.length) || (fase === 'vul' && !W.maten.length) ? klem(W.t / 1.1) : 1;
      if (kiep < 1) {
        const k = Math.sin(kiep * Math.PI);
        bak.y = 0.42 * k;
        this.bak.rotation.set(0, fase === 'vul' ? 0 : -Math.PI * 0.12, -0.95 * k, 'YXZ');
      }
    }
    e.uBakS.value.set(bak.x, bak.z, 0, bak.y < 0.1 ? 1 : 0);
    const vol = W.bakVol;
    this.lading.visible = vol > 0.02;
    this.lading.position.set(0, 0.28 + 0.38 * vol, 0);
    this.lading.scale.set(0.5 + 0.12 * vol, 0.4 + 0.35 * vol, 0.5 + 0.12 * vol);
    this.lading.eigen.y = soort;
    this.slierten.visible = maalt > 0.9;
    this.slierten.eigen.y = soort;
    // ---- cutter ----
    const draait = na_('draai', fase === 'mengt' ? 1 : fase === 'leegt' ? 0.4 : 0, 2.5);
    this.kom.rotation.y -= dt * 3.4 * draait;
    this.vlees.visible = W.komVol > 0.02;
    this.vlees.position.y = -0.12 * (1 - W.komVol) + 0.01;
    this.vlees.scale.set(1, 0.5 + 0.6 * W.komVol, 1);
    this.vlees.eigen.set(0, soort, 0, 1);
    this.kruidpot(dt);
    // ---- vuller ----
    this.trechter.visible = W.trechter > 0.02;
    this.trechter.position.set(TUIT[0], 1.3 + 0.5 * W.trechter, (SPUL.vuller[2] + SPUL.vuller[3]) / 2 - 0.08);
    this.trechter.scale.set(0.36 + 0.52 * W.trechter, 0.5, 0.36 + 0.52 * W.trechter);
    this.trechter.eigen.y = soort;
    this.vullen(fase, pate, na);
    // ---- rookkast ----
    const rookt = fase === 'rookt',
      open = na_(
        'kastopen',
        fase === 'hang' || (fase === 'snij' && sta[0] > 12.4 && sta[1] > 6.5) || (rookt && W.t < 0.15) ? 1 : 0,
        5,
      );
    this.deur.rotation.y = 1.75 * open;
    e.uKastaan.value = na_('kastaan', rookt ? 1 : 0, 2);
    e.uRook.value = na_('rook', rookt ? (pate ? 0.28 : 1) : 0.12 * (1 - open), rookt ? 0.9 : 2.2);
    this.stok.forEach((q, i) => {
      const draagt = W.draagt === 'rek';
      q.visible = i === soort && p !== null && (draagt || rookt);
      if (!q.visible) return;
      q.eigen.x = rookt || fase === 'snij' ? W.gaar : 0;
      if (draagt) {
        this.voor(q.position, 0.62, pate ? 0.42 : 0.2);
        q.rotation.set(0, -h - Math.PI / 2, 0, 'YXZ');
      } else {
        q.position.set((KASTRAAM[0] + KASTRAAM[1]) / 2, pate ? 1.36 : 1.9, SPUL.kast[2] + 0.5);
        q.rotation.set(0, 0, 0);
      }
    });
    this.snijden(fase, soort, dt, na);
    // ---- dozen ----
    const doos = fase === 'zet';
    this.doos.visible = doos;
    if (doos) {
      this.voor(this.doos.position, 0.66, 0.56);
      this.doos.rotation.set(0, -h - Math.PI / 2, 0, 'YXZ');
    }
    this.doosOpen.visible = !doos;
    this.dozen.forEach((q, i) => (q.visible = i < 4 + (W.klaar % (DOZEN.length - 3))));
    // ---- mensen ----
    for (const c of this.collega || []) c.tik(dt, sta);
    this.handen(W.draagt, h);
    this.scherm();
  }
  /** de pot die je koos: van de plank, boven de kom kantelen, en terug */
  kruidpot(dt) {
    const { W, pot, straal } = this,
      n = W.in.length;
    if (n > (this.potten || 0)) [this.potnu, this.pottijd] = [KRUIDEN.indexOf(W.in[n - 1]), 0];
    this.potten = n;
    this.pottijd = (this.pottijd ?? 9) + dt;
    const t = this.pottijd,
      aan = t < 1.5;
    pot.visible = aan;
    straal.visible = aan && t > 0.45 && t < 1.05;
    if (!aan) return;
    const u = zacht(t / 0.4) * (1 - zacht((t - 1.1) / 0.4)),
      van = A.set(potL(this.potnu), POT.y, POT.r + 0.2),
      naar = B.set(CUTTER[0] + 0.12, 1.62, CUTTER[2] + 0.62);
    pot.position.lerpVectors(van, naar, u);
    pot.rotation.set(0, 0, 2.2 * u, 'YXZ');
    pot.eigen.set(0, 0, this.potnu, 1);
    straal.position.set(pot.position.x - 0.13, pot.position.y - 0.07, pot.position.z);
    straal.eigen.set(1, 0, this.potnu, 1);
  }
  /** worsten die uit de tuit groeien, of bakjes die vollopen */
  vullen(fase, pate, na) {
    const { W } = this,
      klaar = W.maten.length,
      ligt = ['vul', 'vult', 'rek'].includes(fase),
      vult = fase === 'vult';
    this.vak.visible = !pate;
    this.worst.forEach((q, i) => {
      const af = i < klaar;
      q.visible = ligt && !pate && (af || (i === klaar && vult && W.meter > 0.03));
      if (!q.visible) return;
      // klaar: hij rolt naar voren op de tafel
      const lang = Math.max(0.05, (af ? W.maten[i] : W.meter) * WORSTLANG),
        doel = af ? TUIT[0] - 0.14 - i * 0.1 : TUIT[0];
      q.rol = af ? mix(q.rol ?? TUIT[0], doel, na(7)) : TUIT[0];
      q.position.set(q.rol, af ? 0.975 : TUIT[1] - 0.03 * klem(W.meter * 3), af ? TUIT[2] + 0.03 : TUIT[2] - 0.01);
      q.scale.set(1, 1, lang);
    });
    this.terrine.forEach((q, i) => {
      q.visible = ligt && pate;
      if (!q.visible) return;
      const af = i < klaar,
        nu = i === klaar,
        doel = nu ? TUIT[2] + 0.06 : af ? TUIT[2] + 0.5 + (klaar - 1 - i) * 0.22 : TUIT[2] + 1.5 + (i - klaar) * 0.22;
      q.z = mix(q.z ?? doel, doel, na(6));
      q.position.set(TUIT[0], 0.941, q.z);
      const vol = af ? W.maten[i] : nu && vult ? W.meter : 0;
      q.vul.visible = vol > 0.02;
      q.vul.position.y = 0.009;
      q.vul.scale.set(1, Math.max(0.001, vol * 0.088), 1);
    });
    this.pateer.visible = vult && pate;
    this.pateer.position.set(TUIT[0], TUIT[1] + 0.01, TUIT[2] + 0.03);
    this.pateer.scale.set(1.3, 0.9 - 0.5 * W.meter, 1.3);
  }
  /** het mes, de plakken en de vacuümmachine */
  snijden(fase, soort, dt, na) {
    const { W } = this,
      snijdt = fase === 'snijdt',
      deel = snijdt ? W.deel('snijdt') : 0,
      verder = ['sluit', 'zuigt', 'doos'].includes(fase),
      [bl, by, br] = BLAD;
    this.mesdraai = (this.mesdraai || 0) + ((snijdt ? 1 : 0) - (this.mesdraai || 0)) * na(4);
    this.mes.rotation.x += dt * 34 * this.mesdraai;
    // het stuk gaat heen en weer langs het mes en wordt korter
    this.stuk.forEach((q, i) => {
      q.visible = snijdt && i === soort && deel < 0.98;
      if (!q.visible) return;
      const heen = 0.13 * Math.sin(W.t * 11),
        rest = 1 - deel;
      q.eigen.x = W.gaar;
      if (i) {
        q.rotation.set(0, 0, Math.PI / 2);
        q.scale.set(0.32, 0.26 * rest + 0.01, 1);
        q.position.set(bl + 0.28 * rest + 0.015, by + 0.02, br - 0.2 + heen);
      } else {
        q.rotation.set(0, Math.PI / 2, 0);
        q.scale.set(1.2, 1.2, 0.34 * rest + 0.02);
        q.position.set(bl + 0.01, by + 0.02, br - 0.2 + heen);
      }
    });
    this.plak.forEach((L, s) =>
      L.forEach((q, i) => {
        q.visible = s === soort && ((snijdt && deel > (i + 1) / 10) || verder);
        if (!q.visible) return;
        q.eigen.x = W.gaar;
        // eerst in een waaier bij het mes, dan in de vacuümmachine
        if (snijdt) q.position.set(bl - 0.2 + 0.012 * i, 0.992 + 0.004 * i, br - 0.26 + 0.028 * i);
        else
          q.position.set(
            DEKSEL[0] - 0.13 + 0.033 * i,
            DEKSEL[1] - 0.004 + 0.003 * i,
            DEKSEL[2] - 0.33 + 0.01 * (i % 2),
          );
        q.rotation.set(0, i * 0.4, 0.16);
      }),
    );
    const dicht = fase === 'zuigt' ? 1 : 0;
    this.dekselop = (this.dekselop ?? 0) + (dicht - (this.dekselop ?? 0)) * na(7);
    this.deksel.rotation.x = 1.15 * (1 - this.dekselop);
  }
  /** je eigen handen aan wat je draagt */
  handen(draagt, h) {
    if (!this.armen) return;
    const plek = {
      krat: [0.66, 0.35, 0.335],
      bak: [0.52, 0.76, 0.17],
      rek: [0.62, 0.2, 0.42],
      doos: [0.62, 0.5, 0.225],
    }[draagt];
    if (!plek) return this.armen.zet(null);
    if (draagt === 'rek' && this.W.p === 1) plek[1] = 0.4;
    this.hand.forEach(([hand, elleboog], i) => {
      const s = i ? 1 : -1;
      if (draagt === 'bak') {
        // aan de beugel, ook als de bak dichterbij is
        this.voor(hand, this.duwver - 0.45, 0, s * plek[2]);
        hand.y = 0.93;
      } else this.voor(hand, plek[0], plek[1], s * plek[2]);
      this.voor(elleboog, plek[0] - 0.36, plek[1] + 0.2, s * (plek[2] + 0.1));
      if (draagt === 'bak') this.voor(elleboog, this.duwver - 0.72, 0.52, s * 0.3);
    });
    this.armen.zet(this.hand);
    E.set(0, h, 0);
  }
  /** de schermen alleen opnieuw tekenen als er iets anders op staat */
  scherm() {
    const { W } = this,
      zin = this.zin(),
      sleutel = [zin, W.fase, W.p, W.in.length, W.klaar, W.best].join();
    if (sleutel === this.vorig) return;
    this.vorig = sleutel;
    schermen(this.doek, W, zin);
    this.plaat.needsUpdate = true;
  }
  /** een andere taal: ook de etiketten opnieuw */
  taal() {
    vast(this.doek);
    this.vorig = null;
  }
  /** vlak voor het tekenen: waar is het oog en waar staat de zon, in maten van de hal */
  bij(p) {
    this.oog.copy(p).applyMatrix4(this.terug);
    this.eigen.uZonK.value.copy(this.M.U.uZon.value).transformDirection(this.terug);
    this.g.updateMatrixWorld(true);
  }
}
