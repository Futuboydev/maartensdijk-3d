// De raadzaal in beeld: zon door de hoge ramen, kaarslicht, het bruidspaar, de gasten en de confetti. De vormen staan in
// raadhuisvorm.js, de mensen in raadhuismens.js, wat er gebeurt in raadhuis.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { KOP, LICHT } from './glsl.js';
import { Voertuig, stofNr } from './voertuig.js';
import { DEUR, DUUR, GASTEN, MEUBELS, STOELEN, ZAAL } from './raadhuis.js';
import {
  BLOK,
  boeket,
  BOEK,
  hamer,
  HOOG,
  K,
  keten,
  LAAG,
  LUCHTERS,
  NOORD,
  ring,
  rok,
  TAFELHOOG,
  veer,
  VOOR,
  zaal,
  ZUID,
} from './raadhuisvorm.js';
import { Mensen } from './raadhuismens.js';

const f = (q) => (q < 0 ? `(${q.toFixed(3)})` : q.toFixed(3)),
  { diep: D, half: H, hoog: Y } = ZAAL,
  klem = (q, a = 0, b = 1) => Math.max(a, Math.min(b, q)),
  zacht = (q) => {
    const k = klem(q);
    return k * k * (3 - 2 * k);
  },
  EIGEN = GASTEN.length + 2,
  AFSTAND = 0.00025,
  SNIPPERS = 700,
  VUUR = [(MEUBELS.haard[0] + MEUBELS.haard[1]) / 2, 0.45, MEUBELS.haard[2] + 0.5];

/** valt de zon hier door een raam in de rij C */
const rij = (C, s) => {
  const vak = (c, [a, b, w]) => `max(max(abs(${s}-${f(c)})-${f(w - 0.06)},${f(a + 0.06)}-q.y),q.y-${f(b - 0.06)})`;
  return C.map((c) => `d=min(d,min(${vak(c, LAAG)},${vak(c, HOOG)}));`).join('');
};
const GLSL = `
  uniform mat4 uHuis;
  uniform vec3 uOogK,uZonK;
  uniform float uKlok;
  uniform vec4 uPaar[2];
  float raamrij(vec3 p,float t,vec3 q,int w){
    if(t<=0.)return 0.;
    float d=9.;
    if(w==0){${rij(VOOR, 'q.z')}}
    else if(w==1){${rij(ZUID, 'q.x')}}
    else{${rij(NOORD, 'q.x')}}
    float z=.012+t*.006,s=w==0?q.z:q.x;
    // de roeden geven streepjes schaduw
    float a=smoothstep(z,-z,d),r=abs(fract(q.y/.35)-.5)*.35;
    return a*mix(1.,.62+.38*smoothstep(.0,.03+z,r),.8);
  }
  float zonin(vec3 p){
    float a=0.;
    if(uZonK.x<-.02){float t=-p.x/uZonK.x;a+=raamrij(p,t,p+uZonK*t,0);}
    if(abs(uZonK.z)>.02){float t=(sign(uZonK.z)*${f(H)}-p.z)/uZonK.z;a+=raamrij(p,t,p+uZonK*t,uZonK.z>0.?1:2);}
    return min(a,1.)*(1.-.95*uRegen);
  }
  float vak(vec2 p,vec4 v,float w){
    vec2 q=abs(p-vec2(v.x+v.y,v.z+v.w)*.5)-vec2(v.y-v.x,v.w-v.z)*.5;
    return 1.-smoothstep(-w*.6,w,length(max(q,0.))+min(max(q.x,q.y),0.));
  }
  vec3 zaallicht(vec3 p,vec3 n,vec3 V,vec3 k,float glans,float ruw,float ao){
    vec3 R=reflect(-V,n),L=mix(vec3(.25,.20,.155),vec3(.31,.30,.285),n.y*.5+.5),S=vec3(0.);
    // daglicht van de drie muren met ramen
    for(int i=0;i<3;i++){
      vec3 e=i==0?vec3(0.,2.6,clamp(p.z+R.z,-3.4,3.4)):vec3(clamp(p.x+R.x,1.6,11.),2.6,i==1?${f(H)}:-${f(H)}),d=e-p;
      float q=dot(d,d)+.9;
      d/=sqrt(q);
      float m=i==0?-d.x:i==1?d.z:-d.z;
      vec3 c=vec3(3.5,3.75,4.05)*(i==1?1.25:.9)/(q*.5+sqrt(q)*.8)*max(m*.8+.2,0.);
      L+=c*max(dot(n,d)*.7+.3,0.);
      S+=c*pow(max(dot(R,d),0.),ruw*.35)*1.3;
    }
    // de kroonluchters en de haard
    ${LUCHTERS.map(([l, y]) => `{vec3 d=vec3(${f(l)},${f(y + 0.25)},0.)-p;float q=dot(d,d)+.3;d/=sqrt(q);vec3 c=vec3(3.0,1.95,1.0)/q;L+=c*max(dot(n,d)*.8+.2,0.);S+=c*pow(max(dot(R,d),0.),ruw)*.8;}`).join('\n    ')}
    {
      vec3 d=vec3(${VUUR.map(f)})-p;
      float q=dot(d,d)+.25,v=.85+.15*sin(uKlok*11.)*sin(uKlok*7.3);
      d/=sqrt(q);
      vec3 c=vec3(2.3,.95,.28)*v/q*smoothstep(-.35,.3,p.z+${f(H - 0.35)});
      L+=c*max(dot(n,d)*.8+.2,0.);
      S+=c*pow(max(dot(R,d),0.),ruw);
    }
    // donkerder in hoeken, onder meubels en onder mensen
    vec3 e=vec3(min(p.x+.1,${f(D)}-p.x),min(p.y,${f(Y)}-p.y),${f(H)}-abs(p.z)),an=abs(n);
    vec3 s=mix(vec3(.6),vec3(1.),smoothstep(vec3(0.),vec3(.7),e));
    ao*=mix(s.x,1.,an.x)*mix(s.y,1.,an.y)*mix(s.z,1.,an.z);
    if(n.y>.5&&p.y<.05){
      ${Object.values(MEUBELS)
        .map((v) => `ao*=1.-.6*vak(p.xz,vec4(${v.map(f)}),.35);`)
        .join('')}
      if(p.x>2.6&&p.x<7.){
        float a=floor((p.x-3.1)/1.15+.5)*1.15+3.1,b=1.12+.64*clamp(floor((abs(p.z)-1.12)/.64+.5),0.,2.);
        ao*=1.-.55*vak(vec2(p.x-a,abs(p.z)-b),vec4(-.2,.2,-.2,.2),.2);
      }
      for(int i=0;i<2;i++)ao*=1.-.6*uPaar[i].z*smoothstep(.55,.05,length(p.xz-uPaar[i].xy));
    }
    float zon=max(dot(n,uZonK),0.);
    if(zon>0.)zon*=zonin(p+n*.01);
    vec3 z=vec3(10.5,8.8,6.6),c=k*(L*ao+z*zon)+S*glans*ao+glans*z*zon*pow(max(dot(R,uZonK),0.),ruw);
    c+=k*.10*vec3(1.,.82,.66)*ao;
    return c+L*glans*pow(1.-max(dot(n,V),0.),4.)*.25*ao;
  }
  vec4 uit(vec3 c){return vec4(afwerking(c*.36),236./255.);}
`;
const vert = (inn, uit, extra) =>
  KOP +
  `
    in vec3 position,a_n;in float a_k;${inn}
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    out vec3 vL,vN,vE;flat out int vK;${uit}
    void main(){
      vec3 p=position,n=a_n;
      vK=int(a_k+.5);vE=p;
      ${extra}
      vec4 w=modelMatrix*vec4(p,1.);
      vL=(uHuis*w).xyz;
      vN=mat3(uHuis)*(mat3(modelMatrix)*n);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform vec3 uTint;
    uniform float uTekent;
    out vec4 o;
    float h1(float a){return fract(sin(a*91.7)*43758.5);}
    float naad(float a,float w){
      float f=fwidth(a),d=abs(fract(a)-.5)-.5+w;
      return smoothstep(-f,f,d)*clamp(1.6-f*3.,0.,1.);
    }
    void licht(vec3 c){o=vec4(afwerking(c),236./255.);}
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=texture(tRuis,m*.21).r,fijn=texture(tRuis,m*2.3).r;
      if(vK==${K.VLAM}){licht(vec3(5.5,3.1,1.1));return;}
      if(vK==${K.RAAM}){
        // buiten, wazig achter oud glas
        float g=texture(tRuis,m*1.3).r-.5,h=texture(tRuis,vec2(m.x*.18+g*.03,.4)).r,y=p.y+g*.12;
        vec3 c=mix(vec3(.30,.42,.15)*(.6+.8*texture(tRuis,m*.7+g*.05).r),vec3(1.5,1.68,1.85),smoothstep(-.1,.1,y-1.75-1.3*h));
        licht(c*(.95+.1*g));
        return;
      }
      if(vK==${K.VUUR}){
        float y=(p.y-.14)/.6,r=texture(tRuis,vec2(p.x*1.6,p.y*.9-uKlok*.75)).r,s=texture(tRuis,vec2(p.x*3.7+.3,p.y*1.6-uKlok*1.3)).r;
        float a=r*.7+s*.45-y*.75;
        if(a<.22)discard;
        licht(mix(vec3(1.6,.22,.02),vec3(5.,2.6,.6),smoothstep(.25,.62,a)));
        return;
      }
      if(vK==${K.VLOER}){
        // zwart en wit marmer, schuin gelegd
        vec2 u=vec2(p.x+p.z,p.x-p.z)*1.4142/.9,c=floor(u);
        float w=mod(c.x+c.y,2.),a=texture(tRuis,p.xz*.33+c*.37).r,b=texture(tRuis,p.zx*1.1+a*.5+c*.21).r;
        float ader=smoothstep(.07,.0,abs(b-.5))*smoothstep(.35,.7,a);
        k=w<.5?vec3(.60,.575,.52)*(.84+.22*a)-ader*.14:vec3(.040,.038,.040)*(.8+.6*a)+ader*.07;
        k*=1.-.5*max(naad(u.x,.008),naad(u.y,.008));
        glans=.30;ruw=80.;
      } else if(vK==${K.LOPER}){
        float z=abs(p.z),t=texture(tRuis,p.xz*vec2(9.,9.)).r;
        k=vec3(.33,.022,.026)*(.72+.45*t);
        k=mix(k,vec3(.52,.33,.09)*(.7+.5*t),smoothstep(.004,.0,abs(abs(z-.725)-.028)-.007));
        ao*=.95;
      } else if(vK==${K.MUUR}){
        k=vec3(.60,.545,.44)*(.88+.16*vuil+.05*fijn);
      } else if(vK==${K.EIKEN}){
        vec3 a=abs(vN);
        vec2 u=an.y>.6?p.xz:an.x>.6?p.zy:p.xy;
        // de nerf loopt met de lange kant mee: op tafels en balken opzij, op stijlen omhoog
        bool op=p.y<2.5&&an.y<.6;
        if(op)u=u.yx;
        float q=texture(tRuis,vec2(u.x*.09,u.y*2.3)).r,r=texture(tRuis,vec2(u.x*.33,u.y*7.)+.3).r;
        k=vec3(.155,.078,.034)*(.55+.6*q+.35*r);
        glans=.10;ruw=34.;
      } else if(vK==${K.PLAFOND}){
        float q=texture(tRuis,vec2(p.x*.08,p.z*2.1)).r;
        k=vec3(.26,.155,.080)*(.6+.55*q)*(1.-.5*naad(p.z/.175,.02));
      } else if(vK==${K.WIT}){k=vec3(.66,.645,.60)*(.92+.1*vuil);glans=.05;}
      else if(vK==${K.LAKEN}){
        k=vec3(.022,.115,.062)*(.75+.5*texture(tRuis,(m+p.yy*.3)*6.).r);
        // gouden bies onderaan
        if(an.y<.6)k=mix(k,vec3(.50,.33,.09),smoothstep(.004,.0,abs(p.y-.075)-.012));
      } else if(vK==${K.PLUCHE}){
        float q=pow(1.-abs(dot(n,V)),2.);
        k=vec3(.30,.018,.026)*(.7+.35*fijn+1.1*q);
      } else if(vK==${K.GORDIJN}){
        float q=pow(1.-abs(dot(n,V)),2.);
        k=vec3(.27,.020,.026)*(.72+.35*vuil+.6*q);
        ao*=.55+.45*smoothstep(.02,.095,min(${f(H)}-abs(p.z)<.2?${f(H)}-abs(p.z):p.x,.2));
        if(p.y<.2)k=mix(k,vec3(.48,.31,.09),smoothstep(.004,.0,abs(p.y-.16)-.012));
      } else if(vK==${K.MESSING}||vK==${K.GOUD}){
        vec3 R=reflect(-V,n);
        float g=vK==${K.GOUD}?1.:0.;
        k=mix(vec3(.20,.105,.026),vec3(.86,.58,.21),smoothstep(-.35,.75,R.y+.2*(fijn-.5)))*mix(.72,1.,g);
        if(vK==${K.GOUD}&&p.x>${f(D - 0.2)})k*=.62+.3*vuil;
        glans=.62;ruw=44.;
      } else if(vK==${K.STEEN}){
        k=vec3(.50,.455,.37)*(.72+.35*vuil+.15*fijn);
        glans=.03;
      } else if(vK==${K.ZWART}){k=vec3(.022)*(.7+.6*fijn);glans=.03;}
      else if(vK==${K.SCHILDERIJ}){
        // een oud dorpsgezicht: grote wolken, een kerktoren, bomen en een sloot naar de horizon
        vec2 q=vec2(p.z/1.55,p.y-3.);
        float w=texture(tRuis,vec2(q.x*.23,q.y*.42+.2)).r+.35*texture(tRuis,vec2(q.x*.8,q.y*1.1)).r,h=-.38+.02*texture(tRuis,vec2(q.x*2.,.4)).r;
        k=mix(vec3(.46,.47,.42),vec3(.13,.21,.28),clamp(q.y*.6+.35,0.,1.));
        k=mix(k,vec3(.70,.62,.47)*(.6+.6*w),smoothstep(.62,.92,w));
        if(q.y<h){
          float d=1./(h-q.y+.07);
          k=mix(vec3(.065,.075,.018),vec3(.26,.25,.09),clamp(d*.085,0.,1.))*(.65+.7*texture(tRuis,vec2(q.x*d*.3,d*.4)).r);
          float s=abs(q.x-.10-.05*sin(d*.8))*d;
          if(s<.62)k=mix(vec3(.34,.37,.35),vec3(.10,.13,.12),smoothstep(.3,.62,s));
        } else {
          float boom=h+.05+.20*pow(texture(tRuis,vec2(q.x*.8,.7)).r,1.5);
          if(q.y<boom)k=vec3(.055,.065,.022)*(.7+.7*texture(tRuis,q*6.).r);
          float t=q.x+.38,y=q.y-h;
          if(abs(t)<.042&&y<.44)k=vec3(.23,.145,.085)*(t<0.?1.15:.75);
          if(y>=.44&&abs(t)<.046*(.78-y)/.34)k=vec3(.07,.075,.08);
          if(t>.03&&t<.26&&y<.16+.0)k=vec3(.21,.13,.075);
          if(t>.02&&t<.27&&y>=.16&&y<.28-abs(t-.145)*.25)k=vec3(.15,.062,.036);
        }
        // vernis en barstjes
        k*=.80+.25*texture(tRuis,q*3.).r;
        k=mix(k,vec3(.20,.13,.05),.16);
        glans=.10;ruw=26.;
      } else if(vK==${K.SCHILD}){
        // een verzonnen schild: blauw met een gouden kerkje en een golfje water
        vec2 q=vec2((p.x-${f((MEUBELS.haard[0] + MEUBELS.haard[1]) / 2)})/.33,(p.y-2.6)/.38);
        float s=max(abs(q.x)-.92,q.y-.95),on=length(vec2(q.x*.95,max(-q.y+.05,0.)*.95))-.93;
        s=max(s,q.y<.05?on:-1.);
        if(s>0.)discard;
        vec3 g=vec3(.68,.44,.12);
        k=vec3(.030,.075,.22);
        if(abs(q.x+.18)<.15&&q.y>-.3&&q.y<.35||q.y>=.35&&q.y<.75&&abs(q.x+.18)<.15*(.75-q.y)/.4)k=g;
        if(q.x>-.1&&q.x<.52&&q.y>-.3&&q.y<.08||q.x>-.1&&q.x<.52&&q.y>=.08&&q.y<.3-abs(q.x-.21)*.4)k=g;
        if(abs(q.y+.52+.05*sin(q.x*14.))<.035||abs(q.y+.66+.05*sin(q.x*14.))<.035)k=vec3(.7);
        if(s>-.09)k=g;
        glans=.12;
      } else if(vK==${K.PAPIER}){
        k=vec3(.74,.69,.57)*(.93+.1*fijn);
        // regels, en onderaan twee handtekeningen
        vec2 q=vec2(vE.z-${f(BOEK[1])},vE.x-${f(BOEK[0])});
        if(vE.x<11.&&vE.y>.7&&vE.y<.85&&abs(q.x)<.26){
          float s=sign(q.x),x=abs(q.x)-.13,y=q.y;
          float r=naad(y/.022,.09)*step(abs(x),.09)*step(-.03,y)*step(y,.12)*step(.3,texture(tRuis,vec2(x*4.+floor(y/.022)*.37,.2)).r);
          k=mix(k,vec3(.08,.06,.05),r*.75);
          float t=(x+.07)/.14,golf=-.075+.016*sin(t*31.+s*2.)*(1.-t*.5)+.007*sin(t*71.);
          float klaar=s<0.?uTekent*2.:uTekent*2.-1.;
          if(t>0.&&t<clamp(klaar,0.,1.))k=mix(k,vec3(.02,.03,.12),smoothstep(.0045,.002,abs(y-golf)));
        }
      } else if(vK==${K.KAARS}){k=vec3(.80,.75,.62);ao=1.4;}
      else if(vK==${K.BLAD}){k=vec3(.050,.135,.030)*(.7+.6*fijn);glans=.05;}
      else if(vK==${K.BLOEM}){
        float b=h1(floor(vE.x*8.3)+floor(vE.z*9.1)*3.+floor(vE.y*11.)*7.);
        k=b<.4?vec3(.78,.74,.66):b<.75?vec3(.74,.34,.36):vec3(.62,.12,.18);
        k*=.62+.6*texture(tRuis,vE.xz*11.+vE.y*7.).r;
      } else if(vK==${K.DEUR}){
        vec2 q=abs(vec2(p.z,p.y-1.18));
        k=vec3(.035,.13,.07)*(1.-.45*smoothstep(.014,.0,abs(max(q.x-.40,q.y-.92))))*(1.-.45*smoothstep(.01,.0,abs(p.y-1.2)-.01)*step(q.x,.4));
        glans=.14;
      } else if(vK==${K.JURK}){
        float q=pow(1.-abs(dot(n,V)),2.);
        k=uTint*(.86+.12*q);
        // kant langs de zoom
        float z=vE.y;
        if(z<.16)k*=.86+.2*step(.5,fract(atan(vE.z,vE.x)*24.+floor(z*40.)*.5));
        ao*=.72+.28*smoothstep(0.,.5,z);
        glans=.05;
      } else if(vK==${K.KOORD})k=vec3(.42,.05,.05)*(.6+.8*abs(fract(p.y*30.)-.5));
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;
export const mensVert =
  KOP +
  `
    in vec4 a_p,a_n,a_m,c_trui,c_broek,c_haar,c_huid;
    in mat4 instanceMatrix;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    uniform int uDeel;
    out vec3 vL,vN,vE;out float vA;flat out float vM;
    flat out vec4 vT,vB;flat out vec3 vHaar,vHuid;
    void main(){
      vec3 p=a_p.xyz*${AFSTAND};
      vE=p;
      // van de wijde mouw van het voetbalshirt een nauwe mouw maken
      if(uDeel==1){
        p.xz*=min(1.,mix(.070,.047,smoothstep(-.02,-.24,p.y))/max(length(p.xz),1e-4));
        p.y=min(p.y,.035+.25*max(p.y-.035,0.));
      } else if(uDeel==4)p.xz*=min(1.,mix(.092,.066,smoothstep(-.05,-.40,p.y))/max(length(p.xz),1e-4)); // geen wijde korte broek
      else if(uDeel==2&&c_trui.w>.5)p.xz*=1.+.16*smoothstep(-.20,-.04,p.y);
      mat4 m=modelMatrix*instanceMatrix;
      vec4 w=m*vec4(p,1.);
      vL=(uHuis*w).xyz;
      vN=mat3(uHuis)*(mat3(m)*a_n.xyz);
      vM=a_m.x;vA=max(a_n.w,0.);
      vT=c_trui;vB=c_broek;vHaar=c_haar.rgb;vHuid=c_huid.rgb;
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
/** n = aantal soorten stof, glsl = het licht van de zaal, met zaallicht() en uit() */
export const mensFrag = (n, glsl = GLSL) =>
  KOP +
  LICHT +
  glsl +
  `
    in vec3 vL,vN,vE;in float vA;flat in float vM;
    flat in vec4 vT,vB;flat in vec3 vHaar,vHuid;
    uniform vec4 uMa[${n}];
    uniform int uDeel;
    out vec4 o;
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL);
      int a=int(vM+.5);
      vec3 k=uMa[a].rgb;
      float huid=0.,stof=.72+.5*texture(tRuis,(vE.xy+vE.z)*9.).r;
      bool been=uDeel>2,arm=uDeel==1||uDeel==2,mouw=uDeel==1?vE.y>-.30*vT.w-.02:uDeel==2&&vT.w>.5&&vE.y>-.215;
      if(been&&(a==${stofNr('huid')}||a==${stofNr('broek')}||a==${stofNr('jas')}))k=vB.rgb*stof;
      else if(a==${stofNr('haar')})k=vHaar*(.7+.6*texture(tRuis,vE.xz*vec2(17.,5.)+vE.y*3.).r);
      else if(arm?mouw:a==${stofNr('jas')}){
        k=vT.rgb*stof;
        if(uDeel==0&&vB.w>.5&&vE.z<0.){
          // pak: wit overhemd met een das tussen de revers
          float b=.23*(vE.y-.20),x=abs(vE.x);
          if(x<b)k=x<.021?vec3(.24,.03,.04)*stof:vec3(.70,.69,.66)*(.85+.2*stof);
          else if(x<b+.035)k*=1.5;
        }
      } else if(a==${stofNr('broek')})k=vB.rgb*stof;
      else if(a==${stofNr('huid')}||arm){k=vHuid;huid=1.;}
      vec3 c=zaallicht(vL,n,V,k,mix(.02,.06,huid),mix(12.,22.,huid),(.45+.55*vA)*mix(.7,1.,smoothstep(0.,.6,vL.y)));
      o=uit(c+k*huid*vec3(.10,.03,.015));
    }
  `;
const SNIPPERVERT =
  KOP +
  `
    in vec3 position;in vec4 a_z;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    uniform float uFeest;
    out vec3 vL,vN;flat out vec3 vC;
    vec3 om(vec3 p,vec3 a,float h){return p*cos(h)+cross(a,p)*sin(h)+a*dot(a,p)*(1.-cos(h));}
    void main(){
      // elk snippertje dwarrelt in zijn eigen tempo en blijft daarna op de grond liggen
      float t=uFeest-a_z.w*2.2,val=1.25+.5*fract(a_z.w*17.),y=4.3-val*max(t,0.),g=.02+.005*fract(a_z.z*9.);
      bool ligt=y<g;
      float s=ligt?(4.3-g)/val:max(t,0.);
      vec3 as=normalize(vec3(fract(a_z.w*31.)-.5,fract(a_z.w*57.)-.5,.4)),p=position*vec3(.030,.020,1.);
      vec3 n=vec3(0.,0.,1.);
      if(ligt){p=p.xzy;n=n.xzy;}
      else{float h=s*(5.+4.*a_z.z)+a_z.w*40.;p=om(p,as,h);n=om(n,as,h);}
      p+=vec3(a_z.x+.16*sin(s*2.3+a_z.w*50.),max(y,g),a_z.y+.16*cos(s*1.9+a_z.w*31.));
      if(t<0.)p=vec3(0.,-9.,0.);
      vec4 w=modelMatrix*vec4(p,1.);
      vL=(uHuis*w).xyz;vN=mat3(uHuis)*(mat3(modelMatrix)*n);
      float b=fract(a_z.w*23.);
      vC=b<.3?vec3(.78,.76,.70):b<.55?vec3(.74,.30,.36):b<.8?vec3(.75,.52,.14):vec3(.24,.42,.62);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
const SNIPPERFRAG =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN;flat in vec3 vC;out vec4 o;
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL);
      if(dot(n,V)<0.)n=-n;
      o=uit(zaallicht(vL,n,V,vC,.05,20.,1.));
    }
  `;

const HUID = [
    [0.52, 0.29, 0.2],
    [0.46, 0.25, 0.165],
    [0.3, 0.15, 0.085],
    [0.13, 0.062, 0.036],
    [0.56, 0.33, 0.24],
  ],
  HAAR = [
    [0.05, 0.028, 0.014],
    [0.24, 0.225, 0.2],
    [0.26, 0.155, 0.06],
    [0.012, 0.01, 0.009],
    [0.16, 0.052, 0.018],
  ],
  TRUI = [
    [0.05, 0.1, 0.2],
    [0.34, 0.09, 0.1],
    [0.42, 0.36, 0.2],
    [0.09, 0.2, 0.13],
    [0.3, 0.2, 0.34],
    [0.05, 0.05, 0.058],
    [0.46, 0.44, 0.4],
    [0.1, 0.24, 0.3],
  ],
  BROEK = [
    [0.03, 0.032, 0.04],
    [0.09, 0.08, 0.065],
    [0.045, 0.055, 0.085],
  ],
  WIT = [0.72, 0.69, 0.63],
  ZWART = [0.02, 0.021, 0.026],
  BLAUW = [0.035, 0.055, 0.12],
  GRIJS = [0.13, 0.135, 0.145];
/** de bruidsparen, om de beurt: links en rechts, elk [jurk of pak, huid, haar] */
const PAREN = [
  [
    [WIT, 1, 0, 2],
    [ZWART, 0, 1, 0],
  ],
  [
    [BLAUW, 0, 2, 3],
    [WIT, 1, 3, 3],
  ],
  [
    [GRIJS, 0, 0, 1],
    [WIT, 1, 4, 4],
  ],
  [
    [[0.7, 0.6, 0.55], 1, 4, 4],
    [BLAUW, 0, 1, 0],
  ],
];

export class Raadhuisbeeld {
  /** model = speler.json, W = wat er gebeurt, uit raadhuis.js */
  constructor(M, model, W) {
    this.W = W;
    this.tijd = 0;
    this.feest = -1;
    this.oog = new T.Vector3();
    this.blik = [1.2, 0];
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
      uZonK: { value: M.U.uZon.value.clone().transformDirection(this.terug) },
      uKlok: { value: 0 },
      uPaar: { value: [new T.Vector4(), new T.Vector4()] },
      uTekent: { value: 0 },
      uFeest: { value: 0 },
    };
    const mat = (vertexShader, fragmentShader, x) =>
      new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        vertexShader,
        fragmentShader,
        uniforms: { ...M.U, ...this.eigen, ...x },
      });
    this.driehoeken = 0;
    const erbij = (vorm, m) => {
        const q = new T.Mesh(vorm, m);
        q.frustumCulled = false;
        g.add(q);
        this.driehoeken += vorm.index.count / 3;
        return q;
      },
      vast = mat(vert('', '', ''), frag, { uTint: { value: new T.Vector3(1, 1, 1) } });
    erbij(zaal().klaar(), vast);
    this.keten = erbij(keten().klaar(), vast);
    this.hamer = erbij(hamer().klaar(), vast);
    this.ring = erbij(ring().klaar(), vast);
    this.veer = erbij(veer().klaar(), vast);
    const rokVorm = rok().klaar(),
      boeketVorm = boeket().klaar();
    this.rok = [0, 1].map(() =>
      erbij(rokVorm, mat(vert('', '', ''), frag, { uTint: { value: new T.Vector3(...WIT) } })),
    );
    this.boeket = [0, 1].map(() => erbij(boeketVorm, vast));
    const uMa = { value: new Voertuig(M, model, 0).U.uMa.value.map((q) => q.clone()) };
    this.mensen = new Mensen(model, EIGEN + 1, (deel) =>
      mat(mensVert, mensFrag(uMa.value.length), { uMa, uDeel: { value: deel } }),
    );
    g.add(this.mensen.g);
    this.driehoeken += this.mensen.driehoeken;
    // vaste toeval per gast
    this.gast = GASTEN.map((s, i) => {
      const e = (q) => (((Math.sin((i + 1) * 12.9898 + q * 78.233) * 43758.5453) % 1) + 1) % 1;
      this.mensen.kleed(i, {
        trui: TRUI[(i * 3 + 1) % TRUI.length],
        mouw: 1,
        broek: BROEK[i % BROEK.length],
        pak: i % 3 === 0,
        haar: HAAR[Math.floor(e(1) * HAAR.length)],
        huid: HUID[Math.floor(e(2) * HUID.length)],
      });
      return { ...STOELEN[s], e: e(3), f: e(4) };
    });
    this.mensen.kleed(EIGEN, { trui: ZWART, mouw: 1, broek: ZWART, haar: HAAR[0], huid: HUID[0] });
    this.snippers = this.maakSnippers(mat(SNIPPERVERT, SNIPPERFRAG));
    this.kleed(0);
  }
  maakSnippers(m) {
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = new Float32Array(SNIPPERS * 4);
    for (let i = 0; i < SNIPPERS; i++)
      A.set(
        [
          2 + ((i * 0.7548776662) % 1) * 7.9,
          (((i * 0.5698402909) % 1) - 0.5) * 3.4,
          (i * 0.377) % 1,
          (i * 0.618034) % 1,
        ],
        i * 4,
      );
    g.setAttribute('a_z', new T.InstancedBufferAttribute(A, 4));
    g.instanceCount = SNIPPERS;
    const q = new T.Mesh(g, m);
    q.frustumCulled = false;
    this.g.add(q);
    this.driehoeken += SNIPPERS * 2;
    return q;
  }
  /** het volgende paar trekt andere kleren aan */
  kleed(nr) {
    this.nr = nr;
    this.paar = PAREN[nr % PAREN.length].map(([kleur, jurk, huid, haar], i) => {
      this.mensen.kleed(GASTEN.length + i, {
        trui: kleur,
        mouw: jurk ? 0.4 : 1,
        broek: kleur,
        pak: !jurk,
        haar: HAAR[haar],
        huid: HUID[huid],
      });
      this.rok[i].material.uniforms.uTint.value.set(...kleur);
      return { jurk };
    });
  }
  /** blik = waar jij staat, in maten van de zaal */
  tik(dt, blik) {
    this.tijd += dt;
    this.blik = blik;
    const { W, eigen: e, tijd: t } = this;
    if (W.nummer !== this.nr) this.kleed(W.nummer);
    e.uKlok.value = t;
    const wat = W.bezig;
    if (wat === 'hamer' && W.t < dt * 1.5) this.feest = 0;
    if (this.feest >= 0) this.feest += dt;
    // de snippers blijven liggen tot het volgende paar binnenkomt
    if (W.fase === 'komt' || !W.keten) this.feest = -1;
    this.snippers.visible = this.feest > 0.15;
    e.uFeest.value = this.feest - 0.15;
    e.uTekent.value = wat === 'akte' ? klem((W.t - 0.5) / 2.3) : W.fase === 'weg' ? 1 : 0;
    this.keten.visible = !W.keten;
    this.hetPaar(t);
    this.deGasten(t);
    this.jijzelf(t);
    const q = W.ring;
    this.ring.visible = !!q || (wat === 'ringen' && W.t > 0.5 && W.t < 3.8);
    if (q) {
      this.ring.position.set(q.l, q.h, q.r);
      if (W.zoek) {
        // hij ligt plat en glinstert
        this.ring.rotation.set(Math.PI / 2, 0, 0);
        this.ring.scale.setScalar(1.5 + 0.12 * Math.sin(t * 5));
      } else {
        this.ring.rotation.set(0, Math.atan2(-(q.naar[1] - q.van[1]), q.naar[0] - q.van[0]), -q.rol, 'YXZ');
        this.ring.scale.setScalar(1.3);
        q.h += 0.024;
      }
    }
    this.mensen.klaar();
  }
  hetPaar(t) {
    const { W, mensen: Q, eigen: e } = this,
      { bezig, t: u, paar } = W,
      midden = (paar[0].l + paar[1].l) / 2;
    paar.forEach((p, i) => {
      const nr = GASTEN.length + i,
        { jurk } = this.paar[i],
        c = Math.cos(p.h),
        s = Math.sin(p.h),
        /** punt vanuit dit lijf: naar voren, hoogte, naar rechts */
        bij = (a, h, r) => [p.l + a * c - r * s, h, p.r + a * s + r * c];
      this.rok[i].visible = this.boeket[i].visible = p.er && !!jurk;
      e.uPaar.value[i].set(p.l, p.r, p.er ? 1 : 0, 0);
      if (!p.er) return Q.weg(nr);
      const binnen = i ? 0 : 1, // de hand aan de kant van de ander
        buiten = 1 - binnen,
        hand = [null, null];
      let buig = 0,
        knik = 0,
        draai = 0;
      const lopend = W.fase === 'komt' || W.fase === 'weg';
      // hand in hand
      const vast = lopend || !bezig || bezig === 'hamer' ? 1 : bezig.startsWith('ja') ? 1 : 0;
      let hoog = 0.86;
      if (bezig === 'hamer') hoog += 0.95 * zacht((u - 1.5) / 0.5) * (1 - zacht((u - 3) / 0.4));
      const ander = paar[1 - i],
        omgekeerd = Math.cos(p.h) < 0 && !lopend;
      // draaien ze zich om naar de zaal, dan pakken ze elkaar met de andere hand
      const h = omgekeerd ? buiten : lopend && W.fase === 'weg' && Math.cos(p.h) < 0 ? buiten : binnen;
      if (vast) hand[h] = [[(p.l + ander.l) / 2 + 0.05 * c, hoog, (p.r + ander.r) / 2], vast];
      if (jurk) hand[1 - h] = [bij(0.3, 1.0, h ? -0.12 : 0.12), 1];
      if (bezig?.startsWith('ja')) {
        // wie het woord heeft knikt; de ander kijkt toe
        const wie = bezig === 'ja' ? 0 : 1;
        if (wie === i) knik = 0.22 * Math.max(0, Math.sin((u - 1.2) * 7)) * klem((u - 1.2) * 4) * klem((2.3 - u) * 4);
        else draai = 0.05 * Math.sin(t);
      } else if (bezig === 'ringen') {
        // eerst krijgt de een zijn ring, dan de ander
        const ronde = u < DUUR.ringen / 2 ? 0 : 1,
          k = (u % (DUUR.ringen / 2)) / (DUUR.ringen / 2),
          w = zacht(k * 4) * zacht((1 - k) * 5),
          geeft = ronde === i,
          m = [midden, 1.08, 0],
          v = (1 - zacht((k - 0.3) / 0.35)) * 0.09;
        // de linkerhand krijgt de ring, de rechterhand geeft
        if (geeft) {
          const plek = [m[0], m[1] + 0.03, m[2] + (i ? 1 : -1) * (0.02 + v)];
          hand[1] = [plek, w];
          this.ring.position.set(plek[0], plek[1], plek[2] - (i ? 1 : -1) * 0.07);
          this.ring.rotation.set(0, Math.PI / 2, 0);
          this.ring.scale.setScalar(0.9);
        } else hand[0] = [[m[0], m[1], m[2] + (i ? 1 : -1) * 0.05], w];
        knik = 0.3 * w;
      } else if (bezig === 'hamer') {
        const k = zacht(u / 0.5) * (1 - zacht((u - 1) / 0.4));
        buig = 0.13 * k;
      } else if (bezig === 'akte') {
        const beurt = u < DUUR.akte / 2 ? 0 : 1,
          k = (u % (DUUR.akte / 2)) / (DUUR.akte / 2);
        if (beurt === i) {
          const w = zacht(k * 5) * zacht((1 - k) * 5),
            // de pen gaat over het papier
            punt = [
              BOEK[0] - 0.075 + 0.012 * Math.sin(k * 44),
              TAFELHOOG + 0.04,
              BOEK[1] + (i ? 0.13 : -0.13) + (k - 0.5) * 0.13,
            ];
          hand[1] = [[punt[0] - 0.07, punt[1] + 0.07, punt[2] + 0.04], w];
          buig = 0.5 * w;
          knik = 0.35 * w;
          this.pen = w > 0.3 ? punt : null;
        } else draai = (i ? -1 : 1) * -0.5;
      } else if (W.zoek || bezig === 'valt') {
        // samen de ring nakijken
        const q = W.ring,
          naar = Math.atan2(q.r - p.r, q.l - p.l) - p.h;
        draai = -Math.atan2(Math.sin(naar), Math.cos(naar)) * zacht(W.zoek ? 1 : u * 2);
        knik = 0.25;
      }
      const fase = p.stap;
      Q.zet(nr, { l: p.l, r: p.r, h: p.h, stap: fase + i * 0.4, loopt: p.loopt, buig, knik, draai, hand });
      if (jurk) {
        const r = this.rok[i];
        r.position.set(p.l, 0.012 * p.loopt * Math.abs(Math.sin(fase)), p.r);
        r.rotation.set(0, -p.h - Math.PI / 2 + 0.05 * p.loopt * Math.sin(fase), 0);
        const b = Q.handVan(1 - h);
        this.boeket[i].position.copy(b);
        this.boeket[i].rotation.set(0.15, i, 0.1);
      }
    });
    // de pen ligt naast het boek tot iemand tekent
    const pen = bezig === 'akte' && this.pen;
    if (pen) this.veer.position.set(...pen);
    else this.veer.position.set(BOEK[0] + 0.05, TAFELHOOG + 0.006, BOEK[1] - 0.38);
    this.veer.rotation.set(0, pen ? 0.8 : 1.3, pen ? 0 : -1.36);
    if (bezig !== 'akte') this.pen = null;
  }
  deGasten(t) {
    const { W, mensen: Q } = this,
      { paar, bezig, t: u, fase } = W,
      klapt = bezig === 'hamer' ? zacht((u - 0.7) * 2) : fase === 'weg' ? 1 : 0,
      loopt = fase === 'komt' || fase === 'weg',
      hier = paar[0].er,
      ring = W.ring && (W.zoek || u > 0.5) ? W.ring : null;
    this.kijk ||= this.gast.map(() => 0);
    this.gast.forEach((p, i) => {
      // kijken naar het paar, naar de ring, of af en toe naar jou
      const doel = ring
          ? [ring.l, ring.r]
          : hier && (loopt || bezig)
            ? [(paar[0].l + paar[1].l) / 2, 0]
            : Math.sin(t * 0.31 + p.e * 40) > 0.1
              ? this.blik
              : [10, 0],
        wil = klem(-Math.atan2(doel[1] - p.r, doel[0] - p.l), -1.05, 1.05);
      this.kijk[i] += (wil - this.kijk[i]) * 0.06;
      const s = t * (8.5 + 2 * p.f) + p.e * 20,
        dicht = 0.03 + 0.075 * Math.abs(Math.sin(s)),
        k = klapt * klem(p.e * 0.6 + 0.7);
      const hand = [-1, 1].map((z) => {
        const schoot = [p.l + 0.33, 0.62, p.r + z * 0.13],
          klap = [p.l + 0.33, 1.02 + 0.03 * p.f, p.r + z * dicht];
        return [schoot.map((q, j) => q + (klap[j] - q) * k), 1];
      });
      Q.zet(i, {
        l: p.l - 0.05,
        r: p.r,
        h: 0,
        zit: 1,
        draai: this.kijk[i],
        knik: 0.03 * Math.sin(t * 0.8 + p.e * 30),
        buig: 0.02 * Math.sin(t * 1.3 + p.f * 20) + 0.05 * p.e,
        hand,
      });
    });
  }
  /** de hamer op tafel, en jouw arm als je slaat */
  jijzelf() {
    const { W, mensen: Q, hamer: h } = this,
      s = W.sla,
      [bl, br] = BLOK,
      y = TAFELHOOG + 0.036 + 0.042;
    // omhoog, klap, en terug
    const pak = zacht(s / 0.12) * (1 - zacht((s - 0.75) / 0.3)),
      op = s < 0.28 ? zacht(s / 0.26) : s < 0.36 ? 1 - ((s - 0.28) / 0.08) ** 2 : 0;
    h.position.set(bl, y + 0.24 * op, br);
    h.rotation.set(0, -0.35, 0.75 * op, 'YXZ');
    if (s > 1.05) {
      // hij ligt weer naast het blok
      h.position.set(bl + 0.02, TAFELHOOG + 0.036, br - 0.2);
      h.rotation.set(Math.PI / 2, 0, 0);
      return Q.weg(EIGEN);
    }
    const c = Math.cos(0.35),
      e = Math.sin(0.35),
      hand = [bl + 0.23 * c, y + 0.24 * op + 0.17 * op, br + 0.23 * e],
      laag = 0.5 * (1 - pak);
    Q.eigen(
      EIGEN,
      [hand[0] + laag * 0.5, hand[1] - laag, hand[2]],
      [Math.max(hand[0] + 0.12, this.blik[0] - 0.12), 1.12 - laag, this.blik[1] + 0.34],
    );
  }
  /** vlak voor het tekenen: waar is het oog, in maten van de zaal */
  bij(p) {
    this.oog.copy(p).applyMatrix4(this.terug);
    this.g.updateMatrixWorld(true);
  }
}
