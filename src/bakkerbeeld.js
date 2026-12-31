// De bakkerij in beeld: daglicht door de pui, warme lampen, brood dat bruin wordt in de oven, en de klant. De vormen staan in
// bakkervorm.js, de mensen in raadhuismens.js, wat er gebeurt in bakker.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { DEUR, KNEED, MEUBELS, PLAAT, VAK, VOL, WAND, ZAAL } from './bakker.js';
import {
  bakplaat,
  BANKHOOG,
  BUIZEN,
  deeg,
  gebakken,
  glas,
  haak,
  JOUW,
  K,
  KOM,
  LAMPEN,
  PLANKEN,
  PUI,
  REKHOOG,
  tas,
  zaal,
  ZIJRAAM,
} from './bakkervorm.js';
import { KOP, LICHT } from './glsl.js';
import { mensFrag, mensVert } from './raadhuisbeeld.js';
import { Mensen } from './raadhuismens.js';
import { t } from './taal.js';
import { Voertuig } from './voertuig.js';

const f = (q) => (q < 0 ? `(${q.toFixed(3)})` : q.toFixed(3)),
  { diep: D, half: H, hoog: Y, deur: DB, deurhoog: DH } = ZAAL,
  W = WAND.l + WAND.dik / 2,
  klem = (q, a = 0, b = 1) => Math.max(a, Math.min(b, q)),
  zacht = (q) => {
    const k = klem(q);
    return k * k * (3 - 2 * k);
  },
  toeval = (i, q = 0) => {
    const s = Math.sin((i + 1) * 12.9898 + q * 78.233) * 43758.5453;
    return s - Math.floor(s);
  },
  [o0, o1, o2, o3] = MEUBELS.oven,
  OVENMIDDEN = [(o0 + o1) / 2 - 0.05, (o2 + 0.12 + o3 - 0.42) / 2],
  BANKMIDDEN = [6.8, (MEUBELS.bank[2] + MEUBELS.bank[3]) / 2 - 0.05],
  LOSSE = 160; // zoveel broden, bolletjes of croissants kunnen er tegelijk liggen

const GLSL = `
  uniform mat4 uHuis;
  uniform vec3 uOogK,uZonK;
  uniform float uKlok,uGloed;
  uniform vec4 uVolk;
  float vak(vec2 p,vec4 v,float w){
    vec2 q=abs(p-vec2(v.x+v.y,v.z+v.w)*.5)-vec2(v.y-v.x,v.w-v.z)*.5;
    return 1.-smoothstep(-w*.6,w,length(max(q,0.))+min(max(q.x,q.y),0.));
  }
  float dag(){return uDaglicht.x*(1.-.55*uRegen);}
  // de zon door de pui, en door het raam opzij
  float zonin(vec3 p){
    float a=0.;
    if(p.x<${f(W)}&&uZonK.x<-.02){
      vec3 e=p-uZonK*(p.x/uZonK.x);
      float z=abs(e.z),w=.004+.012*p.x;
      float d=min(min(z-${f(PUI[2])},${f(H - 0.1)}-z),min(e.y-${f(PUI[0])},${f(PUI[1])}-e.y));
      d=max(d,min(${f(DB - 0.12)}-z,min(e.y-.42,${f(DH - 0.14)}-e.y)));
      // de luifel houdt hoge zon tegen
      a=smoothstep(-w,w,d)*smoothstep(.0,.25,2.75-(e.y+1.1*uZonK.y/-uZonK.x));
    } else if(p.x>${f(W)}&&uZonK.z>.02){
      vec3 e=p+uZonK*((${f(H)}-p.z)/uZonK.z);
      float d=min(min(e.x-${f(ZIJRAAM[0])},${f(ZIJRAAM[1])}-e.x),min(e.y-${f(ZIJRAAM[2])},${f(ZIJRAAM[3])}-e.y));
      a=smoothstep(-.02,.02,min(d,abs(e.x-${f((ZIJRAAM[0] + ZIJRAAM[1]) / 2)})-.03));
    }
    return a*uDaglicht.x*(1.-uRegen);
  }
  vec3 zaallicht(vec3 p,vec3 n,vec3 V,vec3 k,float glans,float ruw,float ao){
    vec3 R=reflect(-V,n),L,S=vec3(0.),an=abs(n);
    bool voor=p.x<${f(W)};
    float dl=dag();
    L=mix(vec3(.24,.19,.14),vec3(.27,.255,.235),n.y*.5+.5)*(.75+.35*dl);
    if(voor){
      ${LAMPEN.map(
        ([a, b, c]) => `{
        vec3 d=vec3(${f(a)},${f(b)},${f(c)})-p;float q=dot(d,d)+.10;d/=sqrt(q);
        // de kap laat het licht naar beneden schijnen
        vec3 e=vec3(2.2,1.48,.82)/(q+.35)*(.22+.78*smoothstep(-.15,.45,d.y));
        L+=e*max(dot(n,d)*.8+.2,0.);S+=e*pow(max(dot(R,d),0.),ruw)*.9;
      }`,
      ).join('\n      ')}
      vec3 d=vec3(-.15,1.55,clamp(p.z+R.z*.3,-2.2,2.2))-p;
      float q=dot(d,d)+.7;d/=sqrt(q);
      vec3 e=vec3(4.6,4.95,5.4)*dl/(q*.45+sqrt(q)*.8)*max(-d.x*.85+.15,0.);
      L+=e*max(dot(n,d)*.72+.28,0.);S+=e*pow(max(dot(R,d),0.),ruw*.3)*1.2;
    } else {
      ${BUIZEN.map(
        ([a, b, c]) => `{
        vec3 d=vec3(clamp(p.x,${f(a - 0.55)},${f(a + 0.55)}),${f(b)},${f(c)})-p;float q=dot(d,d)+.12;d/=sqrt(q);
        vec3 e=vec3(2.75,2.62,2.35)/(q*.6+sqrt(q)*.5);
        L+=e*max(dot(n,d)*.78+.22,0.);S+=e*pow(max(dot(R,d),0.),ruw*.6)*.9;
      }`,
      ).join('\n      ')}
      vec3 d=vec3(clamp(p.x,6.1,7.5),1.8,${f(H + 0.1)})-p;
      float q=dot(d,d)+.5;d/=sqrt(q);
      vec3 e=vec3(2.6,2.8,3.05)*dl/(q*.5+sqrt(q)*.7)*max(d.z,0.);
      L+=e*max(dot(n,d)*.72+.28,0.);S+=e*pow(max(dot(R,d),0.),ruw*.3);
      // de gloed van de oven
      d=vec3(${f(o0 - 0.05)},1.57,${f(OVENMIDDEN[1])})-p;
      q=dot(d,d)+.2;d/=sqrt(q);
      if(p.x<${f(o0)})L+=vec3(1.5,.62,.17)*(.35+.65*uGloed)/q*max(d.x+.1,0.)*max(dot(n,d)*.8+.2,0.);
    }
    // donkerder in hoeken, onder meubels en onder mensen
    vec3 e=vec3(min(min(p.x+.1,${f(D)}-p.x),abs(p.x-${f(W)})-.05),min(p.y,${f(Y)}-p.y),${f(H)}-abs(p.z));
    if(p.z>${f(WAND.gat[0])}&&p.z<${f(WAND.gat[1])}&&p.y<${f(WAND.hoog)})e.x=1.;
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
/** de plaat met tekst: krijtbord links, rechts drie prijskaartjes en het scherm van de kassa */
const DOEK = [1024, 512],
  VLAKKEN = { bord: [0, 0, 640, 512], kaart: [640, 0, 384, 88], scherm: [640, 264, 384, 248] },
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
    // buiten: klinkers, de weg, een haag en huizen aan de overkant
    vec3 buiten(vec3 d){
      vec3 w=normalize(transpose(mat3(uHuis))*d);
      vec3 c=hem(lucht(normalize(vec3(w.x,max(w.y,.02),w.z)),1.));
      float dl=.05+.95*uDaglicht.x;
      bool opzij=vL.x>4.;
      // hoe ver je kijkt, dwars op het raam, en hoe ver opzij
      float af=opzij?d.z:-d.x,s0=opzij?uOogK.x:uOogK.z,s1=opzij?d.x:d.z,u0=opzij?${f(H)}-uOogK.z:uOogK.x;
      af=max(af,.001);
      float muur=opzij?11.:23.,tt=(muur+u0)/af;
      vec2 g=vec2(s0+s1*tt,uOogK.y+d.y*tt);
      float nr=floor(g.x/11.),r=fract(sin(nr*12.9+3.)*43.7),x=abs(fract(g.x/11.)-.5)*11.,nok=2.9+max(0.,4.3-x)*(.75+.2*r);
      if(x<4.3&&g.y<nok){
        vec3 k=g.y>2.9?mix(vec3(.17,.065,.04),vec3(.07,.07,.075),step(.5,r))*(.8+.3*step(.5,fract(g.y*4.))):mix(vec3(.30,.13,.08),vec3(.50,.46,.38),step(.72,r))*(.8+.4*texture(tRuis,g*.7).r);
        vec2 q=abs(vec2(abs(x-2.1),g.y-1.5));
        if(q.x<.75&&q.y<.62)k=q.x>.68||q.y>.55||q.x<.03?vec3(.7):mix(vec3(.09,.12,.15),vec3(1.1,.72,.32),uDaglicht.z);
        c=afwerking(k*dl*.85);
      }
      float boom=texture(tRuis,g*.045+vec2(.2,.6)).r*3.6+texture(tRuis,g*.4).r*.5;
      if(g.y<boom+.35)c=afwerking(vec3(.055,.088,.026)*(.30+1.0*texture(tRuis,g*.9).r+.5*texture(tRuis,g*3.1).r)*dl);
      if(d.y<0.){
        float t=-uOogK.y/d.y,v=af*t-u0;
        if(v<muur-.5){
          vec2 e=vec2(s0+s1*t,v);
          float weg=opzij?smoothstep(1.9,2.1,v)*smoothstep(7.6,7.4,v):smoothstep(9.4,9.6,v)*smoothstep(16.6,16.4,v),q=texture(tRuis,e*.35).r;
          vec2 b=e*vec2(4.,8.);
          vec3 k=mix(vec3(.36,.33,.31)*(1.-.30*max(naad(b.x+.5*floor(b.y),.03),naad(b.y,.05))),vec3(.19,.19,.20),weg)*(.75+.45*q);
          if(v>muur-4.)k=vec3(.09,.15,.04)*(.7+.6*q);
          c=afwerking(k*(dl*.65+uDaglicht.x*.75*(1.-uRegen)*(opzij?1.:step(3.,v))));
        }
      }
      return c;
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=texture(tRuis,m*.21).r,fijn=texture(tRuis,m*2.3).r;
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LAMP}){licht(p.x<${f(W)}?vec3(5.2,3.9,2.3):vec3(3.4,3.35,3.1));return;}
      if(vK==${K.GLOED}){licht(mix(vec3(.9,.12,.02),vec3(3.2,.75,.12),uGloed));return;}
      if(vK==${K.KNOPLICHT}){
        vec2 q=vec2((p.z-${f(o3 - 0.32)})/.22,(p.y-${f(JOUW + 0.24)})/.12);
        licht(q.y>.25&&q.y<.75&&q.x>.1&&q.x<.1+.8*min(uGloed,1.)?mix(vec3(.9,.35,.03),vec3(.1,1.1,.2),step(.8,uGloed)):vec3(.02,.03,.03));
        return;
      }
      if(vK==${K.SCHERM}){
        licht(tekst(${uv(VLAKKEN.scherm, '(1.10-p.z)/.30', '(p.y-1.12)/.22')})*1.7+.01);
        return;
      }
      if(vK==${K.VLOER}){
        if(p.x<${f(W)}){
          // winkel: kleine tegels in zwart en crème
          vec2 u=p.xz/.20,c=floor(u);
          float w=mod(c.x+c.y,2.);
          k=mix(vec3(.60,.55,.45),vec3(.055,.075,.065),w)*(.86+.2*texture(tRuis,c*.37).r+.1*fijn);
          k*=1.-.4*max(naad(u.x,.02),naad(u.y,.02));
          if(p.x<.0)k=vec3(.16,.13,.10)*(.7+.6*fijn);
        } else {
          // bakkerij: rode plavuizen, met meel bij de werkbank
          vec2 u=p.xz/.16;
          k=vec3(.27,.105,.062)*(.75+.5*texture(tRuis,floor(u)*.37).r)*(1.-.4*max(naad(u.x,.03),naad(u.y,.03)));
          float meel=vak(p.xz,vec4(5.9,7.7,1.35,2.5),.5)*smoothstep(.42,.75,texture(tRuis,p.xz*1.7).r+.15*fijn);
          k=mix(k,vec3(.66,.63,.57),meel*.55);
        }
        glans=.05;ruw=50.;
      } else if(vK==${K.MUUR}){
        if(p.x>${f(W)}){
          // witte tegels tot aan het plafond
          vec2 u=vec2(an.x>.6?p.z:p.x,p.y)/vec2(.15,.15);
          k=vec3(.68,.69,.67)*(.93+.1*texture(tRuis,floor(u)*.31).r);
          k*=1.-.30*max(naad(u.x,.025),naad(u.y,.025));
          glans=.07;ruw=60.;
        } else {
          k=vec3(.62,.52,.36)*(.92+.12*vuil);
          float s=an.x>.6?p.z:p.x;
          // onderaan groene houten delen, met een richel erop
          if(p.y<1.02){k=vec3(.085,.165,.125)*(.9+.2*vuil)*(1.-.45*naad(s/.11,.05));glans=.05;}
          if(abs(p.y-1.04)<.025){k=vec3(.60,.58,.52);glans=.05;}
        }
      } else if(vK==${K.PLAFOND})k=vec3(.68,.665,.62)*(p.x<${f(W)}?1.-.18*naad(p.z/.14,.04):1.);
      else if(vK==${K.EIKEN}){
        vec2 u=an.y>.6?p.xz:an.x>.6?p.zy:p.xy;
        if(an.y>.6&&p.y<1.2||p.x>4.&&p.x<4.4)u=p.zx;
        float q=texture(tRuis,vec2(u.x*.12,u.y*2.6)).r,r=texture(tRuis,vec2(u.x*.4,u.y*8.)+.3).r;
        k=vec3(.33,.185,.085)*(.62+.45*q+.30*r);
        glans=.07;ruw=36.;
      } else if(vK==${K.GROEN}){k=vec3(.055,.135,.098)*(.92+.14*vuil);glans=.06;ruw=40.;}
      else if(vK==${K.WIT}){k=vec3(.68,.67,.63)*(.93+.1*vuil);glans=.05;}
      else if(vK==${K.STAAL}||vK==${K.MESSING}){
        vec3 R=reflect(-V,n);
        float b=texture(tRuis,vec2((p.x+p.z)*.6,p.y*7.)).r,op=smoothstep(-.25,.55,R.y+.12*(b-.5));
        k=vK==${K.STAAL}?mix(vec3(.15,.145,.135),vec3(.52,.525,.52),op)*(.86+.2*b):mix(vec3(.20,.11,.03),vec3(.80,.55,.21),op);
        glans=.32;ruw=46.;
      } else if(vK==${K.ZWART}){k=vec3(.022)*(.8+.4*fijn);glans=.05;ruw=40.;}
      else if(vK==${K.PLAAT}){k=vec3(.085,.080,.075)*(.75+.5*fijn);glans=.12;ruw=26.;}
      else if(vK==${K.STEENOVEN}){
        // van binnen gloeit de oven mee
        k=vec3(.20,.155,.12)*(.7+.5*fijn);
        float mid=step(${f(JOUW - 0.03)},p.y)*step(p.y,${f(JOUW + 0.31)});
        vec3 c=k*(vec3(2.1,.80,.24)*(.5+.8*mid*uGloed)+.12);
        o=uit(c*(.7+.6*smoothstep(${f(o0)},${f(o1)},p.x)));
        return;
      } else if(vK==${K.MEEL}){
        float q=texture(tRuis,p.xz*2.1).r+.35*texture(tRuis,p.xz*7.).r;
        vec2 r=abs(p.xz-vec2(${BANKMIDDEN.map(f)}))/vec2(.62,.30);
        if(q<.42+.42*pow(max(r.x,r.y),3.))discard;
        k=vec3(.78,.75,.69);
      } else if(vK==${K.ZAK}){k=p.y>.8?vec3(.80,.77,.71):vec3(.52,.42,.29)*(.8+.35*texture(tRuis,m*8.).r);if(an.y<.8&&p.y<.7&&abs(fract(p.x*1.85+.07)-.5)<.12)k*=vec3(.45,.5,.62);}
      else if(vK==${K.RIET}){
        float s=an.x>.6?p.z:p.x,a=step(.5,fract(s*17.+.5*floor(p.y*42.)));
        k=vec3(.40,.235,.10)*(.55+.45*a+.3*fijn)*(.75+.25*smoothstep(.0,.3,abs(fract(p.y*42.)-.5)*2.));
      } else if(vK==${K.BORD}){
        k=tekst(${uv(VLAKKEN.bord, '(p.x-1.05)', '(p.y-1.35)/.8')})*(.85+.3*fijn);
      } else if(vK==${K.KAART}){
        float r=floor((p.z+2.6)/1.15);
        vec2 u=vec2((p.z-(-1.93+r*1.15)+.2)/.4,(p.y-1.78)/.22);
        k=tekst(${uv(VLAKKEN.kaart, 'u.x', 'u.y')}-vec2(0.,r*${f(VLAKKEN.kaart[3] / DOEK[1])}));
      } else if(vK==${K.DEEG}){k=vec3(.77,.66,.47)*(.9+.14*texture(tRuis,vE.xz*2.+vE.y).r);glans=.03;ruw=14.;ao*=.7+.3*smoothstep(-.4,.2,vE.y);}
      else if(vK==${K.ROOM}){k=vec3(.80,.755,.66);glans=.05;}
      else if(vK==${K.GLAZUUR}){k=vec3(.76,.27,.36);glans=.12;ruw=70.;}
      else if(vK==${K.TAART})k=mix(vec3(.50,.27,.095),vec3(.62,.38,.16),texture(tRuis,p.xz*7.).r);
      else if(vK==${K.FRUIT}){k=vec3(.56,.020,.028);glans=.10;ruw=60.;}
      else if(vK==${K.CHOCO}){k=vec3(.060,.026,.014);glans=.16;ruw=60.;}
      else if(vK==${K.TASPAPIER})k=vec3(.47,.325,.19)*(.86+.2*fijn);
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;
// brood, bolletjes en croissants: de kleur komt van hoe gaar het is
const BROODVERT =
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
const BROODFRAG =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;flat in vec2 vZ;
    uniform int uSoort;
    out vec4 o;
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL);
      if(dot(n,V)<0.)n=-n;
      float g=vZ.x,a=texture(tRuis,vE.xz*6.+vZ.y).r,b=texture(tRuis,vE.xz*23.+vE.y*17.+vZ.y).r,boven,open=0.;
      vec3 q=vE;
      if(uSoort==0){
        boven=smoothstep(.02,.085,q.y);
        // drie schuine sneden, waar de korst open is gebarsten
        float s=fract((q.x+q.z*.45)/.062+.5)-.5;
        open=smoothstep(.17,.10,abs(s+.05*(b-.5)))*smoothstep(.066,.085,q.y)*step(abs(q.x+q.z*.45),.085);
      } else if(uSoort==1){
        boven=smoothstep(.008,.045,q.y);
        open=.6*smoothstep(.005,.002,min(abs(q.x),abs(q.z))-.0015)*smoothstep(.045,.055,q.y);
      } else {
        float h=(atan(q.z,q.x+.03)/3.3+.5)*7.;
        boven=.35+.65*pow(abs(sin(h*3.14159)),.8);
        boven*=smoothstep(.0,.035,q.y);
      }
      float bruin=g*(.62+.42*boven)+(a-.5)*.22-open*.42;
      vec3 k=mix(vec3(.80,.69,.49),vec3(.74,.47,.19),smoothstep(.15,.62,bruin));
      k=mix(k,vec3(.47,.205,.060),smoothstep(.55,1.05,bruin));
      k=mix(k,vec3(.105,.045,.022),smoothstep(1.1,1.65,bruin));
      k=mix(k,vec3(.016),smoothstep(1.65,2.1,bruin));
      k*=.86+.26*b;
      if(uSoort==0)k=mix(k,vec3(.80,.74,.64),.42*smoothstep(.60,.80,a)*boven*(1.-open)*smoothstep(1.8,1.,g)); // meel
      float glans=uSoort==0?.025:.075*smoothstep(.4,1.,g);
      o=uit(zaallicht(vL,n,V,k,glans,24.,.55+.45*smoothstep(.0,.05,q.y)));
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
      vec3 c=mix(vec3(.40,.34,.26),vec3(.85,.9,.95)*dag(),smoothstep(.2,-.6,R.x));
      if(vK==1){o=vec4(afwerking(vec3(.05,.035,.025)+c*r),.22+.6*r);return;}
      o=vec4(afwerking(c+s*vec3(6.,4.6,2.8)),clamp(r*.75+s,.03,.9));
    }
  `;
export const DAMPVERT =
  KOP +
  `
    in vec3 position;in vec4 a_z;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
    uniform vec4 uDamp;uniform float uKlok;
    out vec2 vU;out float vA;
    void main(){
      float t=fract(uKlok*(.28+.12*a_z.w)+a_z.w*7.);
      vec3 c=uDamp.xyz+vec3(a_z.x*.17+.05*sin(t*5.+a_z.w*30.),t*.62,a_z.y*.24+.05*sin(t*4.+a_z.w*50.));
      vU=position.xy;vA=uDamp.w*smoothstep(0.,.2,t)*smoothstep(1.,.35,t);
      vec4 w=viewMatrix*(modelMatrix*vec4(c,1.));
      w.xy+=position.xy*(.05+.13*t);
      gl_Position=projectionMatrix*w;
    }
  `;
export const DAMPFRAG =
  KOP +
  LICHT +
  `
    in vec2 vU;in float vA;uniform vec3 uDampkleur;out vec4 o;
    void main(){
      float d=1.-length(vU),q=texture(tRuis,vU*.22+vA).r;
      o=vec4(uDampkleur,max(d,0.)*vA*(.35+.9*q)*.30);
    }
  `;

export const HUID = [
  [0.52, 0.29, 0.2],
  [0.46, 0.25, 0.165],
  [0.13, 0.062, 0.036],
  [0.3, 0.15, 0.085],
  [0.56, 0.33, 0.24],
];
export const HAAR = [
  [0.05, 0.028, 0.014],
  [0.26, 0.155, 0.06],
  [0.012, 0.01, 0.009],
  [0.36, 0.34, 0.31],
  [0.16, 0.052, 0.018],
];
export const TRUI = [
  [0.05, 0.12, 0.26],
  [0.4, 0.07, 0.06],
  [0.46, 0.33, 0.1],
  [0.09, 0.22, 0.14],
  [0.42, 0.4, 0.36],
  [0.28, 0.16, 0.32],
  [0.06, 0.06, 0.07],
];
export const BROEK = [
  [0.03, 0.045, 0.085],
  [0.1, 0.085, 0.065],
  [0.03, 0.031, 0.036],
];
export const NAAM = [() => t('Brood'), () => t('Bolletjes'), () => t('Croissants')];

/** wolkjes damp om te herhalen; waar en hoe veel staat in uDamp */
export function dampvorm() {
  const d = new T.InstancedBufferGeometry();
  d.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  d.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new Float32Array(26 * 4);
  for (let i = 0; i < 26; i++) A.set([toeval(i, 1) * 2 - 1, toeval(i, 2) * 2 - 1, 0, toeval(i, 3)], i * 4);
  d.setAttribute('a_z', new T.InstancedBufferAttribute(A, 4));
  d.instanceCount = 26;
  return d;
}

export class Bakkerbeeld {
  /** model = speler.json, W = wat er gebeurt, uit bakker.js, S = de speler: { kijk } */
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
      uGloed: { value: 0 },
      uVolk: { value: new T.Vector4() },
      uPlaat: { value: this.plaat },
      uDamp: { value: new T.Vector4() },
      uDampkleur: { value: new T.Vector3(1, 1, 1) },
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
    const plaatvorm = bakplaat().klaar(),
      deegvorm = deeg().klaar(),
      tasvorm = tas().klaar();
    this.blad = [0, 1, 2].map(() => erbij(plaatvorm, vast)); // bank, oven, hand
    this.homp = [0, 1, 2].map(() => erbij(deegvorm, vast)); // kom, bank, hand
    this.haak = erbij(haak().klaar(), vast);
    this.haak.position.set(...KOM);
    this.tas = erbij(tasvorm, vast);
    this.brood = [0, 1, 2].map((soort) => {
      const vorm = gebakken(soort).klaar();
      vorm.setAttribute('a_z', new T.InstancedBufferAttribute(new Float32Array(LOSSE * 2), 2));
      const q = erbij(
        vorm,
        mat(BROODVERT, BROODFRAG, { uSoort: { value: soort } }),
        (v, m) => new T.InstancedMesh(v, m, LOSSE),
        LOSSE / 2,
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
    const los = { transparent: true, depthWrite: false };
    erbij(glas().klaar(), mat(vert, GLASFRAG, {}, los)).renderOrder = 2;
    this.damp = erbij(dampvorm(), mat(DAMPVERT, DAMPFRAG, {}, los));
    this.damp.renderOrder = 3;
    this.maakVast();
  }
  maakPlaat() {
    const c = (this.doek = document.createElement('canvas'));
    [c.width, c.height] = DOEK;
    const p = new T.CanvasTexture(c);
    p.anisotropy = 4;
    this.schrijf(p);
    return p;
  }
  /** krijtbord en prijskaartjes, en op de kassa wat de klant wil */
  schrijf(p = this.plaat) {
    const { W } = this,
      x = this.doek.getContext('2d'),
      zet = (tekst, a, b, maat, kleur, breed = 999, dik = 600) => {
        x.fillStyle = kleur;
        x.font = `${dik} ${maat}px Georgia, serif`;
        x.fillText(tekst, a, b, breed);
      };
    x.textBaseline = 'alphabetic';
    x.fillStyle = '#2b3330';
    x.fillRect(0, 0, 640, 512);
    x.textAlign = 'center';
    zet(t('Vandaag vers'), 320, 88, 66, '#f1ead8', 580);
    x.strokeStyle = '#d9a441';
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(130, 118);
    x.quadraticCurveTo(320, 142, 510, 118);
    x.stroke();
    NAAM.forEach((n, i) => {
      zet(n(), 320, 218 + i * 80, 54, i % 2 ? '#e9c46a' : '#f1ead8', 560, 400);
    });
    x.textAlign = 'center';
    zet(t('Warm uit de oven'), 320, 468, 38, '#b9c9bd', 560, 400);
    NAAM.forEach((n, i) => {
      x.fillStyle = '#f6efdf';
      x.fillRect(640, i * 88, 384, 88);
      zet(n(), 832, i * 88 + 60, 46, '#2f3b33', 350);
    });
    x.fillStyle = '#0f1a1c';
    x.fillRect(640, 264, 384, 248);
    const nog = W?.nog;
    if (nog) {
      const rij = nog.flatMap((q, i) => (W.klant.lijst[i] ? [[i, q]] : []));
      rij.forEach(([i, q], j) => {
        const y = 264 + 78 + j * 72;
        x.textAlign = 'left';
        zet(NAAM[i](), 664, y, 40, q ? '#ffffff' : '#5f7a70', 270, 400);
        x.textAlign = 'right';
        zet(q ? `${q}×` : '✓', 1000, y, 44, q ? '#ffd166' : '#6fd08c', 80);
      });
    }
    p.needsUpdate = true;
  }
  /** brood dat er altijd ligt: in de etalage en op het rek */
  maakVast() {
    this.vast = [[], [], []];
    const leg = (s, x, y, z, h, k = 0) => this.vast[s].push([x, y, z, h, k, 0.92 + 0.22 * toeval(x * 97 + z * 31)]);
    [MEUBELS.etalage1, MEUBELS.etalage2].forEach(([, , c, d], j) => {
      for (let i = 0; i < 3; i++) {
        const z = c + ((d - c) * (i + 0.5)) / 3,
          s = (i + j * 2) % 3;
        if (s === 0) {
          for (const q of [-0.13, 0, 0.13]) leg(0, 0.25, 0.525, z + q, toeval(z + q) * 0.2);
          for (const q of [-0.065, 0.065]) leg(0, 0.25, 0.615, z + q, toeval(z - q) * 0.3, 0.05);
        } else
          for (let q = 0; q < 14; q++) {
            const laag = q > 8 ? 1 : 0,
              m = laag ? q - 9 : q;
            leg(
              s,
              0.25 + ((m % 3) - 1) * 0.105 * (laag ? 0.6 : 1),
              0.525 + laag * 0.045,
              z + (laag ? (m > 2 ? 0.07 : -0.07) : (Math.floor(m / 3) - 1) * 0.15),
              toeval(q + z) * 6,
              laag * 0.2,
            );
          }
      }
    });
    const [r0, r1, s0, s1] = MEUBELS.rek;
    REKHOOG.forEach((y, i) => {
      for (let q = 0; q < 6; q++)
        leg(
          i % 3,
          (r0 + r1) / 2 + ((q % 2) - 0.5) * 0.26,
          y + 0.002,
          (s0 + s1) / 2 + (Math.floor(q / 2) - 1) * 0.19,
          0.1 * toeval(q + i),
        );
    });
  }
  /** waar brood i op de plank van soort s ligt */
  opPlank(s, i) {
    const per = VOL / 3,
      laag = Math.floor(i / per),
      z = VAK[s] - 0.43 + ((i % per) + 0.5) * (0.86 / per);
    return [
      (s ? 4.15 : 4.22) + 0.03 * (toeval(i, s) - 0.5),
      PLANKEN[2 - laag] + 0.002,
      z,
      (s === 2 ? 0.2 : 0) + 0.24 * (toeval(i, s + 3) - 0.5),
      s ? 0 : 0.03,
    ];
  }
  /** blik = waar jij staat, in maten van de bakkerij */
  tik(dt, blik) {
    this.tijd += dt;
    const { W, eigen: e, tijd: tt } = this,
      { hand, bank, oven, kneder, klant } = W,
      [a, b] = DEUR.u,
      sleutel = JSON.stringify(W.nog);
    if (sleutel !== this.was) {
      this.was = sleutel;
      this.schrijf();
    }
    e.uKlok.value = tt;
    e.uGloed.value = klem(W.g, 0, 1.6);
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    const lijst = this.vast.map((q) => [...q]),
      /** zes op een plaat; g = hoe gaar, n = hoeveel */
      opPlaat = ([x, y, z], h, s, n, g) => {
        const c = Math.cos(h),
          d = Math.sin(h);
        for (let i = 0; i < n; i++) {
          const u = ((i % 2) - 0.5) * 0.2 * (s ? 0.95 : 1.05),
            w = (Math.floor(i / 2) - 1) * 0.185;
          lijst[s].push([x + u * c - w * d, y + 0.009, z + u * d + w * c, -h, 0, g, 0.74 + 0.26 * zacht(g * 1.6)]);
        }
      };
    W.voorraad.forEach((n, s) => {
      for (let i = 0; i < Math.min(n, VOL); i++) {
        const [x, y, z, h, k] = this.opPlank(s, i),
          g = W.gaar[s] * (0.93 + 0.14 * toeval(i, 9));
        lijst[s].push([x, y, z, h, k, g, s ? 1.15 : 1]);
        // bolletjes en croissants liggen twee rijen diep
        if (s) lijst[s].push([x + 0.13, y, z + 0.012, h + 0.3, k, g, 1.15]);
      }
    });
    // de werkbank
    const bh = [BANKMIDDEN[0] + 0.28, BANKHOOG, BANKMIDDEN[1]];
    this.blad[0].visible = !!bank;
    this.blad[0].position.set(...bh);
    this.homp[1].visible = !!bank && bank.n < PLAAT;
    if (bank) {
      opPlaat(bh, 0, bank.soort, bank.n, 0);
      const s = 0.3 * Math.cbrt(1 - bank.n / PLAAT);
      this.homp[1].position.set(BANKMIDDEN[0] - 0.24, BANKHOOG + s * 0.28, BANKMIDDEN[1]);
      this.homp[1].scale.set(s, s * 0.95, s);
    }
    // de oven
    const oh = [OVENMIDDEN[0], JOUW + 0.004, OVENMIDDEN[1]];
    this.blad[1].visible = !!oven;
    this.blad[1].position.set(...oh);
    if (oven) opPlaat(oh, 0, oven.soort, PLAAT, W.g);
    // de kneder
    this.homp[0].visible = !!kneder;
    if (kneder) {
      const k = klem(kneder.t / KNEED),
        draait = k < 1 ? 1 : 0;
      this.haak.rotation.y = kneder.t < KNEED ? kneder.t * 9 : 0;
      this.homp[0].position.set(
        KOM[0] + 0.03 * Math.sin(kneder.t * 9) * draait,
        0.42,
        KOM[2] + 0.03 * Math.cos(kneder.t * 9) * draait,
      );
      this.homp[0].scale.set(0.4 + 0.02 * Math.sin(kneder.t * 13) * draait, 0.34 + 0.05 * k, 0.4);
      this.homp[0].rotation.y = kneder.t * 2 * draait;
    }
    // wat je in je handen hebt, laag in beeld
    const k = this.S.kijk ?? 0,
      wx = -Math.sin(k),
      wz = -Math.cos(k),
      vl = wx * a + wz * b,
      vr = -wx * b + wz * a,
      h = Math.atan2(vr, vl),
      plek = [blik[0] + vl * 0.6, 1.16 + 0.006 * Math.sin(tt * 2), blik[1] + vr * 0.6];
    this.blad[2].visible = !!hand && hand.wat !== 'deeg';
    this.homp[2].visible = hand?.wat === 'deeg';
    this.blad[2].position.set(...plek);
    this.blad[2].rotation.y = -h;
    this.homp[2].position.set(plek[0], plek[1] + 0.03, plek[2]);
    this.homp[2].scale.setScalar(0.3);
    if (hand && hand.wat !== 'deeg') opPlaat(plek, h, hand.soort, PLAAT, hand.g || 0);
    this.deKlant(tt, lijst, blik);
    // damp van vers brood, of rook uit de oven
    const rook = W.g > 1.6,
      vers = hand?.wat === 'vers';
    this.damp.visible = rook || vers;
    if (rook) e.uDamp.value.set(o0 - 0.08, JOUW + 0.25, OVENMIDDEN[1], klem((W.g - 1.6) * 3) * 2.2);
    else e.uDamp.value.set(plek[0], plek[1] + 0.05, plek[2], 0.55);
    e.uDampkleur.value.setScalar(rook ? 0.22 : 0.85);
    this.brood.forEach((q, s) => {
      const z = q.geometry.getAttribute('a_z'),
        n = (q.count = Math.min(LOSSE, lijst[s].length));
      for (let i = 0; i < n; i++) {
        const [x, y, r, hoek, kantel, g, maat = 1] = lijst[s][i];
        P.set(x, y, r);
        Q.setFromEuler(E.set(0, hoek, kantel));
        q.setMatrixAt(i, X.compose(P, Q, SC.setScalar(maat)));
        z.setXY(i, g, toeval(i, s));
      }
      q.instanceMatrix.needsUpdate = z.needsUpdate = true;
    });
  }
  deKlant(tt, lijst, blik) {
    const { W, mensen: m, tas: q } = this,
      p = W.klant;
    this.eigen.uVolk.value.set(p?.l ?? 0, p?.r ?? 0, p ? 1 : 0, 0);
    q.visible = !!p && p.tas.some((n) => n);
    if (!p) m.weg(0);
    else {
      if (this.wie !== p) {
        this.wie = p;
        const i = p.nr;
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
        // met een hand aan de tas, of wijzend naar de planken
        wijst = wacht && !q.visible ? zacht(Math.sin(tt * 0.9) * 3 - 1) : 0,
        hand = [null, null];
      if (wijst) hand[1] = [[p.l + 0.45, 1.28, p.r + 0.16], wijst];
      if (weg) hand[1] = [[p.l + 0.06 * c - 0.24 * s, 0.82, p.r + 0.06 * s + 0.24 * c], 1];
      m.zet(0, {
        l: p.l,
        r: p.r,
        h: p.h,
        stap: p.stap,
        loopt: p.loopt,
        draai: wacht ? klem(p.h - Math.atan2(blik[1] - p.r, blik[0] - p.l), -0.8, 0.8) : 0,
        knik: wacht ? 0.04 * Math.sin(tt * 1.7) : 0,
        buig: 0.012 * Math.sin(tt * 1.4),
        hand,
      });
      if (weg) {
        q.position.set(hand[1][0][0], 0.5, hand[1][0][2]);
        q.rotation.y = -p.h + Math.PI / 2;
      } else {
        q.position.set(2.62, 0.98, 0.18);
        q.rotation.y = 0;
      }
      // het bovenste brood steekt uit de tas
      if (q.visible) {
        let n = 0;
        p.tas.forEach((aantal, s) => {
          for (let i = 0; i < aantal && n < 4; i++, n++)
            lijst[s].push([
              q.position.x,
              q.position.y + 0.19 + 0.02 * n,
              q.position.z + (n - 1.5) * 0.05,
              n,
              s ? 0 : 1.2,
              1,
            ]);
        });
      }
    }
    m.klaar();
  }
  /** vlak voor het tekenen: waar is het oog, in maten van de bakkerij */
  bij(p) {
    this.oog.copy(p).applyMatrix4(this.terug);
    this.g.updateMatrixWorld(true);
  }
}
const P = new T.Vector3(),
  Q = new T.Quaternion(),
  E = new T.Euler(0, 0, 0, 'YXZ'),
  SC = new T.Vector3(),
  X = new T.Matrix4();
