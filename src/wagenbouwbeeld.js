// De wagenbouw in beeld: de hal, de wagen met vuil en natte verf, de kraan en de straal. De vormen staan in wagenbouwvorm.js en
// bouw/bakwagen.py, wat er gebeurt in wagenbouw.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { LAK, OPBOUW, zetDelen } from './bakwagen.js';
import { KOP, LICHT } from './glsl.js';
import { t } from './taal.js';
import { SOORTEN } from './voertuig.js';
import { BOK, DEUR, MAAT, SPUL, VAKJES, WAGEN } from './wagenbouw.js';
import { BORD, brug, hal, K, kabel, KLEUR, LAMPEN, lans, pijl, pistool, PUNT, RAAM, raam } from './wagenbouwvorm.js';

const f = (q) => (q < 0 ? `(${q.toFixed(3)})` : q.toFixed(3)),
  { diep: D, links: A, rechts: B, hoog: H, deur, deurhoog: DH } = MAAT,
  LETTER = 'Overpass, "Segoe UI", sans-serif',
  KL = Object.values(KLEUR),
  GRONDVERF = [0.2, 0.2, 0.19], // een losse kipbak komt grijs binnen
  DRUPPELS = 260,
  /** daken van licht: midden naar binnen en naar rechts */
  KOEPEL = [-8.6, -2.9, 2.6, 7.5, 12].map((r) => [8.2, r]);

const LICHTIN = `
  uniform mat4 uHuis;
  uniform vec3 uOogK,uZonK;
  uniform float uKlok,uNat;
  uniform vec4 uLast[4];
  float vak(vec2 p,vec4 v,float w){
    vec2 q=abs(p-vec2(v.x+v.y,v.z+v.w)*.5)-vec2(v.y-v.x,v.w-v.z)*.5;
    return 1.-smoothstep(-w*.6,w,length(max(q,0.))+min(max(q.x,q.y),0.));
  }
  float gat(vec2 p,vec4 v,float w){
    vec2 q=min(p-v.xz,v.yw-p);
    return smoothstep(-w,w,min(q.x,q.y));
  }
  /** zon door de open deur, de ramen en de lichtstraten */
  float zon(vec3 p){
    if(uZonK.y<.02)return 0.;
    float l=0.;
    if(uZonK.x<-.03){
      float t=-p.x/uZonK.x;
      vec2 q=vec2(p.z,p.y)+vec2(uZonK.z,uZonK.y)*t;
      l+=gat(q,vec4(${[-deur, deur, 0, DH].map(f)}),.012+t*.010);
      ${RAAM.r.map((v) => `l+=gat(q,vec4(${[...v, ...RAAM.y].map(f)}),.012+t*.010);`).join('\n      ')}
    }
    {
      float t=(${f(H)}-p.y)/uZonK.y;
      vec2 q=p.xz+uZonK.xz*t;
      ${KOEPEL.map(([x, r]) => `l+=.7*gat(q,vec4(${[x - 5, x + 5, r - 0.55, r + 0.55].map(f)}),.05+t*.012);`).join('\n      ')}
    }
    return min(l,1.);
  }
  vec3 hallicht(vec3 p,vec3 n,vec3 V,vec3 k,float glans,float ruw,float ao){
    float dag=smoothstep(-.05,.25,uZonK.y);
    vec3 R=reflect(-V,n),L=mix(vec3(.30,.29,.27),vec3(.42,.43,.44),n.y*.5+.5)*(.8+.35*dag),W=vec3(0.);
    vec2 LP[${LAMPEN.length}];
    ${LAMPEN.map(([l, r], i) => `LP[${i}]=vec2(${f(l)},${f(r)});`).join('')}
    for(int i=0;i<${LAMPEN.length};i++){
      vec3 d=vec3(LP[i].x+clamp(p.x-LP[i].x,-.69,.69),5.97,LP[i].y)-p;
      float q=dot(d,d)+.3;
      d/=sqrt(q);
      vec3 c=vec3(12.5,12.3,11.6)/q*max(d.y+.08,0.);
      L+=c*max(dot(n,d)*.86+.14,0.);
      W+=c*pow(max(dot(R,d),0.),ruw)*3.;
    }
    // daglicht door de open deur
    {
      vec3 d=vec3(-.1,clamp(p.y,.2,${f(DH - 0.2)}),clamp(p.z,${f(-deur)},${f(deur)}))-p;
      float q=dot(d,d)+.7;d/=sqrt(q);
      vec3 c=vec3(9.,10.,11.)*dag/q*max(-d.x,0.);
      L+=c*max(dot(n,d)*.8+.2,0.);W+=c*pow(max(dot(R,d),0.),ruw*.3);
    }
    float z=zon(p+n*.02)*max(dot(n,uZonK),0.);
    L+=vec3(8.,7.,5.4)*z;
    W+=vec3(7.,6.,4.6)*z*pow(max(dot(R,uZonK),0.),ruw)*2.;
    vec3 e=vec3(min(p.x+.02,${f(D)}-p.x),min(p.y,${f(H)}-p.y),min(p.z-${f(A)},${f(B)}-p.z)),an=abs(n);
    vec3 s=mix(vec3(.55),vec3(1.),smoothstep(vec3(0.),vec3(.9),e));
    ao*=mix(s.x,1.,an.x)*mix(s.y,1.,an.y)*mix(s.z,1.,an.z);
    vec3 c=k*L*ao+W*glans*ao;
    c+=k*vec3(.07,.065,.06)*ao;
    return c+L*glans*pow(1.-max(dot(n,V),0.),4.)*.3*ao;
  }
  /** wat er in glimmende lak en op een natte vloer weerkaatst */
  vec3 spiegelhal(vec3 p,vec3 R,float wazig){
    float h=smoothstep(-.3,.9,R.y),l=0.;
    vec3 c=mix(vec3(.13,.125,.12),vec3(.34,.34,.34),h);
    if(R.y>.02){
      vec3 s=p+R*((5.97-p.y)/R.y);
      if(p.y<5.9){
        ${LAMPEN.map(([l, r]) => `l+=vak(s.xz,vec4(${[l - 0.69, l + 0.69, r - 0.11, r + 0.11].map(f)}),.05+wazig);`).join('\n        ')}
      }
      vec3 q=p+R*((${f(H)}-p.y)/R.y);
      float dag=smoothstep(-.05,.25,uZonK.y);
      ${KOEPEL.map(([x, r]) => `c+=vec3(1.5,1.7,1.9)*dag*vak(q.xz,vec4(${[x - 5, x + 5, r - 0.55, r + 0.55].map(f)}),.1+wazig);`).join('\n      ')}
    }
    if(R.x<-.02){
      vec3 q=p+R*(-p.x/R.x);
      c=mix(c,vec3(1.5,1.6,1.7),vak(q.zy,vec4(${[-deur, deur, 0, DH].map(f)}),.05+wazig)*smoothstep(-.05,.25,uZonK.y));
    }
    return c+vec3(6.,5.9,5.6)*l;
  }
  vec4 uit(vec3 c){return vec4(afwerking(c*.36),236./255.);}
`;
const vert =
  KOP +
  `
    in vec3 position,a_n;
    in float a_k;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    out vec3 vL,vN,vE;
    flat out int vK;
    void main(){
      vec4 w=modelMatrix*vec4(position,1.);
      vL=(uHuis*w).xyz;
      vN=mat3(uHuis)*(mat3(modelMatrix)*a_n);
      vE=position;
      vK=int(a_k+.5);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
const frag =
  KOP +
  LICHT +
  LICHTIN +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D tBord;
    out vec4 o;
    const vec3 KL[${KL.length}]=vec3[${KL.length}](${KL.map(([c]) => `vec3(${c.map(f)})`)});
    const vec2 KG[${KL.length}]=vec2[${KL.length}](${KL.map(([, g, r]) => `vec2(${f(g)},${f(r)})`)});
    float naad(float a,float w){
      float f=fwidth(a),d=abs(fract(a)-.5)-.5+w;
      return smoothstep(-f,f,d)*clamp(1.6-f*3.,0.,1.);
    }
    vec3 lineair(vec3 c){return c*c*(.3*c+.7);}
    /** het terrein door de open deur: bestrating, de weg, een sloot en weiland */
    vec3 buitenbeeld(vec3 p,vec3 d){
      vec3 w=normalize(transpose(mat3(uHuis))*d);
      float az=atan(w.z,w.x),r=texture(tRuis,vec2(az*1.7,.31)).r*.65+texture(tRuis,vec2(az*7.,.7+w.y)).r*.35;
      vec3 c=hem(lucht(normalize(vec3(w.x,max(w.y,.015),w.z)),1.5));
      vec3 boom=afwerking(mix(vec3(.12,.17,.06),vec3(.36,.44,.19),smoothstep(.3,.7,texture(tRuis,vec2(az*6.,w.y*6.)).r)));
      c=mix(c,mix(boom,c,.25),smoothstep(.012,-.012,w.y-.004-.05*r*r));
      if(d.y<-.002){
        float ver=p.y/-d.y;
        vec2 g=p.xz+d.xz*ver;
        float l=-g.x;
        vec3 q=vec3(.36,.35,.33)*(.72+.42*texture(tRuis,g*.13).r+.12*texture(tRuis,g*1.9).g);
        q*=1.-.28*max(naad(g.x*2.5,.04),naad(g.y*2.5,.04))*smoothstep(16.,4.,ver);
        // parkeervakken
        q=mix(q,vec3(.62),smoothstep(.12,.05,abs(mod(g.y,3.4)-1.7))*step(9.,l)*step(l,15.)*.7);
        q=mix(q,vec3(.13,.21,.055)*(.7+.6*texture(tRuis,g*.9).r),step(22.,l));
        q=mix(q,vec3(.20)*(.85+.3*texture(tRuis,g*.4).r),step(24.5,l)*step(l,32.));
        q=mix(q,vec3(.16,.25,.06)*(.7+.6*texture(tRuis,g*.03).r),step(36.,l));
        q=afwerking(q*(.55+1.2*max(uZonK.y,0.)));
        c=mix(q,c*.5+boom*.5,smoothstep(120.,320.,ver));
      }
      return c;
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL);
      if(dot(n,V)<0.)n=-n;
      vec3 p=vL,k=vec3(.7),an=abs(n);
      float glans=0.,ruw=40.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float fijn=texture(tRuis,m*2.3).r,grof=texture(tRuis,m*.17).r;
      if(vK==${K.BUITEN}){o=vec4(buitenbeeld(p,-V),236./255.);return;}
      if(vK==${K.RUIT}){
        float fr=pow(1.-max(dot(n,V),0.),5.);
        o=vec4(mix(buitenbeeld(p,-V),vec3(.55),.06+.3*fr),236./255.);
        return;
      }
      if(vK==${K.LAMP}){o=vec4(afwerking(vec3(3.2,3.15,3.)),236./255.);return;}
      if(vK==${K.LICHT}){o=vec4(afwerking(vec3(1.7,.95,.06)*(.75+.35*n.y+.15*sin(uKlok*4.))),236./255.);return;}
      if(vK==${K.VLOER}){
        // gevlinderd beton: grote platen, olievlekken, gele lijnen en waar je spuit wordt het nat
        float v=texture(tRuis,p.xz*.41).g;
        k=vec3(.205,.200,.190)*(.70+.40*grof+.22*v+.10*fijn);
        k*=1.-.5*max(naad(p.x/5.47,.0016),naad((p.z-1.5)/5.2,.0016));
        k*=1.-.55*smoothstep(.66,.80,texture(tRuis,p.xz*.23+.37).b);
        float lijn=0.,slijt=.45+.55*smoothstep(.25,.55,texture(tRuis,p.xz*1.3).r);
        ${Object.values(BOK)
          .map(
            (r) =>
              `{vec2 q=abs(p.xz-vec2(${f(WAGEN.l + 1.32)},${f(r)}))-vec2(3.05,1.5);lijn=max(lijn,step(abs(max(q.x,q.y)),.04));}`,
          )
          .join('\n        ')}
        {vec2 q=abs(p.xz-vec2(${f(WAGEN.l + 0.3)},0.))-vec2(4.3,1.62);lijn=max(lijn,step(abs(max(q.x,q.y)),.05));}
        k=mix(k,vec3(.60,.36,.02),lijn*slijt*.9);
        ao*=1.-.72*vak(p.xz,vec4(${[WAGEN.l - 3.2, WAGEN.l + 4, -1.05, 1.05].map(f)}),.55);
        for(int i=0;i<3;i++)ao*=1.-uLast[i].z*vak(p.xz,vec4(uLast[i].y-2.7,uLast[i].y+2.7,uLast[i].x-1.15,uLast[i].x+1.15),.25+uLast[i].w);
        ${Object.values(SPUL)
          .map((v) => `ao*=1.-.55*vak(p.xz,vec4(${v.map(f)}),.3);`)
          .join('\n        ')}
        float nat=uNat*smoothstep(.75,.35,length((p.xz-vec2(${f(WAGEN.l)},-1.))/vec2(6.4,3.6))+.4*v),fr=mix(.02,.07,nat)+.5*pow(1.-max(dot(n,V),0.),5.);
        k*=1.-.45*nat;
        vec3 R=reflect(-V,n);
        R.xz+=(vec2(texture(tRuis,p.xz*.9).r,texture(tRuis,p.zx*.9+.5).r)-.5)*mix(.10,.03,nat);
        o=uit(hallicht(p,n,V,k,.05+.1*nat,30.,ao)*(1.-fr)+fr*spiegelhal(p,normalize(R),mix(.35,.04,nat))*mix(1.,ao,.6));
        return;
      }
      if(vK==${K.WAND}){
        if(p.y<1.){
          k=vec3(.30,.295,.28)*(.75+.35*grof+.14*fijn)*mix(.7,1.,smoothstep(0.,.5,p.y));
          k*=1.-.4*naad(m.x/3.,.003);
        } else {
          // witte stalen platen met ribbels
          float g=m.x/.25,s=abs(fract(g)-.5);
          k=vec3(.56,.57,.56)*(.90+.10*grof);
          k*=1.-.22*smoothstep(.36,.46,s)*clamp(1.5-fwidth(g)*2.5,0.,1.);
          k*=1.-.35*naad(m.x/1.,.006);
          k*=1.-.25*smoothstep(1.35,1.,p.y)*texture(tRuis,m*vec2(1.7,.3)).r;
        }
        glans=.015;
      } else if(vK==${K.DAK}){
        float dag=smoothstep(-.05,.25,uZonK.y),l=0.;
        ${KOEPEL.map(([x, r]) => `l=max(l,gat(p.xz,vec4(${[x - 5, x + 5, r - 0.55, r + 0.55].map(f)}),.02));`).join('\n        ')}
        float g=p.z/.3;
        k=vec3(.46,.47,.48)*(.8+.35*abs(fract(g)-.5)*clamp(1.6-fwidth(g)*2.,0.,1.));
        if(l>.5){o=uit(vec3(.35)+vec3(3.2,3.5,3.8)*dag*(.85+.25*abs(fract(g)-.5)));return;}
      } else if(vK==${K.HOUT}){
        vec2 u=an.y>.6?p.zx:an.x>.6?p.zy:p.xy;
        float a=texture(tRuis,vec2(u.x*4.,u.y*.55)).r,b=texture(tRuis,vec2(u.x*17.,u.y*2.)).r;
        k=vec3(.38,.25,.13)*(.55+.50*a+.25*b);glans=.03;
      } else if(vK==${K.BORD}){
        vec2 u=vec2((p.x-${f(BORD.x0)})/${f(BORD.x1 - BORD.x0)},(p.y-${f(BORD.y0)})/${f(BORD.y1 - BORD.y0)});
        k=lineair(texture(tBord,u).rgb);glans=.03;
      } else if(vK==${K.STREEP}){
        k=mix(vec3(.02),vec3(.62,.38,.01),step(.5,fract(p.y*3.4)));glans=.1;
      } else {
        int i=vK-20;
        k=KL[i]*(.86+.22*fijn);glans=KG[i].x;ruw=KG[i].y;
        if(glans>.12){
          vec3 R=reflect(-V,n);
          float fr=glans*.35+.4*pow(1.-max(dot(n,V),0.),5.);
          o=uit(hallicht(p,n,V,k,glans*.5,ruw,ao)*(1.-fr)+fr*spiegelhal(p,R,.25));
          return;
        }
      }
      o=uit(hallicht(p,n,V,k,glans,ruw,ao));
    }
  `;
// ---- de wagen: dezelfde stoffen als buiten, in het licht van de hal, met modder en verf per vakje ----
const N = SOORTEN.length,
  wagenVert =
    KOP +
    `
    in vec4 a_p,a_n,a_m;
    in vec2 a_u;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    out vec3 vL,vN,vP;
    out float vA,vS1,vS2,vBin;
    flat out vec2 vM;
    void main(){
      vec4 w=modelMatrix*vec4(a_p.xyz*.00025,1.);
      vP=a_p.xyz*.00025;
      vL=(uHuis*w).xyz;
      vN=mat3(uHuis)*(mat3(modelMatrix)*a_n.xyz);
      vA=max(a_n.w,0.);
      vBin=a_m.z;
      vM=a_m.xy;
      vS1=a_u.x-.5;
      vS2=a_u.y-.5;
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `,
  wagenFrag =
    KOP +
    LICHT +
    LICHTIN +
    `
    in vec3 vL,vN,vP;
    in float vA,vS1,vS2,vBin;
    flat in vec2 vM;
    uniform vec4 uMa[${N}],uMb[${N}];
    uniform float uVuil[${VAKJES.length}],uVerf[${VAKJES.length}],uDeel,uGlas;
    uniform vec3 uOud,uKleur;
    out vec4 o;
    int nr(int s,int h,int i){return s*16+h*8+i;}
    float veld(float V[${VAKJES.length}]){
      float i=clamp((vP.z+2.85)/.93,0.,6.999),h=clamp((vP.y-1.05)/1.35,0.,1.),s=smoothstep(-.7,.7,vP.x),f=fract(i);
      int a=int(i);
      vec2 q=vec2(mix(mix(V[nr(0,0,a)],V[nr(0,0,a+1)],f),mix(V[nr(0,1,a)],V[nr(0,1,a+1)],f),h),
                  mix(mix(V[nr(1,0,a)],V[nr(1,0,a+1)],f),mix(V[nr(1,1,a)],V[nr(1,1,a+1)],f),h));
      return mix(q.x,q.y,s);
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL;
      if(dot(n,V)<0.)n=-n;
      float nv=max(dot(n,V),.001);
      if(uGlas>.5){
        float fr=.06+.94*pow(1.-nv,5.),v=uDeel>.5?veld(uVuil)*smoothstep(.35,.7,texture(tRuis,vP.zy*.8+vP.x).r+.15):0.;
        vec3 c=afwerking((spiegelhal(p,reflect(-V,n),.03)*fr*(1.-v)+vec3(.12,.085,.05)*v)*.36);
        o=vec4(c,clamp(.32+fr+v*.7,0.,1.));
        return;
      }
      int i1=int(vM.x+.5),i2=int(vM.y+.5);
      float k=i1==i2?1.:clamp(vS2/max(fwidth(vS2),1e-5)+.5,0.,1.);
      vec4 A=mix(uMa[i2],uMa[i1],k),B=mix(uMb[i2],uMb[i1],k);
      int soort=int((k>.5?uMb[i1].w:uMb[i2].w)+.5);
      vec3 a=A.rgb;
      vec2 u=abs(n.y)>.6?vP.xz:abs(n.x)>.6?vec2(vP.x,vP.y):vP.zy;
      float r1=texture(tRuis,vP.zy*.45+vP.x*.31).r,r2=texture(tRuis,vP.zy*2.1+vP.xx*1.3).g,laag=B.y,ruw=A.a,metaal=B.x;
      if(soort==1){
        float w=uDeel>.5?smoothstep(.40,.60,veld(uVerf)*1.25-.12+(r2-.5)*.25):0.;
        a=mix(uOud,uKleur,w);
        if(uOud==uKleur)a=uKleur;
        // droge verf glimt minder dan verse
        laag=mix(laag,1.,w);
      }
      if(soort==2)a=vec3(.62,.62,.60);
      else if(soort==20)a*=(.55+.7*texture(tRuis,vec2(vP.x*2.6,vP.z*.09)).g)*(.7+.6*texture(tRuis,vec2(vP.x*11.,vP.z*.27)).r);
      if(i1==ZAND)a=vec3(.42,.31,.17)*(.6+.55*texture(tRuis,vP.xz*1.7).r+.3*texture(tRuis,vP.xz*9.).g);
      float vies=0.;
      if(uDeel>.5&&vBin<.5){
        // modder: onderaan dik, hoger als opgespat stof met strepen
        float v=veld(uVuil),laagte=smoothstep(2.6,.5,vP.y);
        vies=v*smoothstep(.30,.75,r1*.55+r2*.35+laagte*.45+v*.12);
        vies=max(vies,v*(.25+.45*laagte));
      }
      a=mix(a,mix(vec3(.105,.070,.040),vec3(.20,.145,.092),r2),vies);
      laag*=1.-vies;metaal*=1.-vies;ruw=mix(ruw,.95,vies);
      float ao=vA*mix(1.,.55,smoothstep(.9,.3,vP.y)),glans=(1.-ruw)*.16+metaal*.15;
      vec3 R=reflect(-V,n),c=hallicht(p,n,V,a*(1.-metaal*.6),glans,mix(8.,80.,1.-ruw),ao);
      float F=laag*(.045+.95*pow(1.-nv,5.))+metaal*.45*(1.-ruw*.5);
      c=mix(c,spiegelhal(p,R,ruw*.4)*mix(vec3(1.),a*1.3,metaal*(1.-laag)),clamp(F*ao,0.,1.));
      float fw=max(fwidth(vS1),1e-5);
      c*=1.-.8*(1.-smoothstep(.0014,.0014+fw*1.2,abs(vS1)))*min(1.,.0036/fw);
      o=uit(c);
    }
  `;
const zandNr = SOORTEN.findIndex(([[r, g, b]]) => r === 0.2 && g === 0.125 && b === 0.062);

// ---- de straal: druppels van de lans naar de wagen, en wat er terugspat ----
const druppelVert =
    KOP +
    `
    in vec4 position;
    uniform mat4 viewMatrix,projectionMatrix;
    uniform vec3 uTip,uHit;
    uniform float uTik,uDicht;
    out float vF;
    void main(){
      float f=fract(position.w+uTik*2.6*(.8+.4*position.x));
      vec3 d=uHit-uTip,s=(position.xyz-.5)*2.,q;
      if(position.w<.72){
        q=uTip+d*f+s*(.012+.16*f*uDicht)+vec3(0.,-.10*f*f,0.);
        vF=.55*(1.-.4*f);
        gl_PointSize=(2.+7.*f);
      } else {
        q=uHit-normalize(d)*.05+(s-normalize(d)*.6)*f*.7+vec3(0.,.25*f-1.1*f*f,0.);
        vF=.45*(1.-f);
        gl_PointSize=(4.+12.*f);
      }
      vec4 w=viewMatrix*vec4(q,1.);
      gl_PointSize*=2.6/max(-w.z,.3);
      gl_Position=projectionMatrix*w;
    }
  `,
  druppelFrag =
    KOP +
    `
    in float vF;
    uniform vec3 uTint;
    out vec4 o;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      o=vec4(uTint,vF*smoothstep(1.,.2,r));
    }
  `;

export class Wagenbouwbeeld {
  /** W = wat er gebeurt, uit wagenbouw.js; model = bakwagen uit public/data; S = de speler */
  constructor(M, W, model, S) {
    Object.assign(this, { M, W, S });
    this.oog = new T.Vector3();
    this.zonK = new T.Vector3();
    const [a, b] = DEUR.u,
      g = (this.g = new T.Group()),
      sc = (this.sc = new T.Scene());
    g.matrixAutoUpdate = false;
    g.matrix.set(a, 0, -b, DEUR.x, 0, 1, 0, 0, b, 0, a, DEUR.z, 0, 0, 0, 1);
    sc.matrixWorldAutoUpdate = false;
    sc.add(g);
    this.terug = g.matrix.clone().invert();
    const d = (this.doek = Object.assign(document.createElement('canvas'), { width: 1024, height: 597 }));
    this.bord = new T.CanvasTexture(d);
    this.U = {
      ...M.U,
      uHuis: { value: this.terug },
      uOogK: { value: this.oog },
      uZonK: { value: this.zonK },
      uKlok: { value: 0 },
      uNat: { value: 0 },
      uLast: { value: Array.from({ length: 4 }, () => new T.Vector4()) },
      tBord: { value: this.bord },
      uMa: { value: SOORTEN.map((s) => new T.Vector4(...s[0], s[1])) },
      uMb: { value: SOORTEN.map((s) => new T.Vector4(s[2], s[3], s[4], s[5])) },
      uVuil: { value: VAKJES.map(() => 0) },
      uVerf: { value: VAKJES.map(() => 0) },
      uKleur: { value: new T.Vector3() },
    };
    const mat = (vertexShader, fragmentShader, x = {}, U = {}) =>
      new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        vertexShader,
        fragmentShader,
        uniforms: { ...this.U, ...U },
        ...x,
      });
    this.mat = mat(vert, frag);
    this.driehoeken = 0;
    const erbij = (vorm, ouder = g) => {
      const q = new T.Mesh(vorm, this.mat);
      q.frustumCulled = false;
      ouder.add(q);
      this.driehoeken += vorm.index.count / 3;
      return q;
    };
    erbij(hal());
    this.brug = erbij(brug());
    this.raam = erbij(raam());
    this.kabel = erbij(kabel());
    this.kabel.position.x = WAGEN.l + 1.32;
    this.pijl = erbij(pijl());
    this.hand = { water: erbij(lans()), verf: erbij(pistool()) };
    // de wagen, met zijn neus naar de deur; elke opbouw heeft zijn eigen verf en vuil
    const wagen = (this.wagen = new T.Group()),
      glas = {
        transparent: true,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneFactor,
      },
      F = wagenFrag.replace('ZAND', zandNr),
      stof = (deel, extra) =>
        mat(wagenVert, F, extra, {
          uDeel: { value: deel },
          uOud: { value: new T.Vector3() },
          uGlas: { value: extra ? 1 : 0 },
        });
    this.kop = stof(1);
    const ruit = stof(1, glas);
    this.op = Object.fromEntries(OPBOUW.map((o) => [o, stof(0)]));
    wagen.position.set(WAGEN.l, 0, WAGEN.r);
    wagen.rotation.y = Math.PI / 2;
    g.add(wagen);
    const { op } = zetDelen(
      model,
      (naam, ouder) => {
        const m = new T.Mesh(
          model.delen[naam],
          naam === 'glas' ? ruit : this.op[naam === 'zand' ? 'kipper' : naam] || this.kop,
        );
        m.renderOrder = naam === 'glas' ? 5 : 0;
        m.frustumCulled = false;
        ouder.add(m);
        this.driehoeken += m.geometry.index.count / 3;
        return m;
      },
      wagen,
    );
    this.opbouw = op;
    // de druppels
    const P = new Float32Array(DRUPPELS * 4).map((_, i) => ((i * 0.61803 + ((i * 7919) % 101) / 101) * 1.37) % 1),
      dr = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(P, 4));
    this.D = {
      uTip: { value: new T.Vector3() },
      uHit: { value: new T.Vector3() },
      uTik: { value: 0 },
      uDicht: { value: 1 },
      uTint: { value: new T.Vector3(0.8, 0.86, 0.9) },
    };
    this.straal = new T.Points(
      dr,
      mat(
        druppelVert,
        druppelFrag,
        {
          transparent: true,
          depthWrite: false,
          blending: T.CustomBlending,
          blendSrc: T.SrcAlphaFactor,
          blendDst: T.OneMinusSrcAlphaFactor,
          blendSrcAlpha: T.ZeroFactor,
          blendDstAlpha: T.OneFactor,
        },
        this.D,
      ),
    );
    this.straal.frustumCulled = false;
    this.straal.renderOrder = 8;
    sc.add(this.straal);
    this.p = new T.Vector3();
    this.teken();
    document.fonts?.ready.then(() => this.teken(true));
  }
  /** het bord met de opdracht; alleen als er iets verandert */
  teken(altijd) {
    const { W } = this,
      regels =
        W.fase === 'wacht' ? [t('Er staat een wagen klaar.'), t('Druk op de knop voor de opdracht.')] : opdracht(W),
      sleutel = regels.join('|') + W.fase;
    if (sleutel === this.stand && !altijd) return;
    this.stand = sleutel;
    const x = this.doek.getContext('2d');
    x.fillStyle = '#f4f4f0';
    x.fillRect(0, 0, 1024, 597);
    x.fillStyle = '#00518f';
    x.fillRect(0, 0, 1024, 120);
    x.fillStyle = '#fff';
    x.textBaseline = 'middle';
    x.font = `800 66px ${LETTER}`;
    x.fillText(t('Opdracht'), 48, 64);
    x.font = `650 50px ${LETTER}`;
    regels.forEach((r, i) => {
      const af = W.fase === 'klaar' || i < W.stapNr;
      x.fillStyle = af ? '#0b6b43' : '#1b2733';
      x.fillText((W.fase === 'wacht' ? '' : af ? '✓ ' : '•  ') + r, 48, 190 + i * 76, 940);
    });
    this.bord.needsUpdate = true;
  }
  tik(dt) {
    const { W, U } = this,
      { kraan: k } = W,
      [van, naar] = [LAK[W.van], LAK[W.kleur]];
    U.uKlok.value += dt;
    U.uNat.value = Math.max(0, Math.min(1, U.uNat.value + (W.aan && W.hand === 'water' ? dt * 0.3 : -dt * 0.012)));
    U.uVuil.value = W.vuil;
    U.uVerf.value = W.verf;
    U.uKleur.value.set(...(W.soort === 'wassen' ? van : naar));
    this.kop.uniforms.uOud.value.set(...van);
    this.brug.position.z = this.raam.position.z = this.kabel.position.z = k.r;
    this.raam.position.y = k.y;
    this.kabel.position.y = k.y + 4.4;
    this.kabel.scale.y = Math.max(0.05, 6.84 - this.kabel.position.y);
    const scheef = W.fase === 'mik' ? Math.cos(W.zwaai * 1.75) * 0.018 : 0;
    this.raam.rotation.x = scheef;
    OPBOUW.forEach((o, i) => {
      const q = this.opbouw[o],
        op = W.opbouw === o,
        last = k.last === o,
        r = op ? 0 : last ? k.r : BOK[o],
        y = last ? k.y : 0,
        m = this.op[o].uniforms;
      q.position.set(-r, y, 0);
      q.rotation.z = last ? -scheef : 0;
      m.uDeel.value = op ? 1 : 0;
      // de spoiler en de kipbak krijgen de kleur van de cabine
      m.uOud.value.set(...(W.eigen === o ? van : GRONDVERF));
      U.uLast.value[i].set(r, WAGEN.l + 1.32, op ? 0 : 0.6 / (1 + y), y * 0.3);
    });
    const doel = W.binnen && !k.werk.length ? W.doel : null;
    this.pijl.visible = !!doel;
    if (doel) {
      this.pijl.position.set(
        doel[0],
        (W.fase === 'los' || W.fase === 'vast' ? 1.3 : 2.1) + 0.08 * Math.sin(U.uKlok.value * 3),
        doel[1],
      );
      this.pijl.rotation.y += dt * 1.6;
    }
    for (const n in this.hand) this.hand[n].visible = W.hand === n;
    this.straal.visible = !!(W.aan && W.hand && W.punt);
    this.D.uTik.value += dt;
    this.teken();
  }
  /** vlak voor het tekenen: waar is het oog en waar de zon, in maten van de hal, en wat je vasthoudt */
  bij(p) {
    const { W, M } = this;
    this.oog.copy(p).applyMatrix4(this.terug);
    this.zonK.copy(M.U.uZon.value).transformDirection(this.terug);
    this.g.updateMatrixWorld(true);
    const h = W.hand && this.hand[W.hand];
    if (!h) return;
    const [x, y, z] = innerHeight > innerWidth ? [0.13, -0.24, -0.55] : [0.27, -0.24, -0.5];
    h.matrixAutoUpdate = false;
    h.matrix.makeRotationFromEuler(new T.Euler(0.02, 0.1, 0)).setPosition(x, y, z);
    h.matrixWorld.multiplyMatrices(M.cam.matrixWorld, h.matrix);
    if (!W.punt) return;
    this.D.uTip.value.set(...PUNT[W.hand]).applyMatrix4(h.matrixWorld);
    const [a, b, c] = W.punt;
    this.D.uHit.value.set(a, b, c).applyMatrix4(this.wagen.matrixWorld);
    this.D.uDicht.value = W.hand === 'verf' ? 1.5 : 0.8;
    if (W.hand === 'verf') this.D.uTint.value.set(...LAK[W.kleur].map((q) => Math.sqrt(q)));
    else this.D.uTint.value.set(0.8, 0.86, 0.9);
  }
}
const NAAM = {
  kast: () => t('een gesloten bak'),
  kipper: () => t('een zandkipper'),
  laadbak: () => t('een open laadbak'),
};
export const kleurnaam = (k) =>
  t({ wit: 'wit', rood: 'rood', blauw: 'blauw', groen: 'groen', geel: 'geel', oranje: 'oranje' }[k]);
export const opbouwnaam = (o) => NAAM[o]();
/** de regels op het bord */
export function opdracht(W) {
  const was = t('Was de wagen'),
    af = t('Haal de oude opbouw eraf'),
    op = t('Zet erop: {0}', opbouwnaam(W.wil)),
    verf = t('Spuit in kleur: {0}', kleurnaam(W.kleur));
  return { wassen: [was], nieuw: [op, verf], ombouw: [was, af, op, verf] }[W.soort];
}
