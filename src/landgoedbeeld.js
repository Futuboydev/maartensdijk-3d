// Landhuis Eyckenstein van binnen in beeld: zon door de hoge ramen, kaarslicht, het haardvuur en wat er beweegt. De vormen staan in
// landgoedvorm.js, wat er gebeurt in landgoed.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { KOP, LICHT as BASIS } from './glsl.js';
import { DEUR, GEHEIM, HAL, KAMER, MEUBELS, VLOER } from './landgoed.js';
import {
  deksel,
  geheimekast,
  K,
  KLOK,
  landgoed,
  LICHT,
  munten,
  RAMEN,
  rodeboek,
  slinger,
  vuur,
  wijzer,
} from './landgoedvorm.js';

const f = (q) => (q < 0 ? `(${q.toFixed(3)})` : q.toFixed(3)),
  v3 = (q) => `vec3(${q.map(f)})`,
  {
    diep: D,
    half: H,
    hoog: Y,
    op: F,
    vide: [V0, V1, VR],
  } = HAL,
  { van: A, tot: B, diep: KD, hoog: KH } = KAMER,
  PL = F - 0.15,
  HAARD = [(MEUBELS.haard[0] + MEUBELS.haard[1]) / 2, 0.42, MEUBELS.haard[2] + 0.45],
  KIST = [(MEUBELS.kist[0] + MEUBELS.kist[1]) / 2, 0.62, (MEUBELS.kist[2] + MEUBELS.kist[3]) / 2],
  op = (naam) => MEUBELS[naam],
  zacht = (q) => q * q * (3 - 2 * q),
  // [halve breedte], onder en boven van de rij ramen, als vakken voor het zonlicht
  gat = ([c, w, a, b], s = 1) =>
    `l+=raamgat(q,vec4(${[s * c - w + 0.05, s * c + w - 0.05, a + 0.06, b - 0.05].map(f)}),w);`,
  vlek = (naam, sterk = 0.6) => `ao*=1.-${f(sterk)}*vak(p.xz,vec4(${op(naam).map(f)}),.3);`;

const GLSL = `
  uniform mat4 uHuis;
  uniform vec3 uOogK,uZonK;
  uniform float uKlok,uVuur,uGoud,uOpen;
  /** in welke kamer: 0 hal, 1 salon, 2 bibliotheek, 3 geheime kamer */
  int kamer(vec3 p){
    if(p.x>${f(KD + 0.1)}&&p.z>${f(H + 0.1)})return 3;
    return p.z<-${f(H + 0.05)}?1:p.z>${f(H + 0.05)}?2:0;
  }
  float raamgat(vec2 p,vec4 v,float w){
    vec2 q=min(p-v.xz,v.yw-p);
    float a=smoothstep(-w,w,min(q.x,q.y));
    // de regel op twee derde geeft een streep schaduw
    float r=abs(p.y-(v.z+(v.w-v.z)*.665));
    return a*mix(1.,smoothstep(.02,.03+w*2.,r),.8);
  }
  float zonin(vec3 p,int k){
    if(uZonK.x>-.03||uZonK.y<.02||k==3)return 0.;
    float t=-(p.x+.15)/uZonK.x,w=.012+t*.007,l=0.;
    vec2 q=vec2(p.z,p.y)+vec2(uZonK.z,uZonK.y)*t;
    if(k==1){${RAMEN.kamer.map((r) => gat(r, -1)).join('')}}
    else if(k==2){${RAMEN.kamer.map((r) => gat(r)).join('')}}
    else if(p.y>${f(PL)}){${RAMEN.hal
      .slice(2)
      .map((r) => gat(r))
      .join('')}}
    else{
      ${RAMEN.hal
        .slice(0, 2)
        .map((r) => gat(r))
        .join('')}${gat(RAMEN.deur)}
      // van de bovenste ramen door het gat van de galerij
      vec3 g=p+uZonK*((${f(PL)}-p.y)/uZonK.y);
      if(g.x>${f(V0)}&&g.x<${f(V1)}&&abs(g.z)<${f(VR)}){${RAMEN.hal
        .slice(2)
        .map((r) => gat(r))
        .join('')}}
    }
    return min(l,1.)*(1.-.95*uRegen);
  }
  float vak(vec2 p,vec4 v,float w){
    vec2 q=abs(p-vec2(v.x+v.y,v.z+v.w)*.5)-vec2(v.y-v.x,v.w-v.z)*.5;
    return 1.-smoothstep(-w*.6,w,length(max(q,0.))+min(max(q.x,q.y),0.));
  }
  vec3 Lx,Sx;
  /** een lamp: plek, kleur en hoe zacht */
  void lamp(vec3 p,vec3 n,vec3 R,float ruw,vec3 e,vec3 c,float zacht){
    vec3 d=e-p;
    float q=dot(d,d)+zacht;
    d/=sqrt(q);
    c/=q;
    Lx+=c*max(dot(n,d)*.8+.2,0.);
    Sx+=c*pow(max(dot(R,d),0.),ruw)*1.2;
  }
  /** een raam als vlak licht: midden, halve breedte, onder en boven */
  void raam(vec3 p,vec3 n,vec3 R,float ruw,vec4 v,float hoe){
    vec3 e=vec3(-.1,clamp(p.y+R.y*1.5,v.z,v.w),clamp(p.z+R.z*1.5,v.x-v.y,v.x+v.y)),d=e-p;
    float q=dot(d,d)+.55;
    d/=sqrt(q);
    vec3 c=mix(vec3(.10,.15,.26),vec3(3.4,3.65,3.95),uDaglicht.x)*hoe/(q*.42+sqrt(q)*.75)*max(-d.x*.85+.15,0.);
    Lx+=c*max(dot(n,d)*.7+.3,0.);
    Sx+=c*pow(max(dot(R,d),0.),ruw*.35)*1.2;
  }
  vec3 huislicht(vec3 p,vec3 n,vec3 V,vec3 k,float glans,float ruw,float ao){
    vec3 R=reflect(-V,n),h=p+n*.06;
    int w=kamer(h);
    float dag=uDaglicht.x,flakker=.93+.07*sin(uKlok*9.)*sin(uKlok*6.1);
    Lx=mix(vec3(.17,.135,.105),vec3(.21,.20,.19),n.y*.5+.5)*mix(.5,1.,dag);
    Sx=vec3(0.);
    if(w==0){
      Lx+=mix(vec3(.08),vec3(.25,.26,.27),n.y*.5+.5)*dag;
      ${RAMEN.hal.map((r, i) => `raam(p,n,R,ruw,vec4(${r.map(f)}),${i < 2 ? `(p.y<${f(F)}?.8:.1)` : `(p.y>${f(PL)}?.8:.35)`});`).join('\n      ')}
      raam(p,n,R,ruw,vec4(0.,.6,.4,2.9),p.y<${f(F)}?.8:.1);
      // het licht in het dak, en de kroonluchter; onder de galerij komt daar weinig van
      float open=p.y>${f(PL)}?1.:smoothstep(${f(VR + 0.9)},${f(VR - 0.5)},abs(p.z))*smoothstep(${f(V1 + 1.2)},${f(V1 - 0.6)},p.x);
      vec3 e=vec3(clamp(p.x,5.8,9.),${f(Y)},clamp(p.z,-.8,.8)),d=e-p;
      float q=dot(d,d)+1.5;
      d/=sqrt(q);
      vec3 c=mix(vec3(.12,.18,.32),vec3(5.2,5.6,6.),dag)/(q*.35+sqrt(q)*.8)*max(d.y,0.)*mix(.12,1.,open);
      Lx+=c*max(dot(n,d)*.75+.25,0.);
      Sx+=c*pow(max(dot(R,d),0.),ruw*.4);
      lamp(p,n,R,ruw,${v3([LICHT.luchter[0], LICHT.luchter[1] + 0.35, 0])},vec3(6.,3.9,2.)*mix(.2,1.,open),.8);
      ${LICHT.muur.map((q) => `if((p.y>${f(F - 0.05)})==${q[1] > F})lamp(p,n,R,ruw,${v3(q)},vec3(1.25,.76,.36)*flakker,.12);`).join('\n      ')}
    } else if(w==1){
      ${RAMEN.kamer.map(([c, b, y0, y1]) => `raam(p,n,R,ruw,vec4(${[-c, b, y0, y1].map(f)}),1.05);`).join('')}
      lamp(p,n,R,ruw,${v3([LICHT.salon[0], LICHT.salon[1] + 0.2, LICHT.salon[2]])},vec3(3.6,2.35,1.22),.45);
      lamp(p,n,R,ruw,${v3(HAARD)},vec3(2.7,1.05,.30)*uVuur*(.85+.15*sin(uKlok*11.)*sin(uKlok*7.3)),.25);
    } else if(w==2){
      ${RAMEN.kamer.map(([c, b, y0, y1]) => `raam(p,n,R,ruw,vec4(${[c, b, y0, y1].map(f)}),1.);`).join('')}
      lamp(p,n,R,ruw,${v3([LICHT.bieb[0], LICHT.bieb[1] + 0.2, LICHT.bieb[2]])},vec3(3.3,2.05,1.),.45);
      lamp(p,n,R,ruw,${v3([LICHT.lampje[0], LICHT.lampje[1] - 0.05, LICHT.lampje[2]])},vec3(.52,.36,.17)*smoothstep(1.35,1.,p.y),.05);
    } else {
      Lx*=.35;
      lamp(p,n,R,ruw,${v3(LICHT.kaars)},vec3(1.5,.82,.32)*flakker,.1);
      lamp(p,n,R,ruw,${v3(KIST)},vec3(2.2,1.35,.30)*uGoud,.12);
      // wat er door de open kast naar binnen valt
      vec3 d=vec3(${f(KD)},1.6,${f((GEHEIM.deur[0] + GEHEIM.deur[1]) / 2)})-p;
      float q=dot(d,d)+.4;
      Lx+=vec3(.9,.72,.5)*uOpen/q*max(dot(n,d/sqrt(q))*.8+.2,0.);
    }
    // donkerder in hoeken en onder meubels
    vec3 an=abs(n),e;
    if(w==0)e=vec3(min(p.x+.1,${f(D)}-p.x),p.y>${f(PL + 0.05)}?min(max(p.y-${f(F)},0.),${f(Y)}-p.y):min(p.y,abs(p.z)>${f(VR)}?max(${f(PL)}-p.y,0.):9.),${f(H)}-abs(p.z));
    else if(w==3)e=vec3(min(p.x-${f(GEHEIM.l[0])},${f(GEHEIM.l[1])}-p.x),min(p.y,${f(GEHEIM.hoog)}-p.y),min(p.z-${f(GEHEIM.r[0])},${f(GEHEIM.r[1])}-p.z));
    else e=vec3(min(p.x+.1,${f(KD)}-p.x),min(p.y,${f(KH)}-p.y),min(abs(p.z)-${f(A)},${f(B)}-abs(p.z)));
    vec3 s=mix(vec3(.62),vec3(1.),smoothstep(vec3(0.),vec3(.7),max(e,0.)));
    ao*=mix(s.x,1.,an.x)*mix(s.y,1.,an.y)*mix(s.z,1.,an.z);
    if(n.y>.5&&p.y<.05){
      if(w==1){${['bank', 'stoel1', 'stoel2', 'haard'].map((q) => vlek(q)).join('')}${vlek('vleugel', 0.45)}${vlek('tafeltje', 0.4)}}
      else if(w==2){${['bureau', 'zetel', 'leesstoel', 'kastlang', 'kastlinks', 'kastrechts'].map((q) => vlek(q)).join('')}${vlek('wereldbol', 0.45)}}
      else if(w==0){${['tafel1', 'tafel2'].map((q) => vlek(q, 0.45)).join('')}}
      else{${['kist', 'plank'].map((q) => vlek(q)).join('')}}
    }
    vec3 L=Lx,z=vec3(10.5,8.8,6.6)*smoothstep(.1,.6,dag);
    float zon=max(dot(n,uZonK),0.);
    if(zon>0.)zon*=zonin(h,w);
    vec3 c=k*(L*ao+z*zon)+Sx*glans*ao+glans*z*zon*pow(max(dot(R,uZonK),0.),ruw);
    c+=k*.07*vec3(1.,.84,.68)*ao;
    return c+L*glans*pow(1.-max(dot(n,V),0.),4.)*.25*ao;
  }
  vec4 uit(vec3 c){return vec4(afwerking(c*.36),236./255.);}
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
      vN=mat3(uHuis)*(mat3(modelMatrix)*a_n);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
const frag =
  KOP +
  BASIS +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    out vec4 o;
    float h1(float a){return fract(sin(a*91.7)*43758.5);}
    float naad(float a,float w){
      float f=fwidth(a),d=abs(fract(a)-.5)-.5+w;
      return smoothstep(-f,f,d)*clamp(1.6-f*3.,0.,1.);
    }
    void gloei(vec3 c){o=vec4(afwerking(c),236./255.);}
    /** de tuin en de lucht door het raam */
    vec3 tuin(vec3 p,vec3 d){
      vec3 w=normalize(transpose(mat3(uHuis))*d);
      float az=atan(w.z,w.x),r=texture(tRuis,vec2(az*1.7,.31)).r*.65+texture(tRuis,vec2(az*7.,.7+w.y)).r*.35;
      float dag=mix(.05,1.,uDaglicht.x);
      vec3 c=hem(lucht(normalize(vec3(w.x,max(w.y,.015),w.z)),1.5));
      vec3 boom=afwerking(mix(vec3(.10,.15,.04),vec3(.42,.52,.17),smoothstep(.3,.7,texture(tRuis,vec2(az*6.,w.y*6.)).r))*dag);
      c=mix(c,boom,smoothstep(.012,-.012,w.y-.02-.20*r*r-.06*r));
      if(d.y<-.002){
        vec2 g=p.xz+d.xz*(p.y+.42)/-d.y;
        vec3 q=vec3(.20,.34,.08)*(.75+.45*texture(tRuis,g*.12).r);
        // voor de deur het bordes en het grind
        if(g.x>-7.&&abs(g.y)<6.)q=vec3(.52,.49,.43)*(.8+.3*texture(tRuis,g*.6).r);
        c=afwerking(q*1.3*dag);
      }
      return c;
    }
    /** nerf van hout, langs u.x */
    vec3 hout(vec2 u,vec3 k){
      float q=texture(tRuis,vec2(u.x*.12,u.y*2.6)).r,r=texture(tRuis,vec2(u.x*.4,u.y*9.)+.3).r;
      return k*(.55+.6*q+.35*r);
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=texture(tRuis,m*.21).r,fijn=texture(tRuis,m*2.3).r;
      if(vK==${K.VLAM}){gloei(vec3(5.5,3.1,1.1));return;}
      if(vK==${K.RAAM}){
        float fr=pow(1.-max(dot(n,V),0.),5.);
        o=vec4(mix(tuin(p,-V),vec3(.5,.46,.4)*mix(.4,1.,uDaglicht.x),.03+.3*fr),236./255.);
        return;
      }
      if(vK==${K.DAKLICHT}){
        // matglas met roeden, en de lucht erboven
        vec2 q=(p.xz-vec2(7.4,0.))/vec2(2.1,1.25);
        float h=atan(q.y,q.x)/6.28318*16.,r=length(q);
        float roe=max(naad(h,.05/max(r,.2)),max(1.-smoothstep(.012,.02,abs(r-.45)),1.-smoothstep(.012,.02,abs(r-.98))));
        vec3 c=mix(vec3(.10,.15,.28),vec3(3.2,3.45,3.7)*(1.-.45*uRegen),uDaglicht.x)*(.9+.2*texture(tRuis,p.xz*.5).r);
        gloei(mix(c,vec3(.45,.43,.38)*mix(.3,1.,uDaglicht.x),roe));
        return;
      }
      if(vK==${K.VUUR}){
        float y=(p.y-.11)/.62,r=texture(tRuis,vec2(p.x*1.6,p.y*.9-uKlok*.75)).r,s=texture(tRuis,vec2(p.x*3.7+.3,p.y*1.6-uKlok*1.3)).r;
        float a=r*.7+s*.45-y*(1.05-.38*uVuur);
        if(a<.22)discard;
        gloei(mix(vec3(1.6,.22,.02),vec3(5.,2.6,.6),smoothstep(.25,.62,a)));
        return;
      }
      if(vK==${K.SPIEGEL}){
        // de spiegelende straal door de kamer: raam, muur, vloer of plafond, en de lampen
        vec3 R=reflect(-V,n),a,b;
        bool zaal_=abs(p.z)<${f(H + 0.05)};
        if(zaal_){a=vec3(0.,0.,${f(-H)});b=vec3(${f(D)},${f(PL)},${f(H)});}
        else{a=vec3(0.,0.,${f(-B)});b=vec3(${f(KD)},${f(KH)},${f(-A)});}
        vec3 q=(mix(a,b,step(0.,R))-p)/(R+vec3(1e-5));
        float t=min(q.x,min(q.y,q.z)),dag=uDaglicht.x;
        vec3 g=p+R*t,muur=zaal_?vec3(.62,.53,.36):vec3(.10,.165,.14),c=muur*mix(.75,1.15,dag);
        if(t==q.y)c=R.y>0.?vec3(.72,.66,.55)*mix(.7,1.,dag):zaal_?vec3(.52,.49,.43):vec3(.30,.17,.08);
        else if(t==q.x&&R.x<0.){
          float r=0.,w=.02;
          if(zaal_){float l=0.;vec2 q=g.zy;${RAMEN.hal
            .slice(0, 2)
            .map((r) => gat(r))
            .join('')}${gat(RAMEN.deur)}r=l;}
          else{float l=0.;vec2 q=g.zy;${RAMEN.kamer.map((r) => gat(r, -1)).join('')}r=l;}
          c=mix(c,mix(vec3(.03,.05,.10),mix(vec3(.55,.80,.38),vec3(2.3,2.5,2.7),smoothstep(1.4,2.2,g.y)),dag),r);
        }
        if(t!=q.y&&g.y<.18)c=vec3(.6,.57,.5);
        // de kaarsen van de luchter
        vec3 e=(zaal_?${v3([LICHT.luchter[0], 9, 0])}:${v3([LICHT.salon[0], LICHT.salon[1] + 0.15, LICHT.salon[2]])})-p;
        float d=length(cross(R,e));
        c+=vec3(3.4,2.1,.9)*step(0.,dot(R,e))*exp(-d*d*7.);
        o=uit(c*.92+vec3(.02));
        return;
      }
      if(vK==${K.MARMER}){
        // lichte platen met kleine donkere ruitjes op de hoeken
        vec2 u=p.xz/.62,c=floor(u),q=fract(u)-.5;
        float a=texture(tRuis,p.xz*.33+c*.37).r,b=texture(tRuis,p.zx*1.1+a*.5+c*.21).r;
        float ader=smoothstep(.07,.0,abs(b-.5))*smoothstep(.35,.7,a),r=1.-(abs(q.x)+abs(q.y)),fw=fwidth(r);
        float zw=smoothstep(.15+fw,.15-fw,r);
        k=vec3(.66,.625,.555)*(.84+.22*a)-ader*.13;
        k*=1.-.45*max(naad(u.x+.5,.006),naad(u.y+.5,.006))*(1.-zw);
        k=mix(k,vec3(.040,.038,.040)*(.8+.6*a)+ader*.07,zw);
        glans=.30;ruw=80.;
        // de lichtplas van het dakraam en de luchter spiegelt in de vloer
        vec3 R=reflect(-V,n);
        vec3 s=p+R*(${f(Y)}/max(R.y,.03));
        float fr=.03+.5*pow(1.-max(dot(n,V),0.),5.),dak=1.-smoothstep(.8,1.1,length((s.xz-vec2(7.4,0.))/vec2(2.1,1.25)));
        vec3 g=p+R*(${f(PL)}/max(R.y,.03));
        dak*=step(${f(V0)},g.x)*step(g.x,${f(V1)})*step(abs(g.z),${f(VR)})*step(.95,max(abs(g.z),step(g.x,5.)));
        o=uit(huislicht(p,n,V,k,glans,ruw,1.)*(1.-fr*.4)+fr*(vec3(.35,.31,.25)*mix(.4,1.,uDaglicht.x)+vec3(7.,7.5,8.)*dak*mix(.04,1.,uDaglicht.x)));
        return;
      }
      if(vK==${K.PARKET}){
        // Hongaarse punt: schuine planken die om de halve meter omkeren
        float u=p.x/.46,c=floor(u),e=(fract(u)-.5)*.46,s=mod(c,2.)<.5?1.:-1.,v=(p.z+e*s)/.092,b=floor(v),t=h1(b*1.37+c*7.1);
        k=hout(vec2((e-p.z*s)*.7+t*3.,v*.092),vec3(.34,.185,.082))*(.78+.40*t);
        k*=1.-.55*max(naad(v,.02),naad(u,.0045));
        glans=.16;ruw=48.;
      } else if(vK==${K.HALMUUR}){
        k=vec3(.70,.60,.40)*(.94+.07*vuil+.03*fijn);
      } else if(vK==${K.DAMAST}){
        // zijden behang: grote takken met bloemen, iets glanzender dan de grond
        vec2 u=m/vec2(.52,.72);
        u.x+=.5*mod(floor(u.y),2.);
        vec2 q=fract(u)-.5;
        q.x=abs(q.x);
        float r=length(q*vec2(1.,1.15)-vec2(0.,.06)),h=atan(q.x,q.y-.05),bl=.17+.055*cos(h*6.);
        float d=min(r-bl,abs(length(q-vec2(.20,-.18))-.13)-.018);
        d=min(d,length((q-vec2(.33,.20))*vec2(1.6,1.))-.10);
        d=max(d,-(abs(r-.10)-.012));
        float fw=fwidth(d),b=smoothstep(fw+.004,-fw-.004,d);
        k=mix(vec3(.105,.175,.150),vec3(.215,.290,.235),b*.85)*(.93+.08*vuil+.03*fijn);
        k*=.97+.03*step(.5,fract(m.x*160.))*clamp(1.-fwidth(m.x*160.),0.,1.);
        glans=.02+.05*b;ruw=14.;
      } else if(vK==${K.BIEBMUUR}){
        k=vec3(.215,.035,.032)*(.9+.12*vuil+.05*fijn);
        k*=.92+.08*smoothstep(-.1,.1,sin(m.x*39.27));
        glans=.02;
      } else if(vK==${K.WIT}){k=vec3(.72,.69,.61)*(.95+.06*vuil);glans=.06;ruw=24.;}
      else if(vK==${K.PLAFOND}){k=vec3(.70,.68,.62)*(.95+.06*vuil);}
      else if(vK==${K.EIKEN}||vK==${K.MAHONIE}){
        vec3 q=vE;
        // de nerf loopt met de lange kant mee: stijlen omhoog, planken en bladen opzij
        vec2 u=an.y>.6?q.zx:an.x>.6?q.zy:q.xy;
        if(vK==${K.MAHONIE}&&an.y<.6&&fract(q.y*.37)<2.)u=u.yx;
        k=hout(u,vK==${K.EIKEN}?vec3(.23,.135,.062):vec3(.150,.052,.024));
        glans=vK==${K.EIKEN}?.05:.15;ruw=42.;
      } else if(vK==${K.LAK}){
        vec3 R=reflect(-V,n);
        k=vec3(.008);
        float l=smoothstep(.1,.9,R.y)*.35+.9*smoothstep(.55,.75,-R.x)*smoothstep(-.1,.15,R.y)*uDaglicht.x;
        float fr=.05+.6*pow(1.-max(dot(n,V),0.),5.);
        o=uit(huislicht(p,n,V,k,.07,120.,1.)+fr*(vec3(.12,.10,.075)+vec3(1.6,1.7,1.8)*l));
        return;
      } else if(vK==${K.IVOOR}){
        k=vec3(.80,.76,.65)*(.95+.06*fijn);glans=.22;ruw=60.;
        // de naden tussen de witte toetsen
        if(p.x>${f(op('vleugel')[0])}&&p.x<${f(op('vleugel')[0] + 0.25)}&&p.z>${f(op('vleugel')[2])}&&p.z<${f(op('vleugel')[3])}&&p.y>.7&&p.y<.75)
          k*=1.-.75*naad((p.z-${f(op('vleugel')[2] + 0.1)})/${f((op('vleugel')[3] - op('vleugel')[2] - 0.2) / 52)},.05);
      } else if(vK==${K.MESSING}||vK==${K.GOUD}||vK==${K.MUNT}){
        vec3 R=reflect(-V,n);
        float g=vK==${K.MESSING}?0.:1.;
        k=mix(vec3(.20,.105,.026),vec3(.86,.58,.21),smoothstep(-.35,.75,R.y+.2*(fijn-.5)))*mix(.72,.9,g);
        if(vK==${K.GOUD})k*=.70+.35*texture(tRuis,vE.xy*7.+vE.z*5.).r;
        glans=.62;ruw=44.;
        if(vK==${K.MUNT}){
          // zo vlak bij het licht mag het goud niet wit worden
          o=uit(min(huislicht(p,n,V,k*.55,.16,30.,1.)+k*vec3(1.,.72,.30)*uGoud*(.08+.5*pow(max(R.y,0.),6.)),vec3(1.25,.70,.11)*(.55+.6*max(dot(n,V),0.))));
          return;
        }
      } else if(vK==${K.GORDIJN}){
        bool bieb=p.z>0.&&abs(p.z)>${f(A)},hal_=abs(p.z)<${f(A)};
        vec3 c=hal_?vec3(.42,.26,.07):bieb?vec3(.05,.10,.055):vec3(.44,.33,.13);
        k=c*(.72+.3*vuil+.7*pow(1.-abs(dot(n,V)),2.));
        ao*=.5+.5*smoothstep(.05,.135,p.x);
        // daglicht schijnt er een beetje doorheen
        k+=c*.25*uDaglicht.x*smoothstep(.2,.05,p.x);
        glans=.03;ruw=12.;
      } else if(vK==${K.KAARS}){k=vec3(.80,.75,.62);ao=1.5;}
      else if(vK==${K.KLEED}){
        // perzisch kleed: een rand met figuurtjes en een rozet in het midden
        vec4 g=p.z<0.?vec4(3.8,-7.7,2.05,1.5):vec4(4.,7.1,2.1,2.2);
        vec2 q=(p.xz-g.xy),a=g.zw-abs(q);
        float d=min(a.x,a.y),t=texture(tRuis,p.xz*9.).r;
        vec3 rood=p.z<0.?vec3(.17,.045,.032):vec3(.20,.022,.020),blauw=vec3(.022,.040,.095),room=vec3(.50,.40,.25);
        vec2 e=fract(p.xz/.21)-.5;
        float fig=smoothstep(.10,.07,abs(length(e)-.24))+smoothstep(.11,.08,length(e));
        k=mix(rood,room*.7,fig*.35*step(.42,d));
        float roz=length(q/vec2(1.,.85)),hk=atan(q.y,q.x),ster=roz-.62-.09*cos(hk*8.);
        k=mix(k,blauw,smoothstep(.015,-.015,ster));
        k=mix(k,room,smoothstep(.022,.008,abs(ster+.04)));
        k=mix(k,rood*1.5,smoothstep(.015,-.015,roz-.30-.06*cos(hk*8.+3.14)));
        k=mix(k,room,smoothstep(.02,.008,abs(roz-.13)));
        if(d<.42){
          k=blauw;
          vec2 r=fract(vec2(a.x<a.y?p.z:p.x,d)/vec2(.25,.30)+vec2(0.,.18))-.5;
          k=mix(k,rood*1.6,smoothstep(.17,.13,length(r)));
          k=mix(k,room,smoothstep(.05,.03,abs(length(r)-.23)));
          float l=min(abs(d-.40),min(abs(d-.33),abs(d-.09)));
          k=mix(k,room,smoothstep(.014,.008,l));
          if(d<.05)k=rood;
        }
        if(a.x<.045)k=room*(.6+.6*step(.5,fract(p.z*60.)));
        k*=.68+.55*t;
      } else if(vK==${K.LOPER}){
        float z=abs(p.z),t=texture(tRuis,vE.xz*9.+vE.y*5.).r;
        k=vec3(.30,.024,.026)*(.72+.45*t);
        k=mix(k,vec3(.52,.36,.12)*(.7+.5*t),smoothstep(.004,.0,abs(abs(z-.525)-.022)-.006));
      } else if(vK==${K.SOFA}){
        float s=smoothstep(-.25,.25,sin(vE.x*52.)+sin(vE.z*52.)*.0);
        s=smoothstep(-.3,.3,sin((an.z>.6?vE.x:vE.z)*62.));
        k=mix(vec3(.47,.40,.27),vec3(.30,.085,.070),s*.55)*(.75+.35*fijn);
        k*=.85+.35*pow(1.-abs(dot(n,V)),2.);
      } else if(vK==${K.LEER}){
        float b=texture(tRuis,m*6.).r;
        k=vec3(.135,.050,.022)*(.72+.45*b+.15*vuil);
        glans=.12;ruw=18.;
      } else if(vK>=${K.SCHILDERIJ}){
        // landschappen in oude kleuren, voor elke lijst een ander
        float nr=float(vK-${K.SCHILDERIJ}),r0=h1(nr+1.3),r1=h1(nr*1.7+4.7);
        vec2 s=vec2((an.x>.6?p.z:p.x)*(1.+.1*r0)+r0*9.,p.y);
        float w=texture(tRuis,vec2(s.x*.21,s.y*.37+r1)).r+.35*texture(tRuis,vec2(s.x*.9,s.y*1.2)).r;
        float hz=(p.y>${f(F)}?${f(F)}+1.52:1.75)+.12*(r1-.5)+.05*texture(tRuis,vec2(s.x*.8,.4)).r,y=p.y-hz;
        k=mix(vec3(.50,.47,.37),mix(vec3(.13,.21,.28),vec3(.30,.22,.14),r0),clamp(y*1.7+.1,0.,1.));
        k=mix(k,vec3(.70,.60,.44)*(.6+.6*w),smoothstep(.62,.92,w));
        if(y<0.){
          float d=1./(-y+.07);
          k=mix(vec3(.060,.068,.018),mix(vec3(.26,.24,.09),vec3(.30,.20,.07),r1),clamp(d*.085,0.,1.))*(.65+.7*texture(tRuis,vec2(s.x*d*.3,d*.4)).r);
          // een beek of een zandweg
          float b=abs(sin(s.x*1.3+r1*5.)+.25*sin(d*.8))*d;
          k=mix(mix(vec3(.30,.34,.33),vec3(.38,.29,.17),step(.5,r0)),k,smoothstep(.5,1.1,b));
        } else {
          float boom=.04+.34*pow(texture(tRuis,vec2(s.x*.55,.7+r1)).r,2.2);
          if(y<boom)k=vec3(.055,.062,.022)*(.7+.8*texture(tRuis,s*5.).r);
        }
        k*=.78+.25*texture(tRuis,s*3.).r;
        k=mix(k,vec3(.20,.13,.05),.16);
        glans=.10;ruw=26.;
      } else if(vK==${K.WIJZERPLAAT}){
        vec2 q=vec2(p.z-${f(KLOK[2])},p.y-${f(F + 1.92)})/.2;
        float r=length(q),h=atan(q.x,q.y)/6.28318*12.;
        k=vec3(.74,.70,.58)*(.93+.1*fijn);
        // twaalf streepjes en een ring van minuten
        k=mix(k,vec3(.03),smoothstep(.09/max(r,.3),.06/max(r,.3),abs(fract(h+.5)-.5)*1.)*step(.68,r)*step(r,.86));
        k=mix(k,vec3(.03),smoothstep(.02,.01,abs(r-.92)));
        k=mix(k,vec3(.05,.10,.22),smoothstep(.02,.0,abs(r-.34)-.03));
        glans=.08;
      } else if(vK==${K.PAPIER}){
        k=vec3(.76,.70,.56)*(.93+.1*fijn);
        if(p.z>7.&&p.x<3.8&&p.y<.85){
          // de brief: regels schrift en een lakzegel
          vec2 q=vec2(vE.z-7.3,vE.x-${f(op('bureau')[0] + 0.3)});
          q=mat2(.98,-.196,.196,.98)*q;
          float t=texture(tRuis,vec2(q.x*5.+floor(q.y/.02)*.37,.2)).r;
          k=mix(k,vec3(.07,.05,.05),.8*smoothstep(.0055,.003,abs(mod(q.y,.02)-.01+.004*sin(q.x*260.)))*step(abs(q.x),.115)*step(abs(q.y),.075)*step(.34,t));
          k=mix(k,vec3(.35,.02,.02),smoothstep(.017,.014,length(q-vec2(.105,.075))));
        } else if(p.z<-4.&&p.x<6.){
          // bladmuziek
          float y=p.y*70.,b=fract(y/9.)*9.;
          k=mix(k,vec3(.05),.7*smoothstep(.22,.1,abs(fract(b)-.5))*step(b,5.));
          k=mix(k,vec3(.04),smoothstep(.55,.4,length(vec2((fract(p.z*42.)-.5)*1.6,b-1.-3.*h1(floor(p.z*42.)+floor(y/9.)*7.)))));
        }
      } else if(vK==${K.BOL}){
        // een oude wereldbol: gele zee, landen in zachte kleuren en lijnen
        vec3 q=normalize(vE-vec3(${f((op('wereldbol')[0] + op('wereldbol')[1]) / 2)},.8,${f((op('wereldbol')[2] + op('wereldbol')[3]) / 2)}));
        vec2 u=vec2(atan(q.z,q.x),asin(q.y));
        float l=texture(tRuis,u*vec2(.16,.22)+.13).r*.7+texture(tRuis,u*vec2(.5,.6)).r*.3;
        k=mix(vec3(.27,.30,.24),mix(vec3(.46,.36,.16),vec3(.34,.20,.09),step(.5,fract(l*7.))),smoothstep(.505,.515,l));
        k=mix(k,vec3(.10,.06,.03),.7*smoothstep(.012,.004,abs(l-.51)));
        k*=1.-.35*max(naad(u.x*3.82,.02),naad(u.y*3.82,.02));
        glans=.14;ruw=50.;
      } else if(vK==${K.BAKSTEEN}){
        vec2 u=an.y>.6?p.xz/vec2(.21,.105):m/vec2(.21,.065);
        u.x+=.5*mod(floor(u.y),2.);
        float t=h1(floor(u.x)*3.1+floor(u.y)*7.7);
        k=mix(vec3(.23,.085,.045),vec3(.33,.15,.08),t)*(.65+.6*texture(tRuis,m*3.+t).r);
        k=mix(k,vec3(.24,.21,.17)*(.7+.4*fijn),max(naad(u.x,.035),naad(u.y,.09)));
        k*=.75+.4*vuil;
      } else if(vK==${K.ZWART}){k=vec3(.018)*(.7+.6*fijn);glans=.08;}
      else if(vK==${K.STEEN}){
        // wit marmer met grijze aders
        float a=texture(tRuis,m*.45+vE.z*.2).r,b=texture(tRuis,m.yx*1.3+a*.6).r;
        k=vec3(.68,.66,.62)*(.86+.18*a)-vec3(.17,.16,.14)*smoothstep(.06,.0,abs(b-.5))*smoothstep(.3,.7,a);
        glans=.16;ruw=60.;
      } else if(vK==${K.VAAS}){
        // wit porselein met blauwe bloemen
        float h=atan(n.z,n.x),b=texture(tRuis,vec2(h*.55,vE.y*3.1)).r;
        k=mix(vec3(.72,.73,.72),vec3(.030,.075,.30),smoothstep(.52,.56,b));
        glans=.3;ruw=90.;
      } else if(vK==${K.GROEN}){k=vec3(.022,.080,.045)*(.8+.3*texture(tRuis,m*5.).r);glans=.07;ruw=16.;}
      else if(vK==${K.KAP}){k=vec3(.015,.16,.075);o=uit(huislicht(p,n,V,k,.4,60.,1.)+(p.x<6.?vec3(.05,.55,.24):vec3(.02,.2,.1)*uGoud));return;}
      else if(vK==${K.BLAD}){k=vec3(.050,.135,.030)*(.7+.6*fijn);glans=.05;}
      else if(vK==${K.BLOEM}){
        float b=h1(floor(vE.x*8.3)+floor(vE.z*9.1)*3.+floor(vE.y*11.)*7.);
        k=b<.4?vec3(.78,.74,.66):b<.75?vec3(.74,.34,.36):vec3(.70,.42,.10);
        k*=.62+.6*texture(tRuis,vE.xz*11.+vE.y*7.).r;
      } else {
        // boeken: linnen en leer met gouden streepjes op de rug
        const vec3 KL[7]=vec3[7](vec3(.33,.012,.012),vec3(.115,.045,.020),vec3(.028,.072,.045),vec3(.030,.045,.095),vec3(.19,.030,.026),vec3(.30,.20,.095),vec3(.060,.040,.030));
        k=KL[vK-${K.ROODBOEK}]*(.75+.5*fijn);
        glans=.07;ruw=20.;
        if(an.y>.7)k=vec3(.55,.48,.34)*(.7+.4*texture(tRuis,m*30.).r);
        else if(vK==${K.ROODBOEK}||h1(floor(vE.y/.42)+float(vK))>.25){
          float y=fract((vE.y-.12)/${f(2.93 / 7)})*${f(2.93 / 7)};
          float s=min(abs(y-.045),min(abs(y-.15),abs(y-.165)));
          k=mix(k,vec3(.62,.42,.14),.75*smoothstep(.004,.002,s));
        }
        ao*=.85;
      }
      o=uit(huislicht(p,n,V,k,glans,ruw,ao));
    }
  `;

export class Landgoedbeeld {
  /** W = wat er gebeurt, uit landgoed.js */
  constructor(M, W) {
    this.W = W;
    this.M = M;
    this.oog = new T.Vector3();
    this.zonK = new T.Vector3();
    this.tijd = 0;
    const [a, b] = DEUR.u,
      g = (this.g = new T.Group()),
      sc = (this.sc = new T.Scene());
    g.matrixAutoUpdate = false;
    g.matrix.set(a, 0, -b, DEUR.x, 0, 1, 0, VLOER, b, 0, a, DEUR.z, 0, 0, 0, 1);
    sc.matrixWorldAutoUpdate = false;
    sc.add(g);
    this.terug = g.matrix.clone().invert();
    const U = (this.U = {
        ...M.U,
        uHuis: { value: this.terug },
        uOogK: { value: this.oog },
        uZonK: { value: this.zonK },
        uKlok: { value: 0 },
        uVuur: { value: 1 },
        uGoud: { value: 0 },
        uOpen: { value: 0 },
      }),
      mat = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: U,
      });
    this.driehoeken = 0;
    const erbij = (vorm, ouder = g) => {
      const v = vorm.klaar(),
        q = new T.Mesh(v, mat);
      q.frustumCulled = false;
      ouder.add(q);
      this.driehoeken += v.index.count / 3;
      return q;
    };
    erbij(landgoed());
    erbij(vuur());
    this.kast = new T.Group();
    this.kast.position.set(KD, 0, GEHEIM.deur[0]);
    g.add(this.kast);
    erbij(geheimekast(), this.kast);
    this.boek = erbij(rodeboek(), this.kast);
    this.deksel = erbij(deksel());
    this.deksel.position.set(MEUBELS.kist[1], 0.44, KIST[2]);
    this.munten = erbij(munten());
    this.slinger = erbij(slinger());
    this.slinger.position.set(KLOK[0] + 0.12, KLOK[1] + 1.52, KLOK[2]);
    this.wijzers = [0.115, 0.165].map((lang, i) => {
      const w = erbij(wijzer(lang));
      w.position.set(KLOK[0] - 0.038 - i * 0.005, KLOK[1] + 1.92, KLOK[2]);
      return w;
    });
  }
  tik(dt) {
    const { W, U } = this,
      t = (this.tijd += dt),
      o = zacht(W.open);
    U.uKlok.value = t;
    // na het poken laait het vuur even op
    U.uVuur.value = 1 + 1.3 * Math.exp(-W.pook * 0.45) * Math.min(1, W.pook * 3);
    // de kast rolt eerst naar achteren en draait dan tegen de zijmuur, zo blijft het gat vrij
    this.kast.rotation.y = 1.9 * o;
    this.kast.position.set(KD + 0.3 * o, 0, GEHEIM.deur[0] - 0.36 * o);
    U.uOpen.value = o;
    // eerst kantelt het boek, dan draait de kast
    const k = W.kast ? Math.min(1, W.open * 6) : 0;
    this.boek.position.x = -0.07 * k;
    const d = zacht(W.deksel);
    this.deksel.rotation.z = -1.75 * d;
    U.uGoud.value = d * (0.9 + 0.1 * Math.sin(t * 3));
    this.munten.visible = d > 0.01;
    this.slinger.rotation.x = W.gaat ? 0.16 * Math.sin(W.klok * Math.PI) * Math.min(1, W.klok) : 0;
    // stil op tien voor half vier; loopt hij, dan de tijd van het spel
    const uur = W.gaat ? (this.M.dag?.uur ?? 15.33) : 15.33;
    this.wijzers[0].rotation.x = ((uur % 12) / 12) * 2 * Math.PI;
    this.wijzers[1].rotation.x = (uur % 1) * 2 * Math.PI;
  }
  /** vlak voor het tekenen: waar is het oog en waar de zon, in maten van het huis */
  bij(p) {
    this.oog.copy(p).applyMatrix4(this.terug);
    this.zonK.copy(this.M.U.uZon.value).transformDirection(this.terug);
    this.g.updateMatrixWorld(true);
  }
}
