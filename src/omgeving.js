// Alles buiten het gebouwde dorp: weilanden, bossen, plassen en steden tot aan de horizon, uit de open luchtfoto.
import * as T from 'three';
import { KOP, LICHT, VLAKTE } from './glsl.js';
import { KERKDIJK } from './kerkdijk.js';
import { NAT } from './regen.js';
import { JAAR } from './seizoen.js';

// zelfde indeling als in bouw/omgeving.py: west, noord, breedte in meters
export const NOORD = [-1250, 5826, 4096]; // langs de A27 tot in Hilversum, zie bouw/noord.py
const HOOGTE = -0.02, // van de grond, in meters
  BINNEN = [-2324, 1770, 4096],
  VER = [-11027, 10472, 21504];
export const FOTO = `
  uniform sampler2D tFotoB,tFotoV;
  uniform float uFoto;
  const vec4 FB=vec4(${BINNEN[0]}.,${BINNEN[1]}.,${(1 / BINNEN[2]).toFixed(9)},0.);
  const vec4 FV=vec4(${VER[0]}.,${VER[1]}.,${(1 / VER[2]).toFixed(9)},0.);
  vec2 fotob(vec2 xz){
    return vec2(xz.x-FB.x,FB.y+xz.y)*FB.z;
  }
`;
/**
 * het land langs de A27 in het noorden: kleur, en als vierde hoe ver de kant van een weg of het water is
 * Een vak van kernland.js gebruikt dezelfde namen met zijn eigen plaatjes (LAP); uFN is de hoek en een gedeeld door de maat.
 */
export const FOTON = `
  uniform sampler2D tFotoN,tBilt,tBiltV;
  uniform vec4 uFN;
  uniform vec3 uBilt;
  uniform vec4 uBiltV; // het grove plaatje van heel De Bilt, zie overzicht() in bilt.js
  uniform float uKern; // 1 als het land van kernland.js er ligt: dan hoeft wat eraan grenst niet te vervagen
  // een vakje is een meter: vloeiend ertussen, dan is een schuine rand geen trap. Vier keer kijken is genoeg voor zestien vakjes
  vec4 zacht(vec2 uv){
    vec2 m=vec2(textureSize(tBilt,0)),p=uv*m-.5,i=floor(p),f=p-i,g=1.-f,
      a=g*g*g/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,d=f*f*f/6.,c=1.-a-b-d,
      s=a+b,t=c+d,u=(i-.5+b/s)/m,v=(i+1.5+d/t)/m;
    return s.y*(s.x*textureLod(tBilt,u,0.)+t.x*textureLod(tBilt,vec2(v.x,u.y),0.))
      +t.y*(s.x*textureLod(tBilt,vec2(u.x,v.y),0.)+t.x*textureLod(tBilt,v,0.));
  }
  vec4 bilt(vec2 xz){
    vec2 uv=(xz-uBilt.xy)*uBilt.z,v=(xz-uBiltV.xy)*uBiltV.zw,d=abs(uv-.5);
    vec4 grof=vec4(0.);
    float w=uBilt.z==0.?0.:smoothstep(.499,.44,max(d.x,d.y));
    if(w<1.&&uBiltV.z>0.&&all(lessThan(abs(v-.5),vec2(.5))))grof=textureLod(tBiltV,v,max(0.,log2(distance(vec3(xz.x,0.,xz.y),uOog)/900.)));
    return w>0.?mix(grof,zacht(uv),w):grof;
  }
  uniform float uNoord; // 2 = een venster om de speler heen, zie kernland.js
  vec2 foton(vec2 xz){
    return vec2(xz.x-uFN.x,uFN.y+xz.y)*uFN.zw;
  }
  // 1 waar die foto geldt: tot aan de rand van het land rond het dorp, met zachte randen aan de andere kanten
  float noord(vec2 xz){
    #ifdef LAP
      return 1.;
    #else
      vec2 n=foton(xz);
      if(uNoord>1.5){
        vec2 b=abs(fotob(xz)-.5),v=abs(n-.5);
        return max(step(.5,max(b.x,b.y)),step(1730.,-xz.y)*step(${NOORD[0]}.,xz.x))*step(max(v.x,v.y),.5);
      }
      return uNoord*smoothstep(1700.,1730.,-xz.y)*smoothstep(0.,.02,min(min(n.x+uKern,1.-n.x),n.y))*step(0.,n.x);
    #endif
  }
`;
/** welke textuur bij WEG en TERREIN uit bouw/wegsoort.py hoort; 0 = daar blijft de foto liggen */
export const WEGLAAG = [16, 17, 18, 19, 20, 24, 25, 10],
  // vanaf 100 geen textuur maar een eigen grond, zie natuur(): loofbos, naaldbos, heide, bouwland
  TERREINLAAG = [0, 22, 23, 24, 20, 18, 19, 25, 16, 10, 24, 100, 101, 102, 103];
const tabel = (naam, L) => `const float ${naam}[${L.length}]=float[](${L.map((v) => v + '.').join()});`;
/** waar de weg van gemaakt is en wat er in een tuin ligt, zie bouw/wegsoort.py: per meter een nummer van een textuur */
export const STOF = `
  uniform sampler2D tStof,tStofN;
  uniform float uStof;
  ${tabel('WEGL', WEGLAAG)}
  ${tabel('TERL', TERREINLAAG)}
  float stofnr(ivec2 j,bool n,bool tuin){
    int w=int((n?texelFetch(tStofN,j,0).r:texelFetch(tStof,j,0).r)*255.+.5);
    return tuin?TERL[min(w>>4,14)]:WEGL[w&7];
  }
  // de vakjes om je heen stemmen naar hoe dichtbij ze zijn: zo wordt een schuine rand geen trap
  float stof(vec2 b,bool n,bool tuin){
    ivec2 maat=n?textureSize(tStofN,0):textureSize(tStof,0);
    vec2 q=b*vec2(maat)-.5,f=fract(q);
    ivec2 p=ivec2(floor(q));
    vec4 s;
    #define VAKJE(d) stofnr(clamp(p+d,ivec2(0),maat-1),n,tuin)
    for(int i=0;i<4;i++)s[i]=VAKJE(ivec2(i&1,i>>1));
    if(s.x==s.y&&s.z==s.w&&s.x==s.z)return s.x;
    // alleen langs een rand tellen er zestien mee
    vec4 w=vec4(0.),gx=vec4(-1.,0.,1.,2.)-f.x,gy=vec4(-1.,0.,1.,2.)-f.y;
    gx=exp(-.78*gx*gx);
    gy=exp(-.78*gy*gy);
    for(int i=0;i<16;i++){
      int x=i&3,y=i>>2;
      w+=gx[x]*gy[y]*vec4(equal(s,vec4(VAKJE(ivec2(x-1,y-1)))));
    }
    float m=max(max(w.x,w.y),max(w.z,w.w));
    return w.x==m?s.x:w.y==m?s.y:w.z==m?s.z:s.w;
  }
`;
const vert =
  KOP +
  `
    in vec3 position;
    uniform mat4 projectionMatrix,viewMatrix;
    out vec3 vP;
    void main(){
      vP=position;
      gl_Position=projectionMatrix*(viewMatrix*vec4(position,1.));
    }
  `;
const frag =
  KOP +
  LICHT +
  VLAKTE +
  JAAR +
  NAT +
  FOTO +
  FOTON +
  STOF +
  KERKDIJK +
  `
    in vec3 vP;
    uniform sampler2DArray tLaag;
    uniform sampler2D tVlak,tZonB; // van buiten.js: hoe ver de kant van een weg of sloot is, en zon op de grond
    uniform float uBuiten;
    out vec4 o;
    // de stenen, tegels, het grind of het zand van het dorp
    vec3 steen(vec2 x,float s){
      return texture(tLaag,vec3(x*vec2(.45,-.45),s),LB).rgb*(s==24.?vec3(2.1,2.3,2.3):s==25.?vec3(1.,.96,.88):s==17.?vec3(1.15):vec3(.8));
    }
    // de grond in het bos, op de heide en op een akker; w = hoe groen hij is
    vec3 natuur(vec2 x,float s,vec3 foto,float n1,float n2,float n3,float ds,out float w){
      vec3 e=texture(tLaag,vec3(x*vec2(.45,-.45),24.),LB).rgb/vec3(.099,.075,.048),g=texture(tLaag,vec3(x*vec2(.5,-.5),22.),LB).rgb/vec3(.100,.150,.025);
      float mos=smoothstep(.45,.66,n2*.6+n1*.4);
      if(s<101.5){
        // dood blad in het loofbos, naalden en meer mos onder de dennen
        bool naald=s>100.5;
        float bl=texture(tRuis,x*.11).b,b2=texture(tRuis,x.yx*.17+.37).b,fijn=smoothstep(60.,8.,ds);
        vec3 a=naald?mix(vec3(.050,.041,.028),vec3(.074,.057,.036),n3):mix(vec3(.050,.042,.028),vec3(.088,.069,.040),n3*.6+n2*.4);
        // van dichtbij losse blaadjes: lichte en donkere
        a*=1.+fijn*(naald?.35:.75)*(smoothstep(.55,.72,bl)-.7*smoothstep(.55,.72,b2));
        w=mos*(naald?.75:.5);
        return mix(a*mix(vec3(1.),e,.7),(naald?vec3(.050,.078,.020):vec3(.050,.082,.018))*g,w);
      }
      if(s<102.5){
        w=.35+.35*mos;
        // struikheide met pollen pijpenstrootje ertussen
        return mix(mix(vec3(.052,.046,.036),vec3(.080,.060,.062),n3)*e,vec3(.112,.108,.040)*g,mos*.8);
      }
      // rijen van drie kwart meter, in de richting van de meeste akkers hier
      float r=dot(x,vec2(.951,.309))/.75,br=fwidth(r),kiem=smoothstep(.02,.20,(foto.g-foto.r)/foto.g);
      float rij=mix(.5+.5*cos(r*6.2832),.5,smoothstep(.25,.7,br));
      w=kiem*(.25+.6*rij);
      return mix(vec3(.084,.069,.049)*e*(.72+.4*rij),vec3(.060,.098,.022)*g,w);
    }
    // zoveel meter ligt een plek van de kant het water in, tot twee meter; onder nul is hij aan land
    float inwater(vec2 x,bool dorp,bool n,float lod){
      return dorp?(.25-bilt(x).r)*4.:(.25-(n?textureLod(tFotoN,foton(x),lod).a:textureLod(tVlak,fotob(x),lod).r))*8.;
    }
    const float DIEP=.5; // zoveel meter ligt het water lager dan het land
    /**
     * Een sloot ligt lager dan het land, maar de grond is hier een plat vlak. Volg de blik daarom onder het vlak door:
     * xy = waar hij uitkomt, z = hoe diep (0 tot 1), w = 1 op de schuine oever en 0 op het water. steil: 1,2 is een schuine kant,
     * veel meer een rechte wand van planken
     */
    vec4 oever(vec2 x,vec2 stap,bool dorp,bool n,float lod,float steil){
      float oud=0.;
      for(int i=1;i<6;i++){
        float t=float(i)*.2,over=inwater(x+stap*t,dorp,n,lod)*steil-DIEP*t;
        if(over<0.){
          t-=.2*over/min(over-oud,-1e-4);
          return vec4(x+stap*t,clamp(t,0.,1.),1.);
        }
        oud=over;
      }
      return vec4(x+stap,1.,0.);
    }
    void main(){
      vec2 x=vP.xz,b=fotob(x),v=vec2(x.x-FV.x,FV.y+x.y)*FV.z;
      float ds=distance(vP,uOog),lodw=max(0.,log2(min(length(dFdx(x)),length(dFdy(x)))));
      vec4 w=texture(tFotoV,v),deel=bilt(x);
      vec2 r=abs(b-.5);
      float k=smoothstep(.499,.455,max(r.x,r.y)),kn=noord(x);
      #ifdef LAP
        k=0.;
      #else
        // aan de kanten waar het land van kernland.js of bilt.js begint, loopt de foto door tot de rand
        if(uKern>.5&&max(r.x,r.y)<.5)k=smoothstep(.001,.045,min(min(1.-b.x,1.-b.y+step(x.x,-276.))+step(1e-9,uBiltV.z),b.y+max(uNoord,step(x.x,${NOORD[0]}.))));
      #endif
      vec4 fn=vec4(0.);
      vec3 a=w.rgb;
      if(kn>0.){
        fn=texture(tFotoN,foton(x));
        // aan de noordkant hoeft het land rond het dorp dan niet te vervagen
        k=mix(k,max(k,smoothstep(.499,.455,max(r.x,b.y-.5))*step(b.y,.5)*step(0.,b.y)),uNoord);
      }
      if(k>0.)a=mix(a,texture(tFotoB,b).rgb,k);
      if(kn>0.)a=mix(a,fn.rgb,kn);
      float n1=texture(tRuis,x*.0131).r,n2=texture(tRuis,x*.057).r,n3=texture(tRuis,x*.41).b;
      // dichtbij heeft de foto te weinig scherpte: gras en aarde van het dorp eroverheen
      float dicht=smoothstep(260.,20.,ds),tuin=0.,ts=0.;
      if(deel.a>.5){
        vec3 veld=mix(vec3(.069,.115,.028),vec3(.041,.065,.016),smoothstep(.65,.94,deel.b));
        a=mix(a,veld,.82);
      }
      vec3 foto=a;
      if(deel.a<.5&&uStof>.5&&ds<700.&&max(k,kn)>.5){
        ts=stof(kn>.5?foton(x):b,kn>.5,true);
        if(ts>0.)tuin=smoothstep(700.,350.,ds);
        // een gazon is egaal, met een vleug van de kleur op de foto
        if(ts==22.)a=mix(a,mix(vec3(.066,.104,.021),a,.22),tuin);
      }
      float groen=smoothstep(.0,.25,(a.g-max(a.r,a.b))/a.g);
      if(dicht>0.){
        // alleen de sprieten en korrels: van de vlekken in het plaatje zou je zien dat het zich herhaalt
        vec3 g=texture(tLaag,vec3(x*vec2(.5,-.5),22.),LB).rgb/mix(vec3(.100,.150,.025),textureLod(tLaag,vec3(x*vec2(.5,-.5),22.),4.).rgb,.85),
          s=texture(tLaag,vec3(x*vec2(.4,-.4),24.),LB).rgb/mix(vec3(.099,.075,.048),textureLod(tLaag,vec3(x*vec2(.4,-.4),24.),4.).rgb,.85);
        a*=mix(vec3(1.),mix(s,g,groen),dicht);
      }
      // zelfde groen als in het dorp, anders zie je de dorpsrand als een naad
      a=mix(a,echtgroen(a)*.95,groen);
      vec3 kaal=w.rgb;
      if(k>0.)kaal=mix(kaal,texture(tFotoB,b).rgb,k);
      if(kn>0.)kaal=mix(kaal,fn.rgb,kn);
      if(deel.a>.5)k=1.;
      float vl=deel.a>.5?deel.r:mix(texture(tVlak,b).r,fn.a,kn),sl=max(fwidth(vl),.004),bz=1.,sloot=0.,rijbaan=0.;
      if(uBuiten>.5&&max(k,kn)>0.){
        k=max(k,kn);
        float weg=smoothstep(.75-sl,.75+sl,vl)*k;
        sloot=smoothstep(.25+sl,.25-sl,vl)*k;
        if(deel.a<.5)bz=mix(1.,texture(tZonB,b).r,k*(1.-kn));
        // de foto heeft eigen schaduwen, die een andere kant op vallen: haal de donkerste op
        a=mix(a,vec3(.040,.052,.020),.75*k*smoothstep(.040,.016,dot(a,vec3(.3,.6,.1))));
        // natte, donkere kant langs het water en een slijtrand langs het asfalt
        a*=1.-.45*k*smoothstep(.47,.30,vl);
        vec3 as=texture(tLaag,vec3(x*vec2(.4,-.4),16.),LB).rgb/max(textureLod(tLaag,vec3(x,16.),12.).rgb,vec3(.004));
        float licht=mix(clamp(dot(kaal,vec3(.3,.6,.1)),.06,.2),.115,.6);
        vec3 wg=vec3(1.03,1.,.96)*licht*mix(vec3(1.),as,smoothstep(120.,15.,ds))*(.88+.24*n3);
        if(deel.a>.5&&weg>0.){
          // asfalt, grijze klinkers, rode klinkers, tegels, en een pad van zand of grind
          vec3 grijs=steen(x,19.),rood=steen(x,18.)*vec3(1.12,.88,.85),stoep=steen(x,20.);
          wg=mix(wg,mix(grijs,mix(stoep,rood,smoothstep(.79,.87,deel.g)),smoothstep(.46,.54,deel.g)),smoothstep(.13,.20,deel.g));
          float pad=smoothstep(.62,.80,deel.b),gl=max(fwidth(deel.g),.004);
          wg=mix(wg,steen(x,25.)*(.9+.2*n3),pad);
          // een betonnen band van een decimeter: langs het gras, en tussen het asfalt en de stenen
          float band=max(smoothstep(.79+sl,.79-sl,vl),.7*smoothstep(.158-gl,.158+gl,deel.g)*smoothstep(.176+gl,.176-gl,deel.g));
          wg=mix(wg,vec3(.215,.212,.20)*(.85+.3*n3),band*(1.-pad)*smoothstep(90.,45.,ds));
        }else if(uStof>.5&&weg>0.){
          bool nn=kn>.5;
          float s=stof(nn?foton(x):b,nn,false);
          // gewoon asfalt blijft zoals het was; de rest krijgt de stenen, tegels of het zand van het dorp
          if(s!=16.){
            wg=steen(x,s)*mix(1.,licht/.115,.55)*(.92+.16*n3);
            // langs klinkers en tegels ligt een betonnen band
            if(s>17.5&&s<20.5)wg=mix(wg,vec3(.205,.20,.188)*(.85+.3*n3),smoothstep(.77+sl,.77-sl,vl)*smoothstep(60.,30.,ds));
          }
        }
        if(tuin>0.&&ts!=22.){
          float gr=ts==23.?.3:0.;
          vec3 t=ts>99.?natuur(x,ts,foto,n1,n2,n3,ds,gr):ts==23.?texture(tLaag,vec3(x*vec2(.4,-.4),23.),LB).rgb*(.17+.2*n2)*vec3(1.3,1.,1.7):ts==24.?texture(tLaag,vec3(x*vec2(.45,-.45),24.),LB).rgb*(.42+.36*n2)*vec3(.92,1.,1.05):steen(x,ts)*mix(1.,clamp(dot(foto,vec3(.3,.6,.1)),.06,.2)/.115,.4);
          if(ts==24.){
            // een border ligt niet kaal: er groeit gras en klein spul tussen, in pollen
            gr=.85*smoothstep(.40,.56,n2*.55+n3*.45);
            t=mix(t,vec3(.058,.090,.021)*(.75+.5*n1)*mix(vec3(1.),texture(tLaag,vec3(x*vec2(.5,-.5),22.),LB).rgb/vec3(.100,.150,.025),.6),gr);
          }
          a=mix(a,t,tuin);
          groen=mix(groen,gr,tuin);
        }
        a=mix(a,wg,weg);
        groen*=1.-weg;
        rijbaan=weg;
      }
      a*=.86+.28*(n1*.6+n2*.4);
      // twee keer dezelfde ruis, gedraaid en op een andere maat: dan zie je geen ruitjes
      a*=mix(1.,.80+.20*(n3+texture(tRuis,mat2(.77,.64,-.64,.77)*x*.173).b),smoothstep(700.,60.,ds)*.6);
      vec3 up=vec3(0.,1.,0.);
      // bos op de foto is van boven gezien donker, van opzij vang je de verlichte kronen
      float l=dot(a,vec3(.3,.6,.1)),bos=smoothstep(.085,.045,l)*groen*smoothstep(500.,1500.,ds);
      a*=1.+1.1*bos;
      if(uJaar.x+uJaar.y+uJaar.z>0.){
        float woud=smoothstep(.075,.035,l)*groen;
        a=mix(a,jaargras(a,n1),groen);
        // het bos op de foto kleurt mee
        a=mix(a,dot(a,vec3(.3,.6,.1))*vec3(1.75,.86,.25),woud*uJaar.y*.45);
        a=bladval(a,x,ds,rijbaan>.5?.4:ts==100.?mix(.12,.85,tuin):.12*groen);
        float s=sneeuwdek(vP,up,mix(1.,.46,rijbaan))*(1.-.6*woud);
        a=mix(a,SNEEUW,s);
        groen*=1.-s;
      }
      a*=1.-.24*uRegen;
      // dichtbij de schaduw van bomen en huizen van dit moment, verderop die uit de kaart; in het noorden is er geen kaart
      float open=.62+.38*bz;
      if(max(k,kn)>0.&&ds<180.)bz=mix(bz,nabijschaduw(vP,up,bz),max(k,kn));
      float zon=voerschaduw(vP,0.)*bz;
      // gras houdt licht vast tussen de sprieten en laat het door als je tegen de zon in kijkt, net als in het dorp
      vec3 K=(vP-uOog)/ds;
      float te=max(dot(K,uZon),0.);
      vec3 c=a*(EZ*zon*mix(uZon.y,.235,groen)+omgeving(up)*mix(.92,.60,groen)*voerao(vP)*open);
      c+=a*vec3(2.5,2.3,1.)*EZ*zon*(.03+te*te*.20)*.7*groen;
      c=(c+a*kunstlicht(vP,up))*PI1;
      // open water spiegelt de lucht
      float wat=max(smoothstep(.7,.3,w.a)*(1.-k),sloot);
      if(wat>0.){
        vec3 V=normalize(uOog-vP),N=normalize(vec3((n3-.5)*.05,1.,(n2-.5)*.05)),R=reflect(-V,N);
        R.y=max(abs(R.y),.01);
        float f=.022+.978*pow(1.-max(V.y,0.),5.),kant=0.;
        vec3 h=lin(lucht(normalize(R),2.)),gras=vec3(0.);
        if(sloot>0.){
          bool dorp=deel.a>.5,nn=kn>.5;
          vec2 stap=-V.xz/max(V.y,.02)*DIEP;
          stap*=min(1.,2.4/max(length(stap),1e-4));
          vec2 langs;
          float hout=dorp?0.:kerkdijk(x,langs);
          vec4 q=oever(x,stap,dorp,nn,lodw,mix(1.2,9.,hout));
          // bovenaan gras, onderaan natte modder
          vec3 spriet=textureLod(tLaag,vec3(q.xy*vec2(.5,-.5),22.),lodw+1.).rgb/vec3(.100,.150,.025);
          gras=mix(vec3(.060,.092,.024),vec3(.046,.066,.020),n2)*mix(vec3(1.),spriet,.7);
          if(uJaar.x+uJaar.y+uJaar.z>0.)gras=mix(jaargras(gras,n1),SNEEUW,uJaar.z*.6);
          vec3 licht=(EZ*zon*.2+omgeving(up)*.62)*PI1;
          vec3 wal=mix(gras,vec3(.034,.029,.020)*(.7+.6*n3),smoothstep(.5,.95,q.z+.25*(n3-.5)))*(1.-.35*q.z)*licht;
          if(hout>0.){
            // beschoeiing: liggende planken, om de meter een paal, en onderaan groen en nat
            float w=max(fwidth(x.x),fwidth(x.y)),p=dot(q.xy,langs),paal=smoothstep(.07+w,.07,abs(fract(p)-.5))*smoothstep(.3,.1,w),
              naad=smoothstep(.10,.03,abs(fract(q.z*3.)-.5)-.38)*.5+.5;
            vec3 plank=mix(vec3(.082,.068,.050),vec3(.120,.106,.084),texture(tRuis,vec2(p*.31,q.z*.9)).r)*mix(1.,naad,smoothstep(.2,.05,w));
            plank=mix(plank*(1.+.35*paal),vec3(.030,.036,.018),smoothstep(.55,1.,q.z));
            wal=mix(wal,mix(wal,plank*licht,smoothstep(.06,.14,q.z)),hout);
          }
          // laag over het water kijk je tegen de overkant, riet en huizen aan, niet tegen de lucht
          h=mix(gras*.42*licht,h,mix(mix(.30,.14,hout),1.,smoothstep(.02,mix(.30,.75,hout),R.y)));
          // de overkant spiegelt in het water
          float over=smoothstep(.35,-.25,inwater(q.xy+stap*1.5,dorp,nn,lodw));
          h=mix(h,gras*.55*licht,over*.85);
          kant=q.w;
          gras=wal;
          f*=.82;
        }
        h*=.45+.55*bz;
        h+=(1.-kant)*bz*(EZ.x/9.3)*vec3(1.,.72,.42)*pow(max(dot(normalize(vec3(R.x,max(R.y,.36),R.z)),uZon),0.),900.)*(.5+n3)*9.;
        // de donkere bodem krijgt zijn licht van de lucht, anders gloeit hij 's nachts bruin op
        vec3 nat=mix(vec3(.010,.014,.012)*min(vec3(1.),omgeving(up)/1.2),h,clamp(f*1.05,0.,1.));
        c=mix(c,mix(nat,gras,kant),wat);
      }
      // een natte weg glimt, en in de plassen staat de lucht
      float nat=uRegen*rijbaan*(1.-uJaar.z);
      if(nat>0.){
        float water=plas(x)*smoothstep(500.,150.,ds);
        vec2 kr=kringen(x,ds)*.16*water;
        vec3 V=normalize(uOog-vP),N=normalize(vec3(kr.x,1.,kr.y)),R=reflect(-V,N);
        R.y=max(R.y,.03);
        c=mix(c*(1.-.2*water),lin(lucht(normalize(R),mix(4.,1.5,water))),(.02+.98*pow(1.-max(dot(V,N),0.),5.))*nat*mix(.62,1.,water));
      }
      o=vec4(horizon(afwerking(nevel(c,vP)),vP),1.);
    }
  `;

export class Omgeving {
  constructor(sc, U, info) {
    this.sc = sc;
    this.U = U;
    this.rand = info.rand;
    const leeg = new T.DataTexture(new Uint8Array([90, 100, 40, 255]), 1, 1, T.RGBAFormat);
    leeg.needsUpdate = true;
    U.tFotoB = { value: leeg };
    U.tFotoV = { value: leeg };
    U.uFoto = { value: 0 };
    U.tVlak = { value: leeg };
    U.tZonB = { value: leeg };
    U.uBuiten = { value: 0 };
    U.tFotoN = { value: leeg };
    U.uFN = { value: new T.Vector4(NOORD[0], NOORD[1], 1 / NOORD[2], 1 / NOORD[2]) };
    U.uKern = { value: 0 };
    U.tBilt = { value: leeg };
    U.uBilt = { value: new T.Vector3() };
    U.tBiltV = { value: leeg };
    U.uBiltV = { value: new T.Vector4() };
    U.tStof = { value: leeg };
    U.tStofN = { value: leeg };
    U.uStof = { value: 0 };
    U.uNoord = { value: 0 };
    this.klaar = false;
  }
  /** een foto als textuur */
  tex(q, an) {
    const t = new T.Texture(q);
    t.flipY = false;
    t.premultiplyAlpha = false;
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.anisotropy = an;
    t.needsUpdate = true;
    t.onUpdate = () => q.close?.();
    return t;
  }
  // Pas ophalen als het dorp er staat: op straat zie je er weinig van.
  async laad(L, G, opt) {
    const [b, v, bo] = await Promise.all([
      L.beeld('omg_binnen.webp', opt.klein),
      L.beeld('omg_ver.webp', opt.klein),
      L.bin('omg_bomen.bin'),
    ]);
    const binnen = await L.rustig(this.tex(b, opt.an)),
      ver = await L.rustig(this.tex(v, opt.an));
    this.U.tFotoB.value = binnen;
    this.U.tFotoV.value = ver;
    this.grond();
    G.omgeving(bo, 8);
    this.U.uFoto.value = 1;
    this.klaar = true;
  }
  /**
   * openingen in de grond voor de tunnels van Bilthoven, elk als x, z, x, z ...
   * Het grote vlak krijgt daar een rechthoekig gat, en daarin komt een eigen stuk grond met de echte vorm eruit.
   */
  open(vormen) {
    const X = vormen.flatMap((v) => v.filter((_, i) => !(i % 2))),
      Z = vormen.flatMap((v) => v.filter((_, i) => i % 2)),
      [x0, z0, x1, z1] = (this.kuil = [
        Math.floor(Math.min(...X)) - 20,
        Math.floor(Math.min(...Z)) - 20,
        Math.ceil(Math.max(...X)) + 20,
        Math.ceil(Math.max(...Z)) + 20,
      ]),
      punt = (x, z) => new T.Vector2(x, z),
      // een halve meter over de grond ernaast heen, dan zit er geen kier tussen
      om = [
        [x0 - 0.5, z0 - 0.5],
        [x1 + 0.5, z0 - 0.5],
        [x1 + 0.5, z1 + 0.5],
        [x0 - 0.5, z1 + 0.5],
      ].map((p) => punt(...p)),
      gaten = vormen.map((v) => v.flatMap((_, i) => (i % 2 ? [] : [punt(v[i], v[i + 1])]))),
      P = [om, ...gaten].flat(),
      g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P.flatMap((p) => [p.x, HOOGTE, p.y])), 3));
    g.setIndex(
      T.ShapeUtils.triangulateShape(om, gaten).flatMap(([a, b, c]) => {
        const k = (P[b].x - P[a].x) * (P[c].y - P[a].y) - (P[b].y - P[a].y) * (P[c].x - P[a].x);
        return k < 0 ? [a, b, c] : [a, c, b];
      }),
    );
    g.computeBoundingSphere();
    this.grond(this.gaten);
    const o = new T.Mesh(g, this.o.material);
    o.matrixAutoUpdate = false;
    o.renderOrder = 5;
    this.sc.add(o);
  }
  /** het grote grondvlak; gaten = [x0, z0, x1, z1] waar iets anders de grond tekent, zie kernland.js */
  grond(gaten = []) {
    this.gaten = gaten;
    if (this.kuil) gaten = [...gaten, this.kuil];
    // een raam om het dorp heen, fijner naarmate het dichterbij is
    const [x0, y0, x1, y1] = this.rand,
      as = (a, b, uit) => {
        const l = [];
        for (const d of [9400, 5200, 2600, 1200, 500, 160]) l.push(a - Math.min(d, a - uit[0]));
        const n = 8;
        for (let i = 0; i <= n; i++) l.push(a + ((b - a) * i) / n);
        for (const d of [160, 500, 1200, 2600, 5200, 9400]) l.push(b + Math.min(d, uit[1] - b));
        return l;
      },
      X = as(x0, x1, [VER[0], VER[0] + VER[2]]),
      Z = as(-y1, -y0, [-VER[1], VER[2] - VER[1]]),
      P = [],
      I = [];
    X[0] = VER[0];
    X[X.length - 1] = VER[0] + VER[2];
    Z[0] = -VER[1];
    Z[Z.length - 1] = VER[2] - VER[1];
    for (const [a, b, c, d] of gaten) {
      X.push(a, c);
      Z.push(b, d);
    }
    for (const L of gaten.length ? [X, Z] : []) {
      const s = [...new Set(L)].sort((a, b) => a - b);
      L.splice(0, L.length, ...s);
    }
    for (const z of Z) for (const x of X) P.push(x, HOOGTE, z);
    const n = X.length;
    for (let j = 0; j < Z.length - 1; j++)
      for (let i = 0; i < n - 1; i++) {
        const mx = (X[i] + X[i + 1]) / 2,
          mz = (Z[j] + Z[j + 1]) / 2;
        if (mx > x0 && mx < x1 && mz > -y1 && mz < -y0) continue;
        if (gaten.some(([a, b, c, d]) => mx > a && mx < c && mz > b && mz < d)) continue;
        const a = j * n + i;
        I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3));
    g.setIndex(I);
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
    if (this.o) {
      this.o.geometry.dispose();
      this.o.geometry = g;
      return;
    }
    const o = new T.Mesh(
      g,
      new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: this.U,
        // de rand van een gat steekt een stukje onder de grond ernaast
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 2,
      }),
    );
    o.frustumCulled = false;
    o.matrixAutoUpdate = false;
    o.renderOrder = 5;
    this.sc.add(o);
    this.o = o;
  }
  /** platte rechthoeken [x0, z0, x1, z1] op de hoogte van de grond */
  platen(vlakken) {
    const g = new T.BufferGeometry(),
      P = vlakken.flatMap(([x0, z0, x1, z1]) => [x0, HOOGTE, z0, x0, HOOGTE, z1, x1, HOOGTE, z0, x1, HOOGTE, z1]);
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3));
    g.setIndex(vlakken.flatMap((_, i) => [0, 1, 2, 2, 1, 3].map((k) => k + i * 4)));
    g.computeBoundingSphere();
    return g;
  }
  /**
   * eigen stukken grond in een gat van het grote vlak, zie kernland.js
   * vlakken: zie platen; hoek = [west, noord, breed, hoog] van de plaatjes; foto en stof zijn texturen
   */
  lap(vlakken, [west, noord, breed, hoog], foto, stof) {
    const o = new T.Mesh(
      this.platen(vlakken),
      new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        vertexShader: vert,
        fragmentShader: '#define LAP\n' + frag,
        uniforms: {
          ...this.U,
          tFotoN: { value: foto },
          tStofN: { value: stof },
          uFN: { value: new T.Vector4(west, noord, 1 / breed, 1 / hoog) },
          uNoord: { value: 1 },
          uStof: { value: stof ? 1 : 0 },
        },
      }),
    );
    o.matrixAutoUpdate = false;
    o.renderOrder = 5;
    this.sc.add(o);
    return o;
  }
}
