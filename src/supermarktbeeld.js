// De supermarkt in beeld: lampen in lange rijen, schappen vol, de klanten, je wagentje en de band van de kassa. De vormen staan in
// supermarktvorm.js, de mensen in raadhuismens.js, wat er gebeurt in supermarkt.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { BROEK, HAAR, HUID, TRUI } from './bakkerbeeld.js';
import { KOP, LICHT } from './glsl.js';
import { mensFrag, mensVert } from './raadhuisbeeld.js';
import { Mensen } from './raadhuismens.js';
import { BAKKEN, BAND, DEUR, KASSAS, MEUBELS, PLANKEN, SCHAPPEN, STELLING, STUKS, WAAR, ZAAL } from './supermarkt.js';
import { BAKHOOG, K, kar, LAMPEN, LAMPHOOG, PUI, RIJTJE, STIJLEN, VORMEN, VRIESHOOG, zaal } from './supermarktvorm.js';
import { t } from './taal.js';
import { Voertuig } from './voertuig.js';

const f = (q) => (q < 0 ? `(${q.toFixed(3)})` : q.toFixed(3)),
  { diep: D, van: V, tot: TOT, hoog: Y } = ZAAL,
  [SM0] = STELLING.midden,
  STAP = STELLING.midden[1] - SM0,
  klem = (q, a = 0, b = 1) => Math.max(a, Math.min(b, q)),
  toeval = (i, q = 0) => {
    const s = Math.sin((i + 1) * 12.9898 + q * 78.233) * 43758.5453;
    return s - Math.floor(s);
  },
  SOORT = Object.keys(VORMEN),
  VOLK = 7, // vijf klanten en twee achter de kassa
  LOS = 16; // zoveel losse spullen per verpakking: in wagentjes en op de band

const GLSL = `
  uniform mat4 uHuis;
  uniform vec3 uOogK,uZonK;
  uniform float uKlok;
  uniform vec3 uVolk[${VOLK}];
  uniform vec4 uKar;
  float vak(vec2 p,vec4 v,float w){
    vec2 q=abs(p-vec2(v.x+v.y,v.z+v.w)*.5)-vec2(v.y-v.x,v.w-v.z)*.5;
    return 1.-smoothstep(-w*.6,w,length(max(q,0.))+min(max(q.x,q.y),0.));
  }
  float dag(){return uDaglicht.x*(1.-.55*uRegen);}
  float zonin(vec3 p){
    if(uZonK.x>-.02||p.x>5.5)return 0.;
    vec3 e=p-uZonK*(p.x/uZonK.x);
    float w=.004+.012*p.x,d=min(min(e.z-${f(V)},${f(TOT)}-e.z),min(e.y-${f(PUI[0])},${f(PUI[1])}-e.y));
    ${STIJLEN.map((z) => `d=min(d,abs(e.z-${f(z)})-.035);`).join('')}
    // de luifel houdt hoge zon tegen
    return smoothstep(-w,w,d)*smoothstep(0.,.25,2.7-(e.y+1.6*uZonK.y/-uZonK.x))*uDaglicht.x*(1.-uRegen);
  }
  vec3 zaallicht(vec3 p,vec3 n,vec3 V,vec3 k,float glans,float ruw,float ao){
    vec3 R=reflect(-V,n),S=vec3(0.),an=abs(n);
    float dl=dag(),li=0.,in_=smoothstep(-1.5,2.,p.x)*smoothstep(14.5,11.,p.x);
    // de lampenrijen: ver weg minder, en achter een stelling bijna niets
    for(int i=0;i<${LAMPEN.length};i++){
      float z=float[${LAMPEN.length}](${LAMPEN.map(f).join(',')})[i];
      vec2 d=vec2(${f(LAMPHOOG)}-p.y,z-p.z);
      float q=sqrt(dot(d,d)+.04);
      li+=max(dot(n.yz,d)/q*.82+.18+.10*an.x,0.)/q*mix(1.,.22,smoothstep(1.4,2.2,abs(d.y))*smoothstep(1.9,1.4,p.y)*step(${f(4.9)},p.x));
    }
    vec3 L=vec3(.235,.235,.23)*(.72+.28*n.y)+vec3(1.02,1.0,.95)*1.36*li*in_;
    // licht van buiten, over de hele breedte
    vec3 d=vec3(-.2,1.5,clamp(p.z+R.z*.4,${f(V)},${f(TOT)}))-p;
    float q=dot(d,d)+.8;d/=sqrt(q);
    vec3 e=vec3(3.4,3.7,4.1)*dl/(q*.12+sqrt(q)*1.15)*max(-d.x*.85+.15,0.);
    if(p.x>5.4)e*=smoothstep(9.,5.4,p.x);
    L+=e*max(dot(n,d)*.72+.28,0.);S+=e*pow(max(dot(R,d),0.),ruw*.3);
    // de koeling heeft eigen licht
    float koel=max(smoothstep(11.8,12.4,p.x)*smoothstep(7.4,7.1,p.z),smoothstep(-4.2,-4.75,p.z)*smoothstep(5.7,6.,p.x)*smoothstep(11.7,11.4,p.x));
    L+=vec3(.62,.72,.80)*koel*(.35+.65*smoothstep(0.,1.9,p.y));
    // de lampen spiegelen als strepen
    if(R.y>.02&&glans>.02){
      vec3 h=p+R*((${f(LAMPHOOG)}-p.y)/R.y);
      float w=.05+3./ruw*length(h-p)*.16,s=0.;
      for(int i=0;i<${LAMPEN.length};i++){
        float z=abs(h.z-float[${LAMPEN.length}](${LAMPEN.map(f).join(',')})[i]);
        s+=smoothstep(w+.045,0.,z)*.05/(w+.02);
      }
      S+=vec3(4.4,4.3,4.1)*s*smoothstep(.6,1.4,h.x)*smoothstep(12.5,11.8,h.x);
    }
    // donkerder in hoeken en onder meubels en mensen
    vec3 c=vec3(min(p.x+.3,${f(D)}-p.x),min(p.y,${f(Y)}-p.y),min(p.z-${f(V)},${f(TOT)}-p.z));
    vec3 s=mix(vec3(.62),vec3(1.),smoothstep(vec3(0.),vec3(.6),max(c,0.)));
    ao*=mix(s.x,1.,an.x)*mix(s.y,1.,an.y)*mix(s.z,1.,an.z);
    if(n.y>.5&&p.y<.05){
      ${Object.values(MEUBELS)
        .map((v) => `ao*=1.-.68*vak(p.xz,vec4(${v.map(f)}),.38);`)
        .join('')}
      for(int i=0;i<${VOLK};i++)ao*=1.-.5*uVolk[i].z*smoothstep(.45,.05,length(p.xz-uVolk[i].xy));
      if(uKar.w>.5){vec2 m=p.xz-uKar.xy;float a=cos(uKar.z),b=sin(uKar.z);ao*=1.-.4*vak(vec2(m.x*a+m.y*b,-m.x*b+m.y*a),vec4(-.4,.45,-.24,.24),.2);}
    }
    float zon=max(dot(n,uZonK),0.);
    if(zon>0.)zon*=zonin(p+n*.012);
    vec3 z=vec3(10.5,8.8,6.6);
    float fr=glans+(1.-glans)*.32*pow(1.-max(dot(n,V),0.),5.)*step(.02,glans);
    return k*(L*ao+z*zon)+S*fr*ao+L*fr*.25*ao+fr*z*zon*pow(max(dot(R,uZonK),0.),ruw);
  }
  // diep in een schap valt minder licht
  float schapdiep(vec3 p){
    float a=1.;
    if(p.x>${f(SCHAPPEN[4].van)}&&p.x<${f(SCHAPPEN[4].tot)}&&p.y<${f(STELLING.hoog)}){
      float m=${f(SM0)}+${f(STAP)}*clamp(floor((p.z-${f(SM0)})/${f(STAP)}+.5),0.,3.),q=abs(p.z-m);
      if(q<${f(STELLING.half - 0.004)})a=mix(.22,.95,smoothstep(.0,${f(STELLING.half)},q));
    }
    if(p.y<1.93){
      if(p.x>12.405)a=mix(.95,.30,smoothstep(0.,.55,p.x-12.4));
      if(p.x>1.2&&p.x<11.5&&p.z<-4.855)a=mix(.95,.32,smoothstep(0.,.5,-4.85-p.z));
    }
    return a;
  }
  vec4 uit(vec3 c){return vec4(afwerking(c*.44),236./255.);}
`;
const kop = (extra, uit) =>
    KOP +
    `
    in vec3 position,a_n;${extra}
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    out vec3 vL,vN,vE;${uit}
    void main(){
      vE=position;
  `,
  VERT =
    kop('in float a_k;', 'flat out int vK;') +
    `
      vK=int(a_k+.5);
      vec4 w=modelMatrix*vec4(position,1.);
      vL=(uHuis*w).xyz;
      vN=mat3(uHuis)*(mat3(modelMatrix)*a_n);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `,
  KARVERT =
    kop('in float a_k;in mat4 instanceMatrix;', 'flat out int vK;') +
    `
      vK=int(a_k+.5);
      mat4 m=modelMatrix*instanceMatrix;
      vec4 w=m*vec4(position,1.);
      vL=(uHuis*w).xyz;
      vN=mat3(uHuis)*(mat3(m)*a_n);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `,
  BORDVERT =
    kop('in vec2 a_u;', 'out vec2 vU;') +
    `
      vU=a_u;
      vec4 w=modelMatrix*vec4(position,1.);
      vL=(uHuis*w).xyz;
      vN=mat3(uHuis)*(mat3(modelMatrix)*a_n);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `,
  // elke verpakking is een blokje van 1 bij 1 bij 1 dat op maat wordt getrokken
  WAARVERT =
    kop('in vec4 a_een,a_twee;in mat4 instanceMatrix;', 'out vec3 vM;flat out vec4 vEen,vTwee;flat out vec3 vMaat;') +
    `
      vEen=a_een;vTwee=a_twee;vM=a_n;
      mat4 m=modelMatrix*instanceMatrix;
      vMaat=vec3(length(m[0].xyz),length(m[1].xyz),length(m[2].xyz));
      vec4 w=m*vec4(position,1.);
      vL=(uHuis*w).xyz;
      vN=mat3(uHuis)*(mat3(m)*(a_n/max(vMaat*vMaat,1e-6)));
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
const FRAG =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    out vec4 o;
    float naad(float a,float w){
      float f=fwidth(a),d=abs(fract(a)-.5)-.5+w;
      return smoothstep(-f,f,d)*clamp(1.6-f*3.,0.,1.);
    }
    void licht(vec3 c){o=vec4(afwerking(c),236./255.);}
    // buiten: het plein met klinkers, bomen en huizen met drie lagen aan de overkant
    vec3 buiten(vec3 d){
      vec3 w=normalize(transpose(mat3(uHuis))*d);
      vec3 c=hem(lucht(normalize(vec3(w.x,max(w.y,.02),w.z)),1.));
      float dl=.05+.95*uDaglicht.x,af=max(-d.x,.001),tt=(38.+uOogK.x)/af;
      vec2 g=vec2(uOogK.z+d.z*tt,uOogK.y+d.y*tt);
      float nr=floor(g.x/17.),r=fract(sin(nr*12.9+3.)*43.7),hoog=8.2+1.4*r;
      if(g.y<hoog){
        vec3 k=mix(vec3(.40,.27,.13),vec3(.27,.12,.075),step(.6,r))*(.8+.4*texture(tRuis,g*.4).r);
        vec2 q=abs(vec2(fract(g.x/3.4)-.5,fract(g.y/2.9)-.5))*vec2(3.4,2.9);
        if(q.x<1.&&q.y<.75)k=q.x>.93||q.y>.67||q.x<.03?vec3(.62):mix(vec3(.08,.11,.14),vec3(1.1,.72,.32)*step(.45,fract(sin(dot(floor(g/vec2(3.4,2.9)),vec2(7.1,3.3)))*91.)),uDaglicht.z);
        if(g.y>hoog-.35)k=vec3(.10);
        c=afwerking(k*dl*.85);
      }
      float tb=(17.+uOogK.x)/af;
      vec2 b=vec2(uOogK.z+d.z*tb,uOogK.y+d.y*tb);
      float x=(fract(b.x/8.+.3)-.5)*8.,kr=length(vec2(x,(b.y-4.1)*1.05))-1.7-1.1*texture(tRuis,b*.13).r;
      if(kr<0.||(abs(x)<.13&&b.y<3.&&b.y>0.))c=afwerking((kr<0.?vec3(.060,.095,.026)*(.35+1.3*texture(tRuis,b*.5).r):vec3(.09,.07,.05))*dl);
      if(d.y<0.){
        float t=-uOogK.y/d.y,v=af*t-uOogK.x;
        if(v<37.5){
          vec2 e=vec2(uOogK.z+d.z*t,v),h=e*vec2(5.,10.);
          vec3 k=vec3(.22,.205,.195)*(1.-.25*max(naad(h.x+.5*floor(h.y),.03),naad(h.y,.05)))*(.75+.45*texture(tRuis,e*.35).r);
          c=afwerking(k*(dl*.65+uDaglicht.x*.42*(1.-uRegen)*step(3.,v)));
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
      if(vK==${K.RAAM}){
        if(p.x>.5){k=vec3(.05,.01,.01);licht(vec3(1.6,.05,.03)*(.35+.65*step(.45,fract(p.z*9.+uKlok))));return;}
        vec3 c=buiten(-V);
        // een beetje van de winkel in het glas
        float r=.03+.5*pow(1.-abs(dot(n,V)),5.);
        o=vec4(c+afwerking(vec3(.6,.6,.57)*.44)*r*.6,236./255.);
        return;
      }
      if(vK==${K.LAMP}){licht(vec3(4.2,4.15,3.95));return;}
      if(vK==${K.KOELLICHT}){licht(vec3(2.6,2.9,3.1));return;}
      if(vK==${K.SCHERM}){
        // een kassascherm: regels links, het bedrag rechts
        vec2 u=vec2(1.-(p.x-2.115)/.27,(p.y-1.235)/.19);
        float r=floor(u.y*7.),b=step(.35,fract(u.y*7.))*step(.06,u.x)*step(u.x,.25+.35*fract(sin(r*7.7)*31.));
        licht(mix(vec3(.02,.06,.10),vec3(.75,.85,.9),max(b*step(1.5,r),step(.7,u.x)*step(u.x,.93)*step(.1,u.y)*step(u.y,.24))));
        return;
      }
      if(vK==${K.VLOER}){
        vec2 u=p.xz/.6,c=floor(u);
        k=vec3(.47,.465,.44)*(.93+.12*texture(tRuis,c*.37).r+.05*fijn)*(1.-.28*max(naad(u.x,.006),naad(u.y,.006)));
        // looplijnen
        k*=1.-.10*smoothstep(.45,.8,vuil);
        if(p.x<.0)k=vec3(.10)*(.7+.6*fijn);
        else if(p.x<1.25&&abs(p.z)<1.)k=vec3(.075,.078,.08)*(.7+.6*fijn);
        glans=.055;ruw=90.;
      } else if(vK==${K.MUUR}){
        k=vec3(.66,.665,.64)*(.95+.08*vuil);
        if(p.y>2.18&&p.y<2.5&&p.x>.1)k=vec3(.085,.25,.045);
      } else if(vK==${K.PLAFOND}){
        vec2 u=p.xz/.6;
        k=vec3(.60,.605,.59)*(1.-.35*max(naad(u.x,.02),naad(u.y,.02)))*(.95+.1*fijn);
      } else if(vK==${K.KOZIJN}){k=vec3(.055,.058,.062);glans=.06;}
      else if(vK==${K.STAAL}){
        vec3 R=reflect(-V,n);
        float b=texture(tRuis,vec2((p.x+p.z)*.6,p.y*7.)).r;
        k=mix(vec3(.17,.172,.175),vec3(.56,.57,.575),smoothstep(-.25,.55,R.y+.12*(b-.5)));
        glans=.30;ruw=46.;
      } else if(vK==${K.WIT}){
        k=vec3(.66,.665,.66)*(.95+.07*vuil);glans=.05;ao*=schapdiep(p);
        // het scherm achter de kassa en de poortjes
      } else if(vK==${K.GRIJS}){k=vec3(.145,.15,.155)*(.9+.2*vuil);glans=.04;ao*=schapdiep(p);}
      else if(vK==${K.GROEN}){k=vec3(.085,.25,.045)*(.92+.14*vuil);glans=.05;}
      else if(vK==${K.GEEL})k=vec3(.75,.5,.03);
      else if(vK==${K.BAND}){k=vec3(.035)*(.8+.5*fijn)*(1.-.25*naad(p.x*7.+uKlok*uKar.w*0.,.02));glans=.04;}
      else if(vK==${K.RUBBER}){k=vec3(.022)*(.8+.4*fijn);glans=.05;ruw=40.;}
      else if(vK==${K.STANG}){k=vec3(.085,.25,.045);glans=.10;ruw=60.;}
      else if(vK==${K.RIJP}){k=vec3(.72,.78,.82)*(.8+.3*texture(tRuis,p.xz*3.).r);ao=.8;}
      else if(vK==${K.KRAT}){
        float q=texture(tRuis,vec2(p.x*.9,p.z*5.+p.y*9.)).r;
        k=vec3(.42,.27,.13)*(.6+.6*q);
      } else if(vK==${K.RAIL}){
        // de rail met prijskaartjes: een streepje tekst en een prijs, zonder echte woorden
        float s=an.x>.6?p.z:p.x,y=0.;
        k=vec3(.52,.53,.53);
        float i=floor(s/.24),u=fract(s/.24);
        for(int j=0;j<5;j++){float a=float[5](${PLANKEN.map((y) => f(y - 0.013)).join(',')})[j];if(abs(p.y-a)<.06)y=(p.y-a)/.025+.5;}
        if(u>.12&&u<.62){
          bool geel=fract(sin(i*17.3)*43.)>.86;
          k=geel?vec3(.80,.55,.02):vec3(.80);
          float w=clamp(1.5-fwidth(s)*90.,0.,1.);
          if(u>.42&&u<.58&&abs(y-.5)<.28)k=mix(k,vec3(.03),w*step(.28,fract(u*38.)));
          else if(u>.15&&u<.36&&abs(y-.65)<.09)k=mix(k,vec3(.25),w);
        }
        glans=.03;
      } else if(vK==${K.GAAS}){
        // de mand van een wagentje: draad om de vier centimeter
        vec2 u=vec2(vE.x,abs(vN.y)>.7?vE.z:vE.y);
        if(abs(vN.y)<.7&&(vE.x>.42||vE.x<-.355))u.x=vE.z;
        vec2 q=abs(fract(u/.04)-.5),w=fwidth(u/.04);
        float a=max(smoothstep(.5-.09-w.x,.5-.09+w.x*.2,q.x),smoothstep(.5-.09-w.y,.5-.09+w.y*.2,q.y));
        // van ver blijft er een grijze waas over
        if(a<.5&&fract(dot(gl_FragCoord.xy,vec2(.5,.25)))>clamp(max(w.x,w.y)*.9-.2,0.,.38))discard;
        k=vec3(.50,.51,.52);glans=.22;ruw=30.;
      }
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;
const BORDFRAG =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;in vec2 vU;
    uniform sampler2D uPlaat;
    out vec4 o;
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),k=texture(uPlaat,vU).rgb;
      if(dot(n,V)<0.)n=-n;
      o=uit(zaallicht(vL,n,V,k*k*.82,.03,30.,1.)+k*k*.22);
    }
  `;
// de verpakkingen: vlakken, banen en streepjes in plaats van woorden, zodat er nergens een merk staat
const WAARFRAG =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE,vM;flat in vec4 vEen,vTwee;flat in vec3 vMaat;
    uniform int uSoort;
    out vec4 o;
    float streep(vec2 u,vec2 a,vec2 b,float n,float z){
      // een regel "tekst": blokjes van verschillende lengte
      vec2 q=(u-a)/(b-a);
      if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 0.;
      float w=fwidth(u.x)*n;
      return mix(step(.30,fract(sin(floor(q.x*n)*12.9+z*7.)*43.7)),.6,clamp(w*1.5,0.,1.));
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),a=vEen.rgb,b=vTwee.rgb,k=a,q=vE,m=abs(vM);
      if(dot(n,V)<0.)n=-n;
      float z=vEen.w,s=vTwee.w,glans=.05,ruw=40.,r=texture(tRuis,q.xy*3.+z).r,ao=1.;
      vec2 u=vec2(m.x>.6?q.z:q.x,q.y);
      bool voor=m.y<.6;
      if(uSoort==1||uSoort==2||uSoort==3)u.x=atan(q.x,q.z)/3.14159*.9;
      vec3 licht=mix(vec3(.80),b,step(.42,max(max(b.r,b.g),b.b)));
      if(uSoort==0){ // doos
        if(voor){
          bool liggend=vMaat.y<vMaat.x*.55;
          float r0=liggend?.12:.56;
          if(s<.34){if(u.y>r0&&u.y<r0+.26)k=b;if(length((u-vec2(0.,.30))*vec2(1.,vMaat.y/vMaat.x))<.24&&!liggend)k=mix(b,vec3(.8,.72,.55),.45);}
          else if(s<.67){if(u.x+u.y*.5<.05)k=b;}
          else{if(u.y<.30)k=b;if(abs(u.y-.33)<.02)k=vec3(.8);}
          k=mix(k,dot(k,vec3(.3,.6,.1))>.38?vec3(.04):vec3(.82),max(streep(u,vec2(-.36,.70),vec2(.36,.80),9.,z*0.+s),.7*streep(u,vec2(-.30,.61),vec2(.16,.65),14.,s+3.)));
        } else if(m.y>.6){if(abs(q.x)<.4&&abs(q.z)<.32&&s<.6)k=mix(a,b,.75);k=mix(k,vec3(.8),.7*streep(q.xz,vec2(-.3,-.06),vec2(.3,.06),9.,s));}
        glans=.045;
      } else if(uSoort==1){ // blik
        k=q.y<.07||q.y>.93?vec3(.52,.53,.54):q.y>.62?a:q.y>.56?vec3(.78,.62,.25):b;
        if(length(vec2(u.x*1.6,(q.y-.34)))<.17)k=mix(a,vec3(.8,.6,.35),.4);
        k=mix(k,vec3(.82),streep(u,vec2(-.26,.70),vec2(.26,.80),8.,s));
        glans=.13;ruw=60.;
      } else if(uSoort==2){ // fles
        k=q.y>.875?b:a*(.75+.35*q.y);
        if(q.y>.20&&q.y<.52){k=licht;if(q.y<.27)k=a*.6;k=mix(k,vec3(.05),streep(u,vec2(-.24,.36),vec2(.24,.44),7.,s));}
        glans=q.y>.20&&q.y<.52?.05:.16;ruw=90.;
      } else if(uSoort==3){ // pot
        k=q.y>.82?b:a;
        if(q.y>.20&&q.y<.62&&abs(u.x)<.55){k=vec3(.76,.74,.66);if(q.y<.27||q.y>.56)k=b;k=mix(k,vec3(.05),streep(u,vec2(-.28,.38),vec2(.28,.47),8.,s));}
        glans=.15;ruw=90.;
      } else if(uSoort==4){ // melkpak
        if(voor||m.y<.95){
          if(u.y<.30+.07*sin(u.x*5.+s*6.))k=b;
          k=mix(k,b,streep(u,vec2(-.34,.52),vec2(.34,.64),6.,s));
          k=mix(k,vec3(.3),.6*streep(u,vec2(-.28,.43),vec2(.1,.46),12.,s));
        }
        if(q.y>.95)k=b;
      } else if(uSoort==5){ // zak
        float w=length((q.xy-vec2(0.,.46))*vec2(1.,vMaat.y/vMaat.x));
        k=w<.27?mix(b,vec3(.8,.7,.45),.25):q.y>.80?b:a;
        if(w>.27&&w<.30)k=vec3(.8);
        k=mix(k,vec3(.82),streep(q.xy,vec2(-.30,.66+.06),vec2(.30,.79),8.,s));
        if(q.y<.04||q.y>.95)k=a*.7;
        k*=.75+.5*r;glans=.13;ruw=26.;
      } else if(uSoort==6){ // vrucht of brood
        k=mix(a,b,smoothstep(.30,.72,z*.75+.35*r+.18*(q.y-.5)));
        k*=.82+.3*texture(tRuis,q.xz*5.+z*3.).r;
        if(vMaat.x<.11&&length(q.xz)<.07&&q.y>.8)k=vec3(.05,.075,.02);
        glans=vMaat.x<.11?.05:.02;ruw=26.;
      } else if(uSoort==7){
        k=mix(a,b,z*.8)*(.8+.35*texture(tRuis,vec2(q.x*2.+z,q.z)).r);
        if(abs(q.x)>.46)k*=vec3(.35,.45,.3);
        glans=.05;ruw=26.;
      } else if(uSoort==8){k=q.z<-.49?b:a*(.9+.2*r);glans=.07;}
      else{ // rollen in een zak
        vec2 c=abs(abs(vec2(q.x,q.y-.5))-.25);
        k=vec3(.76,.77,.78)*(.9+.15*r);
        if(m.z>.6&&length(c)<.07)k=vec3(.24,.17,.10);
        if(m.z<.5&&abs(q.z)<.2)k=b;
        glans=.10;
      }
      ao=mix(.60,1.,smoothstep(0.,.22,q.y));
      // de plank erboven houdt licht tegen
      if(vTwee.w>=0.&&vL.y<1.75)ao*=1.-.22*smoothstep(.55,1.,q.y);
      o=uit(zaallicht(vL,n,V,k,glans,ruw,ao*schapdiep(vL-vec3(0.))));
    }
  `;

/** de borden: elke naam een vakje op de plaat */
const NAMEN = [
  () => t('Groente en fruit'),
  () => t('Brood'),
  () => t('Kaas en vlees'),
  () => t('Zuivel'),
  () => t('Frisdrank'),
  () => t('Diepvries'),
  () => t('Ontbijt'),
  () => t('Koffie en thee'),
  () => t('Pasta en rijst'),
  () => t('Soep en saus'),
  () => t('Chips en nootjes'),
  () => t('Snoep'),
  () => t('Huishouden'),
  () => t('Verzorging'),
  () => t('Kassa 1'),
  () => t('Kassa 2'),
];
const VAKKEN = [
  ...new Set([...BAKKEN.slice(0, 1), ...SCHAPPEN.slice(0, 4), BAKKEN[2], ...SCHAPPEN.slice(4)].map((s) => s.vak)),
];
/** hoe een afdeling heet, in de taal van nu */
export const vaknaam = (vak) => NAMEN[VAKKEN.indexOf(vak)]();
function borden() {
  const P = [],
    N = [],
    U = [],
    I = [],
    /** c = midden, as = waar de tekst heen loopt, n = kijkkant */
    bord = (nr, c, as, n, b, h) => {
      const e = P.length / 3,
        [u, v] = [(nr % 2) / 2, 1 - (Math.floor(nr / 2) + 1) / 8];
      for (const [s, y] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        P.push(
          c[0] + (as[0] * s * b) / 2 + n[0] * 0.012,
          c[1] + (y * h) / 2,
          c[2] + (as[1] * s * b) / 2 + n[1] * 0.012,
        );
        N.push(n[0], 0, n[1]);
        U.push(u + (s > 0 ? 0.5 : 0), v + (y > 0 ? 0.125 : 0));
      }
      I.push(e, e + 1, e + 2, e, e + 2, e + 3);
    },
    // boven een gang: links en rechts wat daar staat, aan beide kanten te lezen
    gang = (r, links, rechts) => {
      for (const [x, k] of [
        [5.25, -1],
        [10.95, 1],
      ])
        for (const [vak, z] of [
          [links, r - 0.5],
          [rechts, r + 0.5],
        ])
          if (vak) for (const q of [k, -k]) bord(VAKKEN.indexOf(vak), [x, 2.35, z], [0, -q], [q, 0], 0.96, 0.24);
    },
    M = STELLING.midden.map((_, i) => [SCHAPPEN[4 + i * 2].vak, SCHAPPEN[5 + i * 2].vak]);
  gang(LAMPEN[1], 'Groente en fruit', M[0][0]);
  for (let i = 0; i < 3; i++) gang(LAMPEN[2 + i], M[i][1], M[i + 1][0]);
  gang(LAMPEN[5], M[3][1], 'Diepvries');
  gang(LAMPEN[6], 'Diepvries', 'Diepvries');
  for (const s of SCHAPPEN.slice(0, 4)) {
    const lang = s.tot - s.van;
    for (const q of lang > 8 ? [0.25, 0.75] : [0.5]) {
      const m = s.van + lang * q;
      if (s.as === 'l') bord(VAKKEN.indexOf(s.vak), [m, 2.33, s.plek - 0.2], [1, 0], [0, 1], 1.5, 0.375);
      else bord(VAKKEN.indexOf(s.vak), [s.plek + 0.1, 2.33, m], [0, 1], [-1, 0], 1.5, 0.375);
    }
  }
  for (const i of [0, 1])
    for (const q of [1, -1]) bord(14 + i, [BAND.van + 0.12, 2.36, KASSAS[i] - 0.2], [0, -q], [q, 0], 0.8, 0.2);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('a_n', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('a_u', new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

export class Supermarktbeeld {
  /** model = speler.json, W = wat er gebeurt, uit supermarkt.js */
  constructor(M, model, W) {
    this.W = W;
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
    const e = (this.eigen = {
      uHuis: { value: this.terug },
      uOogK: { value: this.oog },
      uZonK: { value: new T.Vector3() },
      uKlok: { value: 0 },
      uVolk: { value: Array.from({ length: VOLK }, () => new T.Vector3()) },
      uKar: { value: new T.Vector4() },
      uPlaat: { value: this.maakPlaat() },
    });
    this.zon = M.U.uZon;
    const mat = (vertexShader, fragmentShader, uniforms) =>
      new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        vertexShader,
        fragmentShader,
        uniforms: { ...M.U, ...e, ...uniforms },
      });
    this.driehoeken = 0;
    const erbij = (q, n = 1) => {
      q.frustumCulled = false;
      g.add(q);
      this.driehoeken += (q.geometry.index.count / 3) * n;
      return q;
    };
    erbij(new T.Mesh(zaal().klaar(), mat(VERT, FRAG)));
    erbij(new T.Mesh(borden(), mat(BORDVERT, BORDFRAG)));
    this.karren = erbij(new T.InstancedMesh(kar().klaar(), mat(KARVERT, FRAG), RIJTJE.length + 3), RIJTJE.length + 3);
    // de schappen vullen: per verpakking een lijst met plekken
    this.lijst = Object.fromEntries(SOORT.map((s) => [s, []]));
    this.pak = {}; // per ding: wat er weggaat als je het pakt
    SCHAPPEN.forEach((s, i) => this.vul(s, i));
    BAKKEN.forEach((q, i) => this.vulBak(q, i));
    this.vast = {};
    this.los = {};
    SOORT.forEach((s, i) => {
      const L = this.lijst[s],
        m = mat(WAARVERT, WAARFRAG, { uSoort: { value: i } }),
        vorm = VORMEN[s]().klaar(),
        maak = (n) => {
          const v = n === LOS ? vorm.clone() : vorm;
          for (const naam of ['a_een', 'a_twee'])
            v.setAttribute(naam, new T.InstancedBufferAttribute(new Float32Array(n * 4), 4));
          return erbij(new T.InstancedMesh(v, m, n), n);
        };
      const q = (this.vast[s] = maak(Math.max(1, L.length)));
      L.forEach((w, j) => this.zet(q, j, w));
      this.los[s] = maak(LOS);
    });
    const uMa = { value: new Voertuig(M, model, 0).U.uMa.value.map((q) => q.clone()) };
    this.mensen = new Mensen(model, VOLK, (deel) =>
      mat(mensVert, mensFrag(uMa.value.length, GLSL), { uMa, uDeel: { value: deel } }),
    );
    for (let i = 0; i < VOLK; i++) {
      const kassa = i > 4;
      this.mensen.kleed(i, {
        trui: kassa ? [0.07, 0.21, 0.04] : TRUI[(i * 3 + 2) % TRUI.length],
        mouw: kassa || i % 3 === 1 ? 0.45 : 1,
        broek: BROEK[i % BROEK.length],
        haar: HAAR[(i * 2) % HAAR.length],
        huid: HUID[(i * 3 + 1) % HUID.length],
      });
    }
    g.add(this.mensen.g);
    this.driehoeken += this.mensen.driehoeken;
  }
  maakPlaat() {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const x = c.getContext('2d');
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    NAMEN.forEach((naam, i) => {
      const [a, b] = [(i % 2) * 512, Math.floor(i / 2) * 128];
      x.fillStyle = i > 13 ? '#f4f5f0' : '#3f7f2e';
      x.fillRect(a, b, 512, 128);
      x.fillStyle = i > 13 ? '#3f7f2e' : '#ffffff';
      x.font = '700 62px Overpass, "Segoe UI", sans-serif';
      x.fillText(naam(), a + 256, b + 70, 470);
    });
    const p = new T.CanvasTexture(c);
    p.anisotropy = 8;
    return p;
  }
  /** een ding: [x, y, z, draai, kantel, b, h, d, kleur1, kleur2, toeval, patroon] */
  zet(q, i, [x, y, z, h, k, b, hg, d, een, twee, z1, z2]) {
    P.set(x, y, z);
    Q.setFromEuler(E.set(k, h, 0));
    q.setMatrixAt(i, X.compose(P, Q, SC.set(b, hg, d)));
    q.geometry.getAttribute('a_een').setXYZW(i, ...een, z1);
    q.geometry.getAttribute('a_twee').setXYZW(i, ...twee, z2);
  }
  /** kleuren van een ding; wat geen naam heeft, krijgt per plank een andere kleur */
  kleur(id, zaad) {
    const [, , , , een, twee] = WAAR[id];
    if (id[0] !== '?') return [een, twee, toeval(id.length * 7 + id.charCodeAt(1), 3)];
    const s = Math.floor(toeval(zaad, 5) * 3),
      om = (k) => [0, 1, 2].map((i) => k[(i + s) % 3]);
    return toeval(zaad, 6) > 0.5 ? [om(een), om(twee), toeval(zaad, 7)] : [om(twee), om(een), toeval(zaad, 7)];
  }
  vul(s, nr) {
    const { as, van, tot, plek, kant, P: rij } = s,
      vakb = (tot - van) / rij.length,
      hoek = as === 'l' ? (kant > 0 ? 0 : Math.PI) : -Math.PI / 2,
      diepte = STELLING.half - 0.05;
    rij.forEach((id, i) => {
      const [vorm, b, h, d] = WAAR[id],
        rond = !['doos', 'pak', 'punt', 'rol', 'zak'].includes(vorm),
        s0 = van + i * vakb + 0.035,
        ruim = vakb - 0.07;
      PLANKEN.forEach((y, j) => {
        const zaad = nr * 97 + i * 13 + (id[0] === '?' ? Math.floor(j / 2) : 0),
          [een, twee, patroon] = this.kleur(id, zaad),
          vrij = (PLANKEN[j + 1] ?? 1.9) - y - 0.05,
          n = Math.max(1, Math.floor(ruim / (b * 1.05 + 0.004))),
          hoog = vorm === 'doos' || vorm === 'blik' ? Math.max(1, Math.min(4, Math.floor(vrij / h))) : 1,
          rijen = rond && j < 3 ? Math.max(1, Math.min(2, Math.floor(diepte / d))) : 1,
          d1 = rond ? d : vorm === 'doos' || vorm === 'pak' ? diepte * (0.86 + 0.12 * toeval(zaad, j)) : d;
        for (let k = 0; k < n; k++) {
          const gat = toeval(zaad * 31 + j * 7 + k, 1),
            stapel = Math.max(1, hoog - (gat > 0.8 ? 1 : 0) - (gat > 0.95 ? 1 : 0));
          for (let q = 0; q < rijen; q++)
            for (let l = 0; l < stapel; l++) {
              const e = zaad * 53 + j * 11 + k * 5 + l,
                langs = s0 + ((k + 0.5) * ruim) / n,
                in_ = 0.02 + (gat > 0.93 && !q ? 0.05 : 0) + d1 / 2 + q * (d + 0.01) + 0.012 * toeval(e, 2),
                op = plek - kant * in_;
              const w = [
                as === 'l' ? langs : op,
                y + 0.001 + l * h,
                as === 'l' ? op : langs,
                hoek + (toeval(e, 3) - 0.5) * (rond ? 1.2 : 0.05),
                vorm === 'zak' ? -0.08 : 0,
                b * (0.985 + 0.02 * toeval(e, 4)),
                Math.min(h, vrij),
                d1,
                een,
                twee,
                toeval(e, 8),
                patroon,
              ];
              // het bovenste ding vooraan op ooghoogte gaat mee als je het pakt
              if (j === 3 && k === n >> 1 && !q && l === stapel - 1)
                (this.pak[id] ||= []).push([vorm, this.lijst[vorm].length, w]);
              this.lijst[vorm].push(w);
            }
        }
      });
    });
  }
  vulBak({ van, tot, l, r, vries, P: kanten }, nr) {
    const m = (l + r) / 2,
      { rand, top } = BAKHOOG;
    kanten.forEach((rij, kant) =>
      rij.forEach((id, i) => {
        const [vorm, b, h, d] = WAAR[id],
          [een, twee, patroon] = this.kleur(id, 0),
          vakb = (tot - van) / rij.length,
          maat = vorm === 'bol' ? 1.2 : vorm === 'lang' ? 1.4 : 1,
          half = (r - l) / 2 - (vries ? 0.12 : 0.08),
          nx = Math.floor((vakb - 0.12) / (b * (vorm === 'lang' ? 1.2 : 0.96))),
          nz = Math.floor(half / (d * (vorm === 'lang' ? 0.95 : 0.93)));
        for (let j = 0; j < nx; j++)
          for (let k = 0; k < nz; k++) {
            const e = nr * 911 + kant * 401 + i * 173 + j * 17 + k,
              u = (k + 0.5) / nz, // van de rand naar het midden
              x =
                van +
                vakb * i +
                0.06 +
                ((j + 0.5 + (vries ? 0 : (k % 2) * 0.3)) * (vakb - 0.12)) / (nx + (vries ? 0 : 0.3)),
              uit = kant ? r - 0.07 - u * half : l + 0.07 + u * half,
              hoek = kant ? 0 : Math.PI,
              stapel = vries ? 1 + Math.floor(toeval(e, 1) * (h > 0.09 ? 1.6 : 3.4)) : 1;
            for (let s = 0; s < stapel; s++) {
              const w = [
                x + (vries ? 0 : 0.012 * (toeval(e, 2) - 0.5)),
                vries ? VRIESHOOG - 0.03 + s * h : rand + (top - rand) * u + 0.012 + 0.02 * toeval(e, 4),
                uit,
                hoek +
                  (vries
                    ? (toeval(e + s, 5) - 0.5) * 0.14
                    : vorm === 'lang'
                      ? (toeval(e, 5) - 0.5) * 0.3
                      : toeval(e, 5) * 6),
                vries || vorm !== 'lang' ? 0 : 0.2,
                b * maat,
                h * maat,
                d * maat,
                een,
                twee,
                toeval(e, 6),
                patroon,
              ];
              if (j === nx >> 1 && k === nz >> 1 && s === stapel - 1)
                (this.pak[id] ||= []).push([vorm, this.lijst[vorm].length, w]);
              this.lijst[vorm].push(w);
            }
          }
      }),
    );
  }
  /** je pakt iets: het gaat van de plank en vliegt in je wagentje */
  neem(id, l, r) {
    const [vorm, i, w] = this.pak[id].reduce((a, b) =>
      Math.hypot(b[2][0] - l, b[2][2] - r) < Math.hypot(a[2][0] - l, a[2][2] - r) ? b : a,
    );
    this.vast[vorm].setMatrixAt(i, X.makeScale(0, 0, 0));
    this.vast[vorm].instanceMatrix.needsUpdate = true;
    (this.weg ||= []).push([vorm, i, w]);
    (this.vlucht ||= {})[id] = [this.tijd, w.slice(0, 3)];
  }
  /** de schappen weer vol */
  bijvullen() {
    for (const [vorm, i, w] of this.weg || []) {
      this.zet(this.vast[vorm], i, w);
      this.vast[vorm].instanceMatrix.needsUpdate = true;
    }
    this.weg = [];
    this.vlucht = {};
  }
  /** blik = waar jij staat, in maten van de winkel */
  tik(dt) {
    this.tijd += dt;
    const { W, eigen: e, tijd: tt } = this,
      { wagen, kassa } = W,
      per = Object.fromEntries(SOORT.map((s) => [s, []])),
      ding = (id, x, y, z, h, zaad = 0) => {
        const [vorm, b, hg, d] = WAAR[id],
          [een, twee, patroon] = this.kleur(id, 0);
        per[vorm].push([x, y, z, h, 0, b, hg, d, een, twee, zaad || 0.4, patroon]);
      },
      inKar = ([l, r, h], i, x = -0.2) => {
        // drie naast elkaar, twee rijen
        const [a, b] = [x + (i % 3) * 0.24, i > 2 ? 0.11 : -0.11],
          [c, s] = [Math.cos(h), Math.sin(h)];
        return [l + a * c - b * s, 0.565, r + a * s + b * c];
      };
    e.uKlok.value = tt;
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    // de wagentjes: de rij, de jouwe en die van twee klanten
    const zetKar = (i, l, r, h) =>
      this.karren.setMatrixAt(i, X.compose(P.set(l, 0, r), Q.setFromEuler(E.set(0, -h, 0)), SC.setScalar(1)));
    RIJTJE.forEach((r, i) => zetKar(i, i || !wagen ? 2.15 : 0, i || !wagen ? r : -50, Math.PI / 2));
    if (wagen) zetKar(RIJTJE.length, wagen.l, wagen.r, wagen.h);
    else zetKar(RIJTJE.length, 0, -50, 0);
    e.uKar.value.set(wagen?.l ?? 0, wagen?.r ?? 0, wagen?.h ?? 0, wagen ? 1 : 0);
    W.klanten.forEach((k) => {
      if (!k.kar) return;
      const p = [k.l + Math.cos(k.h) * 0.82, k.r + Math.sin(k.h) * 0.82, k.h];
      zetKar(RIJTJE.length + 1 + k.nr, ...p);
      ['brood', 'melk', 'wc-papier', 'chips'].forEach(
        (id, i) => i < 2 + k.nr * 2 && ding(id, ...inKar(p, i), -k.h, 0.3),
      );
    });
    this.karren.instanceMatrix.needsUpdate = true;
    // jouw boodschappen
    if (wagen)
      wagen.in.forEach((id, i) => {
        const doel = inKar([wagen.l, wagen.r, wagen.h], i),
          v = this.vlucht?.[id],
          q = v ? klem((tt - v[0]) / 0.5) : 1;
        if (kassa) {
          // over de band langs de scanner, en daarna klaar om in te pakken
          const bij = kassa.n - i, // 0 = aan de beurt
            y = BAND.hoog + 0.004;
          if (bij > 0) ding(id, 2.35 - (i % 3) * 0.21, y, KASSAS[0] + (i > 2 ? 0.13 : -0.11), 0.4 * i);
          else {
            const schuif = klem((kassa.t - 0.6) / 0.75 - kassa.n + 0.2);
            ding(id, BAND.scan + klem(-bij + 1 - schuif, 0, 5) * 0.235, y, KASSAS[0] + 0.02 * ((i % 3) - 1), 0.3 * i);
          }
        } else if (q < 1)
          ding(
            id,
            ...doel.map((d, j) => v[1][j] + (d - v[1][j]) * q + (j === 1 ? 0.5 * Math.sin(q * Math.PI) : 0)),
            -wagen.h + 3 * (1 - q),
          );
        else ding(id, ...doel, -wagen.h);
      });
    SOORT.forEach((s) => {
      const q = this.los[s];
      q.count = Math.min(LOS, per[s].length);
      for (let i = 0; i < q.count; i++) this.zet(q, i, per[s][i]);
      q.instanceMatrix.needsUpdate = true;
      for (const n of ['a_een', 'a_twee']) q.geometry.getAttribute(n).needsUpdate = true;
    });
    this.volk(tt);
  }
  volk(tt) {
    const { W, mensen: m } = this,
      U = this.eigen.uVolk.value;
    for (const k of W.klanten) {
      const [c, s] = [Math.cos(k.h), Math.sin(k.h)],
        // rechts van hem is de kant van het schap als hij de gang in loopt
        kant = Math.sign(k.kijkt || 1) * (c >= 0 ? 1 : -1),
        op = (a, b) => [k.l + a * c - b * s, k.r + a * s + b * c],
        hand = [null, null];
      if (k.kar) {
        for (const j of [0, 1]) {
          const [x, z] = op(0.33, j ? 0.2 : -0.2);
          hand[j] = [[x, 1.03, z], 1];
        }
      }
      if (k.reikt > 0) {
        const [x, z] = op(0.12, kant * 0.52),
          q = 0.5 + 0.5 * Math.sin(tt * 1.3 + k.nr);
        hand[kant > 0 ? 1 : 0] = [[x, 1.0 + 0.35 * q, z], k.reikt];
      }
      m.zet(k.nr, {
        l: k.l,
        r: k.r,
        h: k.h,
        stap: k.stap,
        loopt: k.loopt,
        draai: -kant * 0.9 * k.reikt,
        buig: 0.012 * Math.sin(tt * 1.4 + k.nr),
        hand,
      });
      U[k.nr].set(k.l, k.r, 1);
    }
    [0, 1].forEach((i) => {
      const l = BAND.scan,
        r = KASSAS[i] - 0.5,
        bezig = !i && W.kassa && W.kassa.n < STUKS,
        q = bezig ? Math.sin(((W.kassa.t - 0.6) / 0.75) * 2 * Math.PI) : 0;
      m.zet(5 + i, {
        l,
        r,
        h: Math.PI / 2,
        draai: bezig ? 0 : 0.5 * Math.sin(tt * 0.4 + i * 2),
        knik: bezig ? 0.35 : 0.05,
        buig: 0.03 + 0.01 * Math.sin(tt * 1.3 + i),
        hand: [
          [[l + 0.14 + 0.12 * q, BAND.hoog + 0.07, r + 0.36], 1],
          [[l - 0.16 + 0.1 * q, BAND.hoog + 0.06, r + 0.33], 1],
        ],
      });
      U[5 + i].set(l, r, 1);
    });
    m.klaar();
  }
  /** vlak voor het tekenen: waar is het oog, in maten van de winkel */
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
