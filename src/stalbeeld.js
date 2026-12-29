// De melkstal in beeld: buislampen, daglicht door het gaas en de nok, koeien die lopen, en melkglazen die vollopen. De vormen
// staan in stalvorm.js, wat er gebeurt in stal.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { KOP, LICHT } from './glsl.js';
import { DEUR, EERSTE, KOEIEN, MAAT, plekL, PLEKKEN, PUT, SPUL, stand, STAP } from './stal.js';
import { DWARS, GLAS, K, LAMPEN, melkstel, stal3d } from './stalvorm.js';

const f = (q) => (q < 0 ? `(${q.toFixed(3)})` : q.toFixed(3)),
  { diep: D, half: H, links: GL, rechts: GR, nok: N, nokr: NR, deur: DB, deurhoog: DH } = MAAT,
  { van: PV, tot: PT, half: PH, hoog: PY } = PUT;
/** liggende koeien in het stro: plek, richting, vlekken */
const LIGT = [
  [17.6, -5.2, 0.5],
  [21.4, -5.4, 2.6],
  [18.8, 5.3, -2.4],
  [22.8, 5.2, -0.6],
];
/** wat de lamp laat zien: rood, oranje, wit of groen */
const SEIN = { vies: 1, schoon: 2, melkt: 3, klaar: 4 };

const GLSL = `
  uniform mat4 uHuis;
  uniform vec3 uOogK,uZonK;
  uniform float uVul[8],uSein[8],uPeil,uKlok;
  uniform vec4 uKoe[${KOEIEN + LIGT.length}];
  float dakh(float r){return r<${f(NR)}?${f(N)}-${f((N - GL) / (H + NR))}*(${f(NR)}-r):${f(N)}-${f((N - GR) / (H - NR))}*(r-${f(NR)});}
  float vak(vec2 p,vec4 v,float w){
    vec2 q=abs(p-vec2(v.x+v.y,v.z+v.w)*.5)-vec2(v.y-v.x,v.w-v.z)*.5;
    return 1.-smoothstep(-w*.6,w,length(max(q,0.))+min(max(q.x,q.y),0.));
  }
  // zon door de open deur en door de nok
  float zonin(vec3 p){
    float a=0.;
    if(uZonK.x<-.01){
      float d=-p.x/uZonK.x;
      vec3 e=p+uZonK*d;
      a=smoothstep(.03,-.03,abs(e.z)-${f(DB)})*smoothstep(.03,-.03,e.y-${f(DH)});
    }
    if(uZonK.y>.05){
      vec3 e=p+uZonK*max(${f(N - 0.12)}-p.y,0.)/uZonK.y;
      a+=smoothstep(.06,-.06,abs(e.z-${f(NR)})-.5)*step(0.,e.x)*step(e.x,${f(D)})*(.55+.45*smoothstep(.02,.06,abs(fract(e.x/1.25)-.5)));
    }
    return min(a,1.)*(1.-.95*uRegen);
  }
  void lamp(vec3 d,vec3 n,vec3 R,vec3 c,float ruw,inout vec3 L,inout vec3 W){
    float q=dot(d,d)+.12,s=inversesqrt(q);
    d*=s;
    // een lange lamp wordt minder snel zwakker dan een punt
    c*=s*s/(s+.35)*(.35+.65*max(d.y,0.));
    L+=c*max(dot(n,d)*.82+.18,0.);
    W+=c*pow(max(dot(R,d),0.),ruw)*2.;
  }
  vec3 stallicht(vec3 p,vec3 n,vec3 V,vec3 k,float glans,float ruw,float ao){
    vec3 R=reflect(-V,n),L=mix(vec3(.13,.115,.10),vec3(.19,.205,.215),n.y*.5+.5),W=vec3(0.);
    ${LAMPEN.map(([a, b, r, y]) => `lamp(vec3(clamp(p.x+R.x*.6,${f(a)},${f(b)}),${f(y)},${f(r)})-p,n,R,vec3(2.3,2.4,2.45),ruw,L,W);`).join('\n    ')}
    lamp(vec3(${f(DWARS[0])},${f(DWARS[3])},clamp(p.z+R.z*.6,${f(DWARS[1])},${f(DWARS[2])}))-p,n,R,vec3(2.2,2.3,2.35),ruw,L,W);
    // daglicht: door het gaas opzij, door de nok en door de deur
    for(int i=0;i<2;i++){
      float s=i==0?-1.:1.,y=i==0?2.55:2.08;
      vec3 d=vec3(0.,y-p.y,s*${f(H)}-p.z);
      float q=length(d)+.25;
      d/=q;
      vec3 c=vec3(1.05,1.18,1.3)*(i==0?1.2:.8)/q;
      L+=c*max(dot(n,d)*.7+.3,0.);
      W+=c*pow(max(dot(R,normalize(d+vec3(R.x,0.,0.))),0.),ruw*.5)*.7;
    }
    {
      vec3 d=vec3(0.,${f(N)}-p.y,${f(NR)}-p.z);
      float q=length(d)+.3;
      d/=q;
      vec3 c=vec3(1.9,2.05,2.2)/q;
      L+=c*max(dot(n,d)*.7+.3,0.);
      W+=c*pow(max(dot(R,normalize(d+vec3(R.x,0.,0.))),0.),ruw*.5)*.6;
      d=vec3(-.1,1.6,clamp(p.z,-1.6,1.6))-p;
      q=dot(d,d)+.8;
      d/=sqrt(q);
      c=vec3(9.,9.5,10.)/q*max(-d.x,0.);
      L+=c*max(dot(n,d)*.75+.25,0.);
      W+=c*pow(max(dot(R,d),0.),ruw*.4);
    }
    // donkerder in hoeken, in de put en onder spullen en koeien
    float op=p.x>${f(PV)}&&(abs(p.z)>${f(PH - 0.02)}||p.x>${f(PT - 0.02)})?${f(PY)}:0.;
    vec3 e=vec3(min(p.x+.1,${f(D)}-p.x),p.y-op,${f(H)}-abs(p.z)),an=abs(n);
    if(op==0.&&p.x>${f(PV)})e.z=${f(PH)}-abs(p.z);
    vec3 s=mix(vec3(.5),vec3(1.),smoothstep(vec3(0.),vec3(.8),e));
    ao*=mix(s.x,1.,an.x)*mix(s.y,1.,an.y)*mix(s.z,1.,an.z);
    if(n.y>.5&&p.y<op+.12){
      if(op>0.)for(int i=0;i<${KOEIEN + LIGT.length};i++){
        vec4 q=uKoe[i];
        vec2 a=p.xz-q.xy;
        if(dot(a,a)>3.6)continue;
        a=vec2(a.x*q.z+a.y*q.w,a.y*q.z-a.x*q.w);
        ao*=1.-.62*smoothstep(1.25,.25,length((a-vec2(-.05,0.))/vec2(1.05,.52)));
      }
      else{${Object.values(SPUL)
        .map((v) => `ao*=1.-.55*vak(p.xz,vec4(${v.map(f)}),.4);`)
        .join('')}}
    }
    float zon=max(dot(n,uZonK),0.);
    if(zon>0.)zon*=zonin(p+n*.01);
    vec3 z=vec3(9.5,8.,6.),c=k*(L*ao+z*zon)+W*glans*ao+glans*z*zon*pow(max(dot(R,uZonK),0.),ruw);
    return c+L*glans*pow(1.-max(dot(n,V),0.),4.)*.3*ao;
  }
  vec4 uit(vec3 c,vec3 p){
    // een beetje stof in de lucht
    float l=length(p-uOogK);
    return vec4(afwerking((c+vec3(.0045,.0048,.0047)*l)*.38),236./255.);
  }
`;
const vert = (inn, uit, extra, plek, norm) =>
  KOP +
  `
    in vec3 position;${inn}
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    out vec3 vL,vN;${uit}
    void main(){
      vec3 p=${plek},n=${norm};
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
    in vec3 vL,vN;
    flat in int vK;
    out vec4 o;
    float naad(float a,float w){
      float f=fwidth(a),d=abs(fract(a)-.5)-.5+w;
      return smoothstep(-f,f,d)*clamp(1.6-f*3.,0.,1.);
    }
    float halm(vec2 p){
      float a=0.;
      for(int i=0;i<4;i++){
        float e=float(i),g=e*1.9+texture(tRuis,p*.13+e*.31).r*5.;
        vec2 q=mat2(cos(g),sin(g),-sin(g),cos(g))*p;
        a=max(a,texture(tRuis,vec2(q.x*.35+e*.17,q.y*4.6)).r);
      }
      return a;
    }
    void licht(vec3 c){o=vec4(afwerking(c),236./255.);}
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=texture(tRuis,m*.21).r,fijn=texture(tRuis,m*2.3).r;
      int plek=int(clamp(floor((p.x-${f(EERSTE + GLAS.dl)})/${f(STAP)}+.5),0.,${f(PLEKKEN - 1)}))+(p.z>0.?${PLEKKEN}:0);
      if(vK==${K.LAMP}){licht(vec3(3.4,3.5,3.5));return;}
      if(vK==${K.NOK}){
        float s=.6+.4*smoothstep(.02,.05,abs(fract(p.x/1.25)-.5));
        licht(mix(vec3(1.5,1.65,1.8),vec3(2.6,2.4,2.),pow(max(dot(-V,uZonK),0.),4.))*s*(.8+.3*vuil));
        return;
      }
      if(vK==${K.GAAS}){
        // winddoek: fijn geweven, met de lucht en het groen er vaag achter
        vec2 w=abs(fract(p.xy*vec2(28.,28.))-.5);
        float z=clamp(1.3-fwidth(p.x*28.)*1.6,0.,1.),h=smoothstep(1.7,2.6,p.y+.25*texture(tRuis,vec2(p.x*.08,.2)).r);
        vec3 c=mix(vec3(.42,.55,.30),vec3(1.15,1.3,1.42),h)*(.86+.2*vuil);
        c*=1.-.45*z*smoothstep(.36,.46,max(w.x,w.y))-.5*naad(p.x/2.5,.012);
        licht(c*.62);
        return;
      }
      if(vK==${K.BUITEN}){
        float h=texture(tRuis,vec2((p.x+p.z)*.2,.4)).r;
        vec3 c=mix(vec3(.80,.77,.70)*(.8+.3*fijn),vec3(.32,.45,.16)*(.7+.6*vuil),smoothstep(.75,.85,p.y));
        c=mix(c,vec3(1.35,1.5,1.62),smoothstep(-.04,.04,p.y-1.75-.45*h));
        licht(c*.8);
        return;
      }
      if(vK==${K.FLAP}){
        float q=pow(1.-abs(dot(n,V)),3.);
        licht(mix(vec3(.62,.74,.70),vec3(1.1,1.2,1.2),smoothstep(1.2,2.3,p.y+fijn*.3))*(.62+.25*vuil+.5*q));
        return;
      }
      if(vK==${K.SEIN}){
        float s=uSein[plek],aan=s>2.5&&s<3.5?.55+.45*sin(uKlok*5.):1.;
        vec3 c=s<.5?vec3(.05):s<1.5?vec3(1.3,.015,.008):s<2.5?vec3(1.35,.36,.004):s<3.5?vec3(1.7,1.9,2.1)*aan:vec3(.015,.80,.07);
        licht(c*(.7+.3*abs(dot(n,V))));
        return;
      }
      if(vK==${K.GLAS}){
        float vul=uVul[plek],h=(p.y-${f(GLAS.y0)})/${f(GLAS.y1 - GLAS.y0)},stroomt=uSein[plek]>2.5&&uSein[plek]<3.5?1.:0.;
        float golf=vul+stroomt*.012*sin(uKlok*9.+atan(p.z,p.x)*3.+p.x*40.);
        if(vul>.004&&h<golf){
          k=vec3(.90,.885,.84);
          // schuim bovenop
          k*=1.-.10*smoothstep(.05,.0,golf-h)*fijn;
          glans=.10;ruw=60.;
          o=uit(stallicht(p,n,V,k,glans,ruw,.95)*1.05,p);
          return;
        }
        // leeg glas: donker, met een spiegeling, en een straaltje melk dat erin loopt
        k=vec3(.20,.24,.24);
        k=mix(k,vec3(.8),stroomt*smoothstep(.35,.62,texture(tRuis,vec2(p.x*9.+p.z*7.,p.y*1.3+uKlok*1.4)).r)*.6);
        k=mix(k,vec3(.5),naad(h*10.,.05)*.5);
        glans=.7;ruw=70.;
      } else if(vK==${K.PEIL}){
        float h=(p.y-.56)/1.4;
        k=h<uPeil?vec3(.92,.90,.85):vec3(.10,.12,.12);
        k=mix(k,vec3(.02),naad(h*14.,.05)*.8);
        glans=.2;
      } else if(vK==${K.VLOER}){
        k=vec3(.30,.295,.28)*(.62+.5*vuil+.25*fijn);
        k*=1.-.5*max(naad(p.x/4.1,.0022),naad(p.z/3.6+.5,.0025));
        // nat van het spuiten
        float nat=smoothstep(.40,.62,texture(tRuis,p.xz*.17+.4).r+(p.x>${f(PV)}?.22:-.02));
        k*=1.-.38*nat;
        glans=mix(.04,.42,nat);ruw=mix(16.,70.,nat);
        n=normalize(n+vec3(fijn-.5,0.,texture(tRuis,p.zx*2.3).r-.5)*.05*nat);
      } else if(vK==${K.MAT}){
        // rubber mat met noppen, en een beetje koe
        vec2 q=fract(p.xz*14.)-.5;
        float z=clamp(1.4-fwidth(p.x*14.)*2.,0.,1.);
        k=vec3(.052,.054,.056)*(.75+.6*vuil)*(1.+.5*z*smoothstep(.34,.2,length(q)));
        float v=smoothstep(.60,.72,texture(tRuis,p.xz*.43).r+.1*fijn);
        k=mix(k,vec3(.085,.062,.030),v*.8);
        glans=.10;ruw=22.;
      } else if(vK==${K.TEGEL}){
        vec2 u=vec2(an.x>.6?p.z:p.x,p.y+.012)/vec2(.2,.1455);
        k=vec3(.66,.68,.67)*(.86+.12*texture(tRuis,floor(u)*.37).r+.08*vuil);
        k=mix(k,vec3(.24,.23,.21),max(naad(u.x,.02),naad(u.y,.027)));
        k*=mix(.62,1.,smoothstep(0.,.22,p.y+.1*fijn));
        glans=.16;ruw=50.;
      } else if(vK==${K.STRO}){
        float h=halm(p.xz*1.3);
        k=mix(vec3(.20,.13,.05),vec3(.60,.44,.18),smoothstep(.45,.85,h))*(.62+.6*vuil);
        k=mix(k,vec3(.10,.07,.035),smoothstep(.60,.78,texture(tRuis,p.xz*.16+.3).r)*.5);
        n=normalize(n+vec3(h-.5,0.,fijn-.5)*.5);
        ao=.6+.5*smoothstep(.5,.85,h);
      } else if(vK==${K.WAND}||vK==${K.DAK}){
        float d=vK==${K.DAK}?1.:0.,u=(d>.5||an.z>.6?p.x:p.z)*(d>.5?5.6:4.),z=clamp(1.5-fwidth(u)*2.5,0.,1.);
        n=normalize(n+vec3(an.x>.6?0.:1.,0.,an.x>.6?1.:0.)*cos(u*6.283)*z*(d>.5?.32:.12));
        k=(d>.5?vec3(.43,.44,.43):vec3(.52,.535,.51))*(.74+.36*vuil+.08*fijn);
        k*=1.-.25*z*smoothstep(.40,.5,abs(fract(u)-.5));
        glans=.05;ruw=18.;
      } else if(vK==${K.BETON}){
        k=vec3(.40,.39,.36)*(.66+.42*vuil+.22*fijn)*mix(.65,1.,smoothstep(0.,.7,p.y+vuil*.3));
        k*=1.-.4*naad((an.x>.6?p.z:p.x)/2.45,.003);
      } else if(vK==${K.BUIS}){
        k=vec3(.36,.37,.375)*(.72+.45*texture(tRuis,(m+p.xz)*3.).r);
        glans=.36;ruw=26.;
      } else if(vK==${K.RVS}){
        // geborsteld staal spiegelt de lampen en de vloer
        float b=texture(tRuis,vec2(p.z*.7,p.y*6.+p.x*6.)).r;
        vec3 R=reflect(-V,n);
        k=mix(vec3(.12,.115,.105),vec3(.40,.42,.435),smoothstep(-.12,.38,R.y+.14*(b-.5)))*(.84+.3*b);
        k*=1.-.35*smoothstep(.25,.0,abs(R.y+.02));
        glans=.60;ruw=38.;
      } else if(vK==${K.HOUT}){
        float a=texture(tRuis,vec2(p.x*.14,p.y*3.1+p.z*2.)).r;
        k=vec3(.36,.25,.14)*(.6+.5*a+.25*fijn);
      } else if(vK==${K.RUBBER}){k=vec3(.022)*(.8+.4*fijn);glans=.10;ruw=30.;}
      else if(vK==${K.DEUR}){k=vec3(.035,.13,.065)*(.72+.45*vuil)*(1.-.45*naad(p.z*6.2,.045));glans=.05;}
      else if(vK==${K.BLIK}){k=vec3(.70,.70,.67)*(.82+.25*vuil);glans=.05;}
      else if(vK==${K.KAST}){k=vec3(.10,.22,.36)*(.85+.25*fijn);glans=.14;ruw=36.;}
      else if(vK==${K.GROEN}){k=vec3(.05,.30,.11)*(.85+.25*fijn);glans=.18;ruw=36.;}
      else if(vK==${K.WATER}){n=normalize(n+vec3(texture(tRuis,p.xz*2.+uTijd*.05).r-.5,0.,texture(tRuis,p.zx*2.-uTijd*.04).r-.5)*.12);k=vec3(.09,.12,.12);glans=.9;ruw=110.;}
      o=uit(stallicht(p,n,V,k,glans,ruw,ao),p);
    }
  `;
const koeFrag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE,vK;
    in vec2 vU;
    uniform float uVlek;
    out vec4 o;
    void main(){
      vec3 N=normalize(vN),V=normalize(uOogK-vL),p=vL,e=vE;
      if(dot(N,V)<0.)N=-N;
      float h1=texture(tRuis,e.xy*vec2(1.9,.6)+e.zz*.7).r-.5,h2=texture(tRuis,(e.zy+e.xx)*4.7).r-.5,h3=texture(tRuis,vec2(e.x*1.3+e.z,e.y*.5)*19.).r-.5;
      // elke koe haar eigen vlekken
      float w=vK.r-.5+h1*.05+h2*.02+uVlek*(texture(tRuis,vec2(e.x+e.z*1.2,e.y)*.36+uVlek*7.).r-.5),b=max(fwidth(vK.r)*.8,.012);
      vec3 wit=vec3(.66,.61,.53)*(1.+h1*.16+h3*.16),kl=mix(vec3(.018,.015,.013),vec3(.125,.044,.021),vU.y)*(1.+h1*.7+h2*.6+h3*.7);
      vec3 a=mix(wit,kl,smoothstep(-b,b,w));
      a=mix(a,vec3(.54,.33,.27),vK.b);
      a=mix(a,vec3(.030,.025,.022),smoothstep(.35,.65,vU.x));
      a=mix(a,a*vec3(.62,.48,.34),smoothstep(.6,.1,e.y)*.6);
      o=uit(stallicht(p,N,V,a,.03,11.,vK.g),p);
    }
  `;

export class Stalbeeld {
  /** W = wat er gebeurt, uit stal.js */
  constructor(M, W) {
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
    this.eigen = {
      uHuis: { value: this.terug },
      uOogK: { value: this.oog },
      uZonK: { value: M.U.uZon.value.clone().transformDirection(this.terug) },
      uVul: { value: Array(8).fill(0) },
      uSein: { value: Array(8).fill(0) },
      uPeil: { value: 0 },
      uKlok: { value: 0 },
      uKoe: { value: Array.from({ length: KOEIEN + LIGT.length }, () => new T.Vector4(0, 99, 1, 0)) },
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
    };
    const vast = mat(vert('in vec3 a_n;in float a_k;', 'flat out int vK;', 'vK=int(a_k+.5);', 'position', 'a_n'), frag);
    erbij(stal3d().klaar(), vast);
    // per plek een melkstel aan de haak en een aan de koe; steeds is er een van de twee te zien
    this.stel = [-1, 1].flatMap((kant) => {
      const [los, aan] = [0, 1].map((w) => melkstel(kant, w, stand(kant, 0)).klaar());
      return Array.from({ length: PLEKKEN }, (_, i) =>
        [los, aan].map((v) => {
          const q = erbij(v, vast);
          q.position.x = plekL(i) - EERSTE;
          return q;
        }),
      );
    });
    const koeVert = vert(
      'in vec2 a_u;in vec4 a_n,a_k;uniform float uNek,uKauw,uLoop,uPas,uStaart;',
      'out vec3 vK,vE;out vec2 vU;',
      `
        vK=a_k.rgb;vU=a_u;vE=p;
        // poten: schuin tegenover elkaar tegelijk naar voren
        float been=smoothstep(.72,.12,p.y)*uPas,f=uLoop+(p.x*p.z>0.?0.:3.1416);
        p.x+=been*.20*sin(f);
        p.y+=been*.10*max(cos(f),0.)*smoothstep(.6,.1,vE.y);
        // de nek knikt en de staart zwiept
        float b=smoothstep(.52,1.,vE.x)*smoothstep(.55,.9,vE.y);
        vec2 s=vec2(.58,1.10),r=p.xy-s;
        float c=cos(uNek*b),t=sin(uNek*b);
        p.xy=s+vec2(c*r.x+t*r.y,-t*r.x+c*r.y);
        n.xy=vec2(c*n.x+t*n.y,-t*n.x+c*n.y);
        p.z+=uKauw*b*.02+uStaart*smoothstep(-.98,-1.06,vE.x)*smoothstep(1.2,.5,vE.y)*.22;
      `,
      'position*.001',
      'a_n.xyz',
    );
    const koe = (soort, i) => {
      const u = {
          uNek: { value: 0 },
          uKauw: { value: 0 },
          uLoop: { value: i },
          uPas: { value: 0 },
          uStaart: { value: 0 },
          uVlek: { value: 0.22 + 0.11 * ((i * 5) % 8) },
        },
        q = erbij(M.D.geo[`koe${soort}_0`], mat(koeVert, koeFrag, u));
      return { q, u };
    };
    this.koeien = Array.from({ length: KOEIEN }, (_, i) => koe(i % 3 === 1 ? 4 : 1, i));
    LIGT.forEach(([l, r, h], i) => {
      const { q } = koe(5, i + 3);
      q.position.set(l, PY, r);
      q.rotation.y = -h;
      this.eigen.uKoe.value[KOEIEN + i].set(l, r, Math.cos(h), Math.sin(h));
    });
  }
  tik(dt) {
    this.tijd += dt;
    const { W, tijd: t, eigen: e } = this;
    e.uKlok.value = t;
    e.uPeil.value = 0.12 + 0.8 * Math.min(1, W.liter / 230);
    e.uSein.value.fill(0);
    W.koeien.forEach((k, i) => {
      const { q, u } = this.koeien[i];
      q.visible = k.staat !== 'weg';
      const y = Math.abs(Math.sin(u.uLoop.value)) * 0.02 * k.loopt;
      q.position.set(k.l, PY + y, k.r);
      q.rotation.y = -k.h;
      u.uLoop.value += dt * 5.6 * k.loopt;
      u.uPas.value = k.loopt;
      u.uNek.value = 0.12 + 0.07 * Math.sin(t * 0.7 + i * 2.1) + 0.06 * k.loopt * Math.sin(u.uLoop.value * 2);
      u.uKauw.value = Math.sin(t * 5.2 + i * 1.7) * (k.loopt ? 0 : 0.6);
      // af en toe een zwiep met de staart
      u.uStaart.value = Math.sin(t * 4.1 + i) * Math.max(0, Math.sin(t * 0.45 + i * 1.9)) ** 3;
      e.uKoe.value[i].set(q.visible ? k.l : 99, k.r, Math.cos(k.h), Math.sin(k.h));
      if (!(k.staat in SEIN)) return;
      const p = (k.kant > 0 ? PLEKKEN : 0) + k.i;
      e.uSein.value[p] = SEIN[k.staat];
      e.uVul.value[p] = k.melk / 16.5;
    });
    // is de koe weg, dan loopt het glas leeg naar de tank
    this.stel.forEach(([los, aan], p) => {
      aan.visible = e.uSein.value[p] === SEIN.melkt;
      los.visible = !aan.visible;
      if (!e.uSein.value[p]) e.uVul.value[p] = Math.max(0, e.uVul.value[p] - dt * 0.35);
    });
  }
  /** vlak voor het tekenen: waar is het oog, in maten van de stal */
  bij(p) {
    this.oog.copy(p).applyMatrix4(this.terug);
    this.g.updateMatrixWorld(true);
  }
}
