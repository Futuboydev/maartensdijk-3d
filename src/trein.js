// Treinen op het spoor naast de A27: treinstellen, bovenleiding, en de overweg in de Dorpsweg met slagbomen.
import * as T from 'three';
import { KOP, LICHT, VLAKTE } from './glsl.js';
import { JAAR } from './seizoen.js';
import { Lijn } from './weg.js';
import { Vorm, VAST_F } from './vorm.js';
import { Bovenleiding } from './bovenleiding.js';
import { Schaduwen } from './verkeer.js';
import { Halte } from './halte.js';
import { Perron } from './perron.js';

const LAAG = -1.2; // wie dieper is, loopt in een tunnel onder het spoor
const klem = (v, a, b) => Math.max(a, Math.min(b, v));
export const SPOOR = 0.33, // bovenkant van de rails, gelijk aan bouw/bodem.py
  BAK = 25, // lengte van een bak
  TOP = 36; // 130 km/u
const STEL = 8.6, // draaistel, meters uit het midden
  AAN = 24 * TOP, // zo ver voor de overweg gaan de lampen aan
  NR = 20, // nummers voor de bewegingsvector: 20 en 21
  // andere wegen over het spoor: bij station Hollandsche Rading, en de Groenekanseweg in Groenekan
  KRUISEN = [
    [-366, -2217],
    [-2690.5, 3691.3],
  ],
  /** een spoor uit een json: de eerste plek en dan steeds de stap erbij, in cm */
  rails = (d) => {
    const P = [[d[0] / 100, -d[1] / 100]];
    for (let i = 2; i < d.length; i += 2)
      P.push([P[P.length - 1][0] + d[i] / 100, P[P.length - 1][1] - d[i + 1] / 100]);
    return new Lijn(P, 4, 2);
  },
  /** zo ver ligt een weg uit het wegennet van een punt */
  bijWeg = (w, x, z) =>
    w.P.reduce((n, [bx, bz], i) => {
      if (!i) return n;
      const [ax, az] = w.P[i - 1],
        ux = bx - ax,
        uz = bz - az,
        t = klem(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1), 0, 1);
      return Math.min(n, Math.hypot(x - ax - ux * t, z - az - uz * t));
    }, 1e9);
const LAGE = 6.6, // vlakke stuk van de overweg, meters uit het midden
  HELLING = 9,
  BOOM = 7.6, // slagboom, meters uit het midden
  STREEP = 9, // hier wacht het verkeer
  PAAL = 0.8, // zo ver staat een paal naast de weg
  WEG = 3.75, // halve breedte van de Dorpsweg, met de rode stroken
  ROOD = 2.2; // hier begint de rode strook

// ---- het spoor buiten het dorp: [opzij, hoogte] van het bed, en [opzij, hoogte, soort] van een rail ----
const BED = [
    [-2.9, 0.02],
    [-1.9, 0.19],
    [1.9, 0.19],
    [2.9, 0.02],
  ],
  STAAF = [
    [-0.036, 0.19, 1],
    [-0.036, SPOOR, 1],
    [-0.036, SPOOR, 2],
    [0.036, SPOOR, 2],
    [0.036, SPOOR, 1],
    [0.036, 0.19, 1],
  ],
  RIJ = BED.length + 2 * STAAF.length,
  // welke punten in een rij samen een vlak maken met hun rechterbuur
  NAAST = [0, 1, 2, 4, 6, 8, 10, 12, 14],
  STUK = 128, // meter per stuk
  STAP = 8,
  RAILVER = 160; // verder weg is een rail dunner dan een beeldpunt: dan een plat bed, met de rails erop getekend
// ---- de bak: doorsnede [opzij, hoogte boven de rails], van onder naar het midden van het dak ----
const SNEDE = [
  [1.24, 0.42],
  [1.39, 0.66],
  [1.43, 1.1],
  [1.44, 1.9],
  [1.41, 2.7],
  [1.33, 3.2],
  [1.16, 3.56],
  [0.84, 3.79],
  [0.42, 3.89],
  [0, 3.92],
];
// soorten: 0 bak, 1 neus en voorkant, 2 onderstel, 3 spullen op het dak, 4 vouwbalg, 5 stroomafnemer
function bak(kop) {
  const V = new Vorm(),
    H = BAK / 2 - 0.35,
    rond = [...SNEDE, ...SNEDE.slice(0, -1).reverse()].map(([z, y], i) => [i < SNEDE.length ? z : -z, y]),
    n = rond.length,
    ringen = [rond.map(([z, y]) => [-H, y + SPOOR, z])],
    recht = kop ? H - 3.1 : H;
  ringen.push(rond.map(([z, y]) => [recht, y + SPOOR, z]));
  if (kop)
    for (let i = 1; i <= 8; i++) {
      const u = i / 8;
      ringen.push(
        rond.map(([z, y]) => {
          const h = klem((y - 0.42) / 3.5, 0, 1),
            // onderaan steekt de neus het verst uit, de voorruit helt naar achteren
            lang = 3.1 - 1.95 * h ** 1.7;
          return [
            recht + lang * Math.sin((u * Math.PI) / 2) ** 0.85,
            y + SPOOR - 0.34 * h * u ** 2.4,
            z * (1 - 0.3 * u ** 3.2),
          ];
        }),
      );
    }
  const nul = V.K.length;
  ringen.forEach((r, i) =>
    r.forEach((p, j) => {
      const a = ringen[Math.max(0, i - 1)][j],
        b = ringen[Math.min(ringen.length - 1, i + 1)][j],
        c = r[Math.max(0, j - 1)],
        d = r[Math.min(n - 1, j + 1)],
        e = i < 2 ? [1, 0, 0] : b.map((q, k) => q - a[k]),
        f = d.map((q, k) => q - c[k]),
        x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
        s = Math.sign(x[1] * (p[1] - 2.2) + x[2] * p[2]) || 1,
        l = Math.hypot(...x) || 1;
      V.punt(
        p,
        x.map((q) => (q * s) / l),
        i > 1 ? 1 : 0,
      );
    }),
  );
  for (let i = 0; i < ringen.length - 1; i++)
    for (let j = 0; j < n - 1; j++) {
      const a = nul + i * n + j;
      V.I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  // bodem en kopwanden: rijen van links naar rechts
  V.vlak(
    [
      [-H, 0.42 + SPOOR, -1.24],
      [recht, 0.42 + SPOOR, -1.24],
      [recht, 0.42 + SPOOR, 1.24],
      [-H, 0.42 + SPOOR, 1.24],
    ],
    [0, -1, 0],
    2,
  );
  for (const [r, s, k] of [
    [ringen[0], -1, 4],
    [ringen[ringen.length - 1], 1, kop ? 1 : 4],
  ])
    for (let j = 0; j < SNEDE.length - 1; j++) {
      const rij = (q) => {
          const a = r[q],
            b = r[Math.min(q + 1, SNEDE.length - 1)],
            c = r[Math.max(q - 1, 0)],
            l = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1,
            N = [(s * (b[1] - c[1])) / l, (-s * (b[0] - c[0])) / l];
          return [V.punt(a, [N[0], N[1], 0.12], k), V.punt([a[0], a[1], -a[2]], [N[0], N[1], -0.12], k)];
        },
        [a, b] = rij(j),
        [c, d] = rij(j + 1);
      V.I.push(a, b, c, c, b, d);
    }
  // draaistellen
  for (const m of kop ? [-STEL, STEL - 0.9] : [-STEL, STEL]) {
    V.doos(m - 1.75, m + 1.75, SPOOR + 0.42, SPOOR + 0.78, 0.98, 1.2, 2);
    V.doos(m - 1.75, m + 1.75, SPOOR + 0.42, SPOOR + 0.78, -1.2, -0.98, 2);
    V.doos(m - 0.35, m + 0.35, SPOOR + 0.3, SPOOR + 0.75, -1.1, 1.1, 2);
    for (const x of [-1.25, 1.25]) for (const z of [-0.78, 0.78]) V.rol([m + x, SPOOR + 0.45, z], 2, 0.45, 0.07, 2);
  }
  // kasten onder de vloer en apparatuur op het dak
  V.doos(-5.6, 3.8, SPOOR + 0.2, SPOOR + 0.45, -1.2, 1.2, 2);
  V.doos(-9, -5.2, SPOOR + 3.8, SPOOR + 4.12, -0.75, 0.75, 3);
  V.doos(1.5, 5.6, SPOOR + 3.8, SPOOR + 4.08, -0.75, 0.75, 3);
  // vouwbalg naar de volgende bak
  V.doos(-BAK / 2 - 0.02, -H + 0.02, SPOOR + 0.75, SPOOR + 3.4, -1.12, 1.12, 4);
  if (!kop) {
    V.doos(H - 0.02, BAK / 2 + 0.02, SPOOR + 0.75, SPOOR + 3.4, -1.12, 1.12, 4);
    // stroomafnemer tot aan de rijdraad
    const staaf = (a, b, r) => {
      const d = b.map((q, i) => (q - a[i]) / 2),
        l = Math.hypot(...d);
      V.blok(
        a.map((q, i) => q + d[i]),
        d,
        [(-d[1] / l) * r, (d[0] / l) * r, 0],
        [0, 0, r],
        5,
      );
    };
    V.doos(-1.9, -0.3, SPOOR + 3.92, SPOOR + 4.05, -0.55, 0.55, 5);
    for (const z of [-0.3, 0.3]) staaf([-0.5, SPOOR + 4.05, z], [-1.95, SPOOR + 4.72, z * 0.7], 0.035);
    staaf([-1.95, SPOOR + 4.72, 0], [-0.9, SPOOR + 5.42, 0], 0.035);
    V.doos(-1.98, -1.92, SPOOR + 4.69, SPOOR + 4.75, -0.3, 0.3, 5);
    V.doos(-1.05, -0.75, SPOOR + 5.42, SPOOR + 5.47, -0.8, 0.8, 5);
  }
  return V;
}

const TREIN_V =
    KOP +
    `
      in vec3 position,a_n;
      in float a_k;
      in vec4 i_a,i_b;
      uniform mat4 viewMatrix,projectionMatrix;
      uniform vec3 uOog;
      out vec3 vP,vN,vL;
      flat out vec3 vE; // je oog, gezien vanuit de bak
      flat out float vK;
      flat out vec4 vI;
      void main(){
        float c=cos(i_a.z),s=sin(i_a.z);
        mat2 R=mat2(c,-s,s,c);
        // alleen een bak met stroomafnemer laat hem zien
        vL=a_k>4.5&&i_b.w<.5?vec3(0.,2.,0.):position;
        vP=vec3(R*vL.xz,vL.y).xzy+i_a.xwy;
        vN=vec3(R*a_n.xz,a_n.y).xzy;
        vE=vec3((uOog.xz-i_a.xy)*R,uOog.y).xzy;
        vK=a_k;
        vI=i_b;
        gl_Position=projectionMatrix*(viewMatrix*vec4(vP,1.));
      }
    `,
  // vI: 0 kleurstelling, met achter de komma hoe ver de deuren aan de kant van het perron open zijn, 1 nummer, 2 lampen (1 wit, -1 rood), 3 stroomafnemer, met .25 erbij als het perron links ligt
  TREIN_F =
    KOP +
    LICHT +
    VLAKTE +
    `
      in vec3 vP,vN,vL;
      flat in vec3 vE;
      flat in float vK;
      flat in vec4 vI;
      out vec4 o;
      float vak(vec2 p,vec2 h,float r,float f){
        vec2 q=abs(p)-h+r;
        return smoothstep(f,-f,length(max(q,0.))+min(max(q.x,q.y),0.)-r);
      }
      void main(){
        vec3 N=normalize(vN),V=normalize(uOog-vP);
        if(dot(N,V)<0.)N=-N;
        float y=vL.y-${SPOOR},f=length(fwidth(vL))*.6+.004,glas=0.,mat_=0.,inkijk=0.;
        vec3 a=vec3(.030,.030,.032),licht=vec3(0.);
        const vec3 geel=vec3(.72,.43,.018),blauw=vec3(.010,.028,.105),wit=vec3(.60,.61,.60),grijs=vec3(.17,.175,.18);
        if(vK<1.5){
          bool intercity=vI.x<.5;
          vec3 lak=intercity?geel:wit;
          float dak=smoothstep(3.42-f,3.42+f,y);
          // blauwe baan langs de ramen en een donkere onderkant
          float baan=smoothstep(1.42-f,1.42+f,y)*smoothstep(2.86+f,2.86-f,y);
          a=mix(lak,blauw,intercity?baan*.96:max(baan,smoothstep(.86+f,.86-f,y)));
          a=mix(a,blauw,smoothstep(.62+f,.62-f,y));
          if(vK<.5){
            // twee deuren per kant, elk met twee ruiten
            float x=abs(vL.x+.4)-6.1,deur=vak(vec2(x,y-1.72),vec2(.68,1.14),.06,f);
            // de achterste bak staat andersom, dus daar zit het perron aan de andere kant
            float op=vL.z*(vI.z<-.5?-1.:1.)*(fract(vI.w)>.1?-1.:1.)>0.?fract(vI.x)*.72:0.,gat=op>0.?deur*smoothstep(op-f,op-f*3.,abs(x)):0.;
            if(op>0.){
              // twee deuren schuiven opzij, voor de ramen langs
              deur=vak(vec2(abs(x)-.34-op,y-1.72),vec2(.34,1.14),.04,f);
            }
            a=mix(a,intercity?geel*.92:geel,deur);
            a*=1.-.7*deur*max(smoothstep(.02+f,.0,abs(x)-op),smoothstep(.035+f,.01,abs(abs(x)-.67-op)));
            float rd=vak(vec2(abs(x)-.33-op,y-2.08),vec2(.21,.52),.08,f);
            // zijramen
            float w=fract(vL.x/1.9+.5)-.5,vrij=smoothstep(.8,.95,abs(x))*step(abs(vL.x),${(BAK / 2 - 1.1).toFixed(2)});
            float ra=vak(vec2(w*1.9,y-2.14),vec2(.78,.45),.12,f)*vrij;
            // van ver lopen de ramen in elkaar over
            ra=mix(ra,smoothstep(.5+f,.5-f,abs(y-2.14))*.8*vrij,smoothstep(.25,.7,f));
            glas=max(op>0.?ra*(1.-deur):ra,rd);
            // zitplaatsen en lampen binnen, vaag door het getinte glas
            float r=fract(sin(floor(vL.x/1.9+.5)*12.9+floor(vI.x)*7.)*437.5);
            licht=vec3(1.,.80,.52)*(.02+.03*r+.05*smoothstep(2.35,2.55,y))*glas;
            // het halletje: lichte wanden, een donkere vloer en een lamp
            if(gat>0.){
              // kijk door de opening naar binnen: twee zijwanden met een stang, vloer, plafond en de dichte deur aan de overkant
              float kz=sign(vL.z),m=sign(vL.x+.4)*6.1-.4;
              vec3 p=vec3(vL.x-m,y,vL.z*kz),d=normalize(vec3(vL.x-vE.x,vL.y-vE.y,(vL.z-vE.z)*kz));
              float tz=(p.z+1.3)/max(-d.z,.001),tx=(.95-p.x*(d.x>0.?1.:-1.))/max(abs(d.x),.001),ty=(d.y>0.?2.95-p.y:p.y-.58)/max(abs(d.y),.001),
                diep=min(tz,min(tx,ty));
              vec3 h=p+d*diep;
              vec3 hal=vec3(.30,.31,.31);
              if(diep==tz){
                float over=vak(vec2(h.x,h.y-1.72),vec2(.68,1.14),.06,.01);
                hal=mix(hal,geel,over);
                hal=mix(hal,vec3(.34,.42,.46),vak(vec2(abs(h.x)-.33,h.y-2.08),vec2(.21,.52),.08,.01));
                hal*=1.-.6*over*smoothstep(.02,.0,abs(h.x));
              } else if(diep==ty)hal=d.y>0.?mix(vec3(.4),vec3(2.2,2.1,1.9),step(abs(h.x),.16)):vec3(.045,.047,.055)*(.8+.4*texture(tRuis,h.xz*2.).r);
              else hal=mix(hal,geel,smoothstep(.05,.03,abs(h.z-.75))*step(.9,h.y)*step(h.y,2.5));
              // onderin en achterin is het donkerder
              hal*=(.55+.45*smoothstep(.58,1.5,h.y))*(.6+.4*smoothstep(-1.5,1.2,h.z));
              a=mix(a,hal*.6,gat);
              glas*=1.-gat;
              licht=mix(licht,hal*.5,gat);
              inkijk=gat;
            }
          } else {
            // voorruit, met de zijruitjes van de cabine
            float z=abs(vL.z),voor=smoothstep(.35,.6,abs(N.x));
            glas=vak(vec2(z,y-2.42),vec2(1.12,.56),.2,f)*voor;
            glas=max(glas,vak(vec2(vL.x-${(BAK / 2 - 2.6).toFixed(2)},y-2.3),vec2(.42,.42),.1,f)*(1.-voor));
            a=mix(a,mix(geel,blauw,smoothstep(2.0-f,2.0+f,y)*smoothstep(3.12+f,3.12-f,y)),voor);
            a=mix(a,vec3(.02),voor*smoothstep(.66+f,.66-f,y));
            // koplampen of sluitseinen
            float l=smoothstep(.13+f,.13-f,length(vec2(z-.72,y-1.32)))*voor,m=smoothstep(.10+f,.10-f,length(vec2(z,y-3.2)))*voor;
            a=mix(a,vec3(.4),l);
            licht+=vI.z>.5?vec3(9.,7.6,5.4)*max(l,m):vI.z<-.5?vec3(5.,.10,.05)*l:vec3(0.);
          }
          a=mix(a,grijs,dak);
          glas*=1.-dak;
          a*=.90+.10*smoothstep(.4,1.6,y);
          a=mix(a,vec3(.008,.010,.012),glas);
          mat_=(1.-dak)*(1.-inkijk);
        } else if(vK>2.5&&vK<3.5)a=grijs*.8;
        else if(vK>3.5&&vK<4.5)a=vec3(.022)*(.6+.8*smoothstep(.2,.5,abs(fract(vL.x*9.)-.5)));
        else if(vK>4.5)a=vec3(.09,.05,.04);
        else a*=.7+.6*texture(tRuis,vL.xy*.4).r;
        vec4 l1,l2;
        plek(vP,l1,l2);
        float zl=dot(N,uZon)>0.?zonlicht(vP,N):0.,ao=vK>1.5&&vK<2.5?.45:.5+.5*smoothstep(0.,1.6,y);
        vec3 c=a*(EZ*max(dot(N,uZon),0.)*zl+omgevingp(N,l1,l2)*ao)*PI1;
        if(mat_>0.){
          float F=mix(.04,.07,glas)+.93*pow(1.-max(dot(N,V),0.),5.);
          vec3 R=reflect(-V,N);
          // onder de horizon spiegelt het land naast het spoor
          vec3 h=mix(vec3(.16,.17,.07),lin(lucht(vec3(R.x,max(R.y,.02),R.z),mix(3.5,2.,glas))),smoothstep(-.06,.05,R.y));
          c=mix(c,h,clamp(F*mix(.55,.62,glas),0.,1.)*mat_);
          vec3 H=normalize(V+uZon);
          c+=EZ*zl*pow(max(dot(N,H),0.),mix(90.,500.,glas))*.35*mat_;
        }
        c+=licht;
        o=vec4(klaar(c,vP),1.-vI.y/255.);
      }
    `;

export class Trein {
  /** spoor uit spoor.json, weg = Lijn van de Dorpsweg uit verkeer.js; spoorlijn.js maakt er een andere lijn van */
  constructor(M, spoor, weg) {
    this.M = M;
    this.g = new T.Group();
    M.voertuigen.add(this.g);
    this.lijn = spoor.sporen.map(rails);
    this.los = (spoor.los || []).map(rails); // hier rijdt geen trein
    this.kruisen = KRUISEN;
    this.oog = new T.Vector3();
    this.nul = new T.Matrix4();
    this.terug = [new T.Matrix4(), new T.Matrix4()];
    this.aan = true;
    this.tijd = 0;
    this.overwegen = [];
    this.maakOverweg(weg);
    for (const w of this.overwegen) this.g.add(w.g);
    this.stellen = this.lijn.map((l, b) => {
      const t = { b, l, nr: NR + b, v: TOP, vorige: b };
      this.begin(t);
      t.s = this.eerste(b);
      return t;
    });
    this.maakBakken();
    const P = (this.perron = this.maakPerron()),
      wereldKijk = new T.Vector3(),
      // een andere spoorlijn kan er al iets bij doen
      voor = M.ophoging.bind(M);
    this.leiding = this.maakLeiding(spoor);
    this.g.add(this.leiding.g);
    // onder het spoor door, zie tunnels.js: daar telt het perron erboven niet mee
    const onder = (x, z, h) => M.terrein.tunnels?.hoogte(x, z, h);
    M.ophoging = (x, z, h) =>
      M.dek?.hoogte(x, z, h) ??
      onder(x, z, h) ??
      this.overwegen.reduce((n, w) => n + w.hoogte(x, z), voor(x, z, h) + P.hoogte(x, z));
    // het perron ligt over struiken en bermen heen die op de kaart dicht zijn
    const vast = M.vast.bind(M);
    M.vast = (x, z, h) => (h < LAAG || !P.op(x, z, 0, 4)) && vast(x, z, h);
    this.g.add(P.g);
    // dichtbij en voor je neus: dan mag daar niemand zomaar verschijnen
    this.halte = new Halte(P, TOP, (x, z) => {
      const dx = x - this.oog.x,
        dz = z - this.oog.z,
        d = Math.hypot(dx, dz);
      M.cam.getWorldDirection(wereldKijk);
      return d < 12 || (d < 140 && (dx * wereldKijk.x + dz * wereldKijk.z) / d > 0.3);
    });
    this.maakVer();
    this.schaduw = new Schaduwen(M, 12, 0.215);
    this.g.add(this.schaduw.o);
    this.tik(0);
  }
  /** wat per spoorlijn anders is */
  maakOverweg(weg) {
    this.overweg = new Overweg(this.M, this.lijn, weg, { half: WEG, rood: ROOD });
    this.overwegen.push(this.overweg);
  }
  maakPerron() {
    return new Perron(this.M, this.lijn);
  }
  maakLeiding({ portalen }) {
    return new Bovenleiding(this.M, this.lijn, portalen, this.overweg);
  }
  /** de eerste is een halve minuut na het laden bij de overweg, de tweede komt later van de andere kant */
  eerste(b) {
    return this.overweg.kruis[b] - TOP * (b ? 95 : 50);
  }
  /**
   * ook de andere wegen over het spoor krijgen slagbomen; net = wegennet.js, dat er pas later is
   * Komt er land bij, dan kan er weer een weg bij zijn: vraag het dan nog een keer.
   */
  slagbomen(net) {
    for (const k of this.kruisen) {
      if (this.overwegen.some((w) => w.k === k)) continue;
      const [x, z] = k;
      let q = null,
        d = 6;
      for (const w of net.wegen) {
        const n = w.s === 0 ? bijWeg(w, x, z) : d;
        if (n < d) [q, d] = [w, n];
      }
      if (!q) continue;
      const w = new Overweg(this.M, [...this.lijn, ...this.los], new Lijn(q.P, 2, 1), { half: q.h, rood: 0, x, z });
      w.k = k;
      this.g.add(w.g);
      this.overwegen.push(w);
      // zonder slagbomen was hij dicht voor verkeer, zie `dicht` in bouw/buiten.py
      net.open(q);
    }
  }
  begin(t) {
    t.soort = t.vorige = 1 - t.vorige;
    t.n = t.soort ? 4 : 6;
    t.s = 0;
    t.v = TOP;
    Object.assign(t, { klok: 0, geweest: false, open: false, deur: 0 });
    t.rust = 20 + Math.random() * 60;
    t.bak = Array.from({ length: t.n }, () => ({ maat: [BAK, 2.88, 4.1] }));
  }
  toon(a) {
    this.aan = this.g.visible = a;
    if (!a) for (const w of this.overwegen) w.open();
  }
  maakBakken() {
    const mat = new T.RawShaderMaterial({
      glslVersion: T.GLSL3,
      uniforms: this.M.U,
      side: T.DoubleSide,
      vertexShader: TREIN_V,
      fragmentShader: TREIN_F,
    });
    this.sets = [true, false].map((kop) => {
      const g = bak(kop).klaar(new T.InstancedBufferGeometry()),
        maak = () => new T.InstancedBufferAttribute(new Float32Array(12 * 4), 4).setUsage(T.DynamicDrawUsage),
        A = maak(),
        B = maak(),
        o = new T.Mesh(g, mat);
      g.setAttribute('i_a', A);
      g.setAttribute('i_b', B);
      g.instanceCount = 0;
      o.frustumCulled = false;
      this.g.add(o);
      return { g, A, B, o };
    });
  }
  /** buiten het dorp ligt er nog geen spoor: een bed van ballast met schouders, bielzen in de shader en twee echte rails */
  maakVer() {
    const [x0, y0, x1, y1] = this.M.I.rand,
      P = [],
      Q = [],
      stuk = [],
      u = {},
      dorp = (l, s) => l.op(s, 0, u) && u.x > x0 && u.x < x1 && -u.z > y0 && -u.z < y1;
    // een los spoor ligt een tikje lager: bij een wissel liggen er twee over elkaar
    for (const [l, laag] of [...this.lijn.map((l) => [l, 0]), ...this.los.map((l) => [l, 0.012])])
      for (let s0 = 0; s0 < l.lang; s0 += STUK) {
        // van dichtbij alles, verderop alleen de bovenkant met grotere stappen
        const dicht = [],
          ver = [];
        let vorig = false;
        for (let k = 0; k <= STUK / STAP; k++) {
          const s = s0 + k * STAP,
            n = P.length / 3;
          if (s > l.lang || dorp(l, s)) {
            vorig = false;
            continue;
          }
          for (const [x, y] of BED) {
            P.push(u.x - u.dz * x, y - laag, u.z + u.dx * x);
            Q.push(x, s, 0);
          }
          // per rail: buitenkant, bovenkant, binnenkant; soort 1 is opzij en 2 is bovenop
          for (const kant of [-0.75, 0.75])
            for (const [x, y, wat] of STAAF) {
              P.push(u.x - u.dz * (kant + x), y - laag, u.z + u.dx * (kant + x));
              Q.push(kant + x, s, wat);
            }
          const m = n - RIJ;
          if (vorig) {
            for (const k of NAAST) dicht.push(m + k, m + k + 1, n + k, n + k, m + k + 1, n + k + 1);
            // twee stappen achter elkaar worden een vlak
            const L = ver.length;
            if (k % 2 === 0 && L && ver[L - 1] === m + 2) ver.splice(L - 4, 4, n + 1, n + 1, ver[L - 5], n + 2);
            else ver.push(m + 1, m + 2, n + 1, n + 1, m + 2, n + 2);
          }
          vorig = true;
        }
        if (dicht.length) stuk.push([dicht, ver]);
      }
    const pos = new T.BufferAttribute(new Float32Array(P), 3),
      a_q = new T.BufferAttribute(new Float32Array(Q), 3);
    const mat = new T.RawShaderMaterial({
      glslVersion: T.GLSL3,
      uniforms: this.M.U,
      side: T.DoubleSide,
      vertexShader:
        KOP +
        `
            in vec3 position;
            in vec3 a_q;
            uniform mat4 viewMatrix,projectionMatrix;
            out vec3 vP;
            out vec3 vQ;
            void main(){
              vP=position;
              vQ=a_q;
              gl_Position=projectionMatrix*(viewMatrix*vec4(position,1.));
              gl_Position.z-=.00003*gl_Position.w;
            }
          `,
      fragmentShader:
        KOP +
        LICHT +
        JAAR +
        `
            in vec3 vP;
            in vec3 vQ;
            out vec4 o;
            void main(){
              float f=fwidth(vQ.x)+.003,fs=fwidth(vQ.y)/.65,q=abs(vQ.x);
              vec4 r=texture(tRuis,vP.xz*.9);
              // steenslag: grijsbruin, van dichtbij losse stenen
              float ds=distance(vP,uOog),kei=texture(tRuis,vP.xz*.17+vP.y).b;
              vec3 a=vec3(.125,.108,.094)*(.6+.8*r.g)*(1.+smoothstep(50.,6.,ds)*(smoothstep(.5,.75,kei)*.9-.35));
              float b=mix(smoothstep(.20+fs,.20-fs,abs(fract(vQ.y/.65)-.5)),.4,smoothstep(.2,.7,fs))*smoothstep(1.25+f,1.25-f,q);
              a=mix(a,vec3(.25,.245,.235),b);
              a=mix(a,vec3(.075,.050,.038),smoothstep(.06+f,.0,abs(q-.75)));
              // naast de rail ligt roest en remstof
              a=mix(a,vec3(.085,.056,.040),.75*smoothstep(.16+f,.03,abs(q-.75)));
              vec3 N=vec3(0.,1.,0.);
              float glim=0.;
              if(vQ.z<.5)a=mix(a,SNEEUW,sneeuwdek(vP,N,mix(.78,.62,b)));
              if(vQ.z>.5){
                bool boven=vQ.z>1.5;
                a=boven?vec3(.22,.21,.20):vec3(.070,.042,.028);
                glim=boven?.5:0.;
                if(!boven)N=normalize(cross(dFdx(vP),dFdy(vP)));
                if(dot(N,vP-uOog)>0.)N=-N;
              }
              vec3 c=a*(EZ*max(dot(N,uZon),0.)+omgeving(N))*PI1;
              if(glim>0.){
                vec3 R=reflect(normalize(vP-uOog),N);
                R.y=max(R.y,.02);
                c=mix(c,lin(lucht(R,3.)),glim);
              }
              o=vec4(klaar(c,vP),1.);
            }
          `,
    });
    this.bed = stuk.map((L) =>
      L.map((I) => {
        const g = new T.BufferGeometry(),
          doos = new T.Box3(),
          punt = new T.Vector3();
        g.setAttribute('position', pos);
        g.setAttribute('a_q', a_q);
        g.setIndex(I);
        for (const i of I) doos.expandByPoint(punt.fromBufferAttribute(pos, i));
        g.boundingSphere = doos.getBoundingSphere(new T.Sphere());
        const o = new T.Mesh(g, mat);
        o.renderOrder = 5;
        this.g.add(o);
        return o;
      }),
    );
  }
  /** jij en stil zoals in leven.js; verkeer om te zien of er nog iemand op de overweg staat */
  tik(dt, jij, stil = [], verkeer, buiten) {
    if (jij?.h < LAAG) jij = null; // onder het spoor door sta je niet in de weg
    if (!this.aan) return;
    this.tijd += dt;
    const W = this.overweg,
      // auto's en fietsers die nu op een van de andere overwegen staan
      daar = (buiten?.stukken || []).filter((a) => this.overwegen.some((w) => w !== W && w.op(a))),
      u = {},
      w = {};
    this.stellen.forEach((t, b) => {
      const { l } = t;
      // wat staat er op het spoor?
      let gat = 1e9;
      const kijk = (s) => {
        if (s > t.s - 1 && s - t.s < gat) gat = s - t.s;
      };
      for (const j of jij ? [jij, ...stil] : stil) {
        const [s, , e] = l.bij(j.x, j.z);
        if (e < 1.75 + Math.min(j.maat[0], 5) / 2) kijk(s - 3 - j.maat[0] / 2);
      }
      for (const a of verkeer?.L || [])
        if (!a.route && Math.abs(a.s - W.s) < LAGE + a.maat[0] / 2) {
          const [s, , e] = l.bij(a.x, a.z);
          if (e < 1.7 + a.maat[0] / 2) kijk(s - 5);
        }
      for (const a of daar) {
        const [s, , e] = l.bij(a.x, a.z);
        if (e < 1.7 + a.maat[0] / 2) kijk(s - 5);
      }
      // rustig remmen als het kan, hard als het moet: een trein raakt hier nooit iemand
      const stop = gat - 2,
        nodig = t.v ** 2 / (2 * Math.max(0.3, stop));
      if (gat < 900 && (nodig > 1 || t.rem)) {
        t.rem = true;
        t.v = stop < 0.5 ? 0 : Math.max(0, t.v - Math.max(0.4, nodig) * dt);
        if (t.v > 2 && !(t.fluit > 0)) {
          t.fluit = 5;
          this.opFluit?.(t.x, t.z);
        }
        if (gat > 200 && nodig < 0.4) t.rem = false;
      } else {
        t.rem = false;
        // zit jij erin, dan bepaalt machinist.js hoe hard hij gaat
        t.v = t.rijd ? t.rijd(dt) : this.halte.vaart(t, dt);
      }
      t.fluit = (t.fluit || 0) - dt;
      t.s += t.v * dt;
      if (t.s - t.n * BAK > l.lang) {
        t.rust -= dt;
        if (t.rust < 0) this.begin(t);
      }
      const rijdt = t.s - t.n * BAK < l.lang;
      l.op(t.s, 0, u);
      t.x = u.x;
      t.z = u.z;
      t.bak.forEach((k, i) => {
        // een bak hangt tussen zijn twee draaistellen
        const m = t.s - (i + 0.5) * BAK;
        k.zicht = rijdt && m > STEL + 5 && m < l.lang - STEL - 5;
        l.op(m + STEL, 0, u);
        l.op(m - STEL, 0, w);
        const dx = u.x - w.x,
          dz = u.z - w.z;
        k.x = (u.x + w.x) / 2;
        k.z = (u.z + w.z) / 2;
        k.r = Math.atan2(-dz, dx);
        k.kijk = Math.atan2(-dx, -dz);
        k.v = t.v;
      });
      // beweging sinds het vorige beeld, gemeten bij het stuk trein dat het dichtst bij de camera is
      const s = klem(l.bij(this.oog.x, this.oog.z)[0], t.s - t.n * BAK, t.s);
      l.op(s, 0, u);
      this.terug[b].makeTranslation(-u.dx * t.v * dt, 0, -u.dz * t.v * dt);
    });
    this.halte.tik(dt, this.stellen, jij);
    // dicht zolang er een trein aankomt of nog op de overweg staat
    for (const w of this.overwegen)
      w.tik(
        dt,
        this.stellen.some((t, b) => t.s > w.kruis[b] - AAN && t.s - t.n * BAK < w.kruis[b] + 8),
      );
  }
  /** stilgezet beeld: niets schuift nog */
  zet() {
    for (const m of this.terug) m.identity();
  }
  bij(oog, f) {
    this.oog.copy(oog);
    if (!this.aan) return;
    for (const [dicht, ver] of this.bed) {
      const { center: c, radius: r } = dicht.geometry.boundingSphere;
      dicht.visible = Math.hypot(c.x - oog.x, c.z - oog.z, oog.y) < RAILVER + r;
      ver.visible = !dicht.visible;
    }
    const { blik } = this.M,
      n = [0, 0],
      dicht = [];
    for (const t of this.stellen)
      t.bak.forEach((k, i) => {
        if (!k.zicht) return;
        dicht.push(k);
        if (t.binnen && i === (t.zitBak || 0)) return; // je zit erin: dan tekent cabine.js of coupe.js hem
        if (!blik.ziet(k.x, 2, k.z, BAK / 2 + 2)) return;
        const kop = i === 0 || i === t.n - 1 ? 0 : 1,
          q = this.sets[kop],
          j = n[kop]++;
        q.A.setXYZW(j, k.x, k.z, k.r + (i && !kop ? Math.PI : 0), 0);
        q.B.setXYZW(
          j,
          t.soort + 0.9 * (t.deur || 0),
          this.ver ? 19 : t.nr,
          kop ? 0 : i ? -1 : 1,
          (i === 1 || i === t.n - 3 ? 1 : 0) + (this.perron.L[t.b].kant < 0 ? 0.25 : 0),
        );
      });
    this.sets.forEach((q, i) => {
      q.g.instanceCount = n[i];
      q.o.visible = n[i] > 0;
      q.A.needsUpdate = q.B.needsUpdate = true;
    });
    this.schaduw.zet(dicht, oog);
    this.leiding.bij(oog, f);
    this.perron.bij(oog);
    for (const { m, g } of this.overwegen)
      g.visible = blik.ziet(m.x, 2, m.z, 40) && Math.hypot(m.x - oog.x, m.z - oog.z) < 1500;
  }
  dingen() {
    return this.aan && !this.ver ? this.terug.map((m, i) => [NR + i, this.nul, m]) : [];
  }
  /** staat hier een trein, een dichte slagboom of de voet van een portaal? */
  raak(x, z, h) {
    if (!this.aan || h < LAAG) return null;
    for (const t of this.stellen)
      for (const k of t.bak) {
        const dx = x - k.x,
          dz = z - k.z;
        if (!k.zicht || dx * dx + dz * dz > 180) continue;
        const s = Math.sin(k.kijk),
          c = Math.cos(k.kijk);
        if (Math.abs(dx * c - dz * s) < 1.5 && Math.abs(dx * s + dz * c) < BAK / 2) return t;
      }
    for (const w of this.overwegen) if (w.raak(x, z)) return w;
    return this.leiding.raak(x, z) || this.perron.raak(x, z);
  }
  /** de dichtstbijzijnde overweg waar de bel gaat */
  bel(x, z) {
    const d = (w) => Math.hypot(w.m.x - x, w.m.z - z);
    return this.overwegen.filter((w) => w.rood).sort((a, b) => d(a) - d(b))[0]?.m;
  }
  /** van de overwegen buiten het dorp de dichtstbijzijnde: daar rijdt het verkeer dat nu in beeld is */
  naaste({ x, z }) {
    const d = (w) => Math.hypot(w.m.x - x, w.m.z - z);
    return this.overwegen.filter((w) => w !== this.overweg).sort((a, b) => d(a) - d(b))[0];
  }
  /** het dichtstbijzijnde stuk trein, voor het geluid */
  dichtbij(x, z) {
    let b = null;
    for (const t of this.aan ? this.stellen : [])
      for (const k of t.bak) {
        if (!k.zicht) continue;
        const d = Math.hypot(k.x - x, k.z - z);
        if (!b || d < b.d)
          b = { d, x: k.x, z: k.z, v: t.v, zit: !!t.rijd || !!t.binnen, gas: t.rijd ? t.gas || 0 : 0.3 };
      }
    return b;
  }
}

// ---- een overweg: in de Dorpsweg, bij station Hollandsche Rading en in Groenekan ----
export class Overweg {
  /** half = halve breedte van de weg, rood = hier begint de rode strook (0 = geen), x en z = ongeveer hier; zonder is het de Dorpsweg */
  constructor(M, lijnen, weg, { half, rood, x, z }) {
    Object.assign(this, { weg, half, strook: rood });
    this.g = new T.Group();
    // waar kruist elk spoor de weg
    const u = {},
      snij = lijnen.flatMap((l) => {
        let b = [1e9, 0, 0, l];
        for (let s = 0; s < weg.lang; s += 0.5) {
          weg.op(s, 0, u);
          if (x === undefined ? u.x > -1100 : Math.hypot(u.x - x, u.z - z) > 30) continue;
          const [q, , e] = l.bij(u.x, u.z);
          if (e < b[0]) b = [e, s, q, l];
        }
        // een zijspoor hoeft niet tot aan deze weg te komen
        return b[0] < 1 ? [b] : [];
      });
    this.kruis = snij.map((b) => b[2]);
    const S = snij.map((b) => b[1]),
      van = Math.min(...S),
      tot = Math.max(...S),
      // liggen de sporen verder uit elkaar, dan is alles zoveel langer
      w = Math.max(0, (tot - van) / 2 - 3.2);
    this.s = (van + tot) / 2;
    Object.assign(this, { laag: LAGE + w, boom: BOOM + w, wacht: STREEP + w });
    this.m = weg.op(this.s, 0, {});
    this.sporen = snij.map((b) => ({ ds: b[1] - this.s, l: b[3].op(b[2], 0, {}) }));
    // loopt de weg hier met een bocht over het spoor?
    this.krom = [-1, 1].some((r) => {
      const { x, z } = weg.op(this.s + r * (this.laag + HELLING), 0, {});
      return Math.abs((z - this.m.z) * this.m.dx - (x - this.m.x) * this.m.dz) > 1;
    });
    this.dicht = false;
    this.lampen = 0; // seconden dat de lampen al branden
    this.stand = 1; // 1 = omhoog, 0 = dicht
    this.tijd = 0;
    this.U = { ...M.U, uLamp: { value: new T.Vector4() }, uNr: { value: 0 } };
    this.UB = { ...this.U, uNr: { value: 0 } };
    this.maakDek(M);
    this.maakPalen();
    this.zetBomen();
  }
  /** plek langs en naast de weg, vanaf het midden van de overweg */
  lokaal(x, z) {
    const { m, weg } = this,
      dx = x - m.x,
      dz = z - m.z,
      recht = [dx * m.dx + dz * m.dz, dz * m.dx - dx * m.dz];
    // dichtbij met de bocht van de weg mee
    if (!this.krom || Math.hypot(dx, dz) > this.laag + 20) return recht;
    const [s, o] = weg.bij(x, z);
    return s < 0.5 || s > weg.lang - 0.5 ? recht : [s - this.s, o];
  }
  profiel(a) {
    const t = klem((this.laag + HELLING - Math.abs(a)) / HELLING, 0, 1);
    return (SPOOR + 0.015) * t * t * (3 - 2 * t);
  }
  /** de weg loopt hier iets omhoog naar het spoor */
  hoogte(x, z) {
    const { m } = this;
    if (Math.max(Math.abs(x - m.x), Math.abs(z - m.z)) > this.laag + 13.4) return 0;
    const [a, b] = this.lokaal(x, z);
    return this.profiel(a) * klem((this.half + 0.8 - Math.abs(b)) / 0.8, 0, 1);
  }
  /** staat of rijdt dit voertuig hier op het spoor? */
  op(a) {
    const [p, q] = this.lokaal(a.x, a.z);
    return Math.abs(p) < this.laag + a.maat[0] / 2 && Math.abs(q) < this.half + 2;
  }
  /** meters tot de stopstreep voor een voertuig dat naar kijk toe rijdt, of null als het hier niet langs komt */
  streep(x, z, kijk) {
    const m = this.krom ? this.weg.op(this.weg.bij(x, z)[0], 0, {}) : this.m,
      mee = -Math.sin(kijk) * m.dx - Math.cos(kijk) * m.dz,
      [p, q] = this.lokaal(x, z);
    return Math.abs(mee) < 0.75 || Math.abs(q) > this.half + 2 ? null : -p * Math.sign(mee) - this.wacht;
  }
  punt(a, o, y) {
    const { m } = this;
    if (!this.krom) return [m.x + m.dx * a - m.dz * o, y, m.z + m.dz * a + m.dx * o];
    const u = this.weg.op(this.s + a, o, {});
    return [u.x, y, u.z];
  }
  /** asfalt met rode stroken, dat over de rails heen loopt */
  maakDek(M) {
    const P = [],
      Q = [],
      I = [],
      { half } = this,
      // zonder rode strook is er een streep in het midden en een langs de kant
      strook = this.strook || half + 9,
      X = [-half - 0.7, -half, 0, half, half + 0.7],
      L = this.laag + HELLING,
      n = Math.round(L * 2.56);
    for (let i = 0; i <= n; i++) {
      const a = -L + (2 * L * i) / n,
        // met de bocht van de weg mee
        w = this.weg.op(this.s + a, 0, {});
      X.forEach((o, j) => {
        const rand = j === 0 || j === 4;
        P.push(w.x - w.dz * o, rand ? 0 : this.profiel(a) + 0.006, w.z + w.dx * o);
        Q.push(a, o);
      });
      if (i)
        for (let j = 0; j < 4; j++) {
          const k = i * 5 + j;
          I.push(k - 5, k - 4, k, k, k - 4, k + 1);
        }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3));
    g.setAttribute('a_q', new T.BufferAttribute(new Float32Array(Q), 2));
    g.setIndex(I);
    // elk spoor als lijn in het vlak: punt en richting
    const sp = this.sporen.map(({ l }) => new T.Vector4(l.x, l.z, l.dx, l.dz)),
      o = new T.Mesh(
        g,
        new T.RawShaderMaterial({
          glslVersion: T.GLSL3,
          uniforms: { ...M.U, uSp: { value: sp } },
          side: T.DoubleSide,
          vertexShader:
            KOP +
            `
              in vec3 position;
              in vec2 a_q;
              uniform mat4 viewMatrix,projectionMatrix;
              out vec3 vP;
              out vec2 vQ;
              void main(){
                vP=position;
                vQ=a_q;
                gl_Position=projectionMatrix*(viewMatrix*vec4(position,1.));
                gl_Position.z-=.00002*gl_Position.w;
              }
            `,
          fragmentShader:
            KOP +
            LICHT +
            VLAKTE +
            `
              in vec3 vP;
              in vec2 vQ;
              uniform vec4 uSp[${sp.length}];
              uniform sampler2DArray tLaag;
              out vec4 o;
              void main(){
                float f=fwidth(vQ.y)+.004,q=abs(vQ.y),fa=fwidth(vQ.x)+.004;
                vec4 r=texture(tRuis,vP.xz*.37);
                // zelfde asfalt als de rest van de weg, zie wereld.js
                vec2 uv=vP.xz*vec2(1.,1.)/3.;
                vec4 t0=texture(tLaag,vec3(uv,16.),LB),t1=texture(tLaag,vec3(uv,17.),LB);
                float rd=smoothstep(${strook.toFixed(2)}-f,${strook.toFixed(2)}+f,q);
                vec3 a=mix(t0.rgb*vec3(1.17,1.11,1.02),t1.rgb,rd)*${this.strook ? '1.4' : 'vec3(.76,.81,.88)'}; // met de glans van de weg erbij, op het oog gelijk gemaakt
                a*=.78+.44*(texture(tRuis,vP.xz*.0131).r*.55+texture(tRuis,vP.xz*.057).r*.45);
                a*=1.-.26*smoothstep(.58,.82,texture(tRuis,vP.xz*.19+.3).r);
                float hol=mix(t0.a,t1.a,rd);
                // onderbroken streep naast de rode strook, stopstreep voor de slagboom
                float st=smoothstep(.06+f,.06-f,abs(q-${strook.toFixed(2)}))*smoothstep(.25+fa,.25-fa,abs(fract(vQ.x/3.)-.5)*.66);
                if(${this.strook ? 'false' : 'true'})st=max(smoothstep(.06+f,.06-f,abs(q-${(half - 0.25).toFixed(2)})),smoothstep(.06+f,.06-f,q)*smoothstep(1.5+fa,1.5-fa,abs(fract(vQ.x/12.)-.5)*12.)*step(${this.laag.toFixed(1)},abs(vQ.x)));
                float kant=vQ.x*vQ.y;
                st=max(st,smoothstep(.15+fa,.15-fa,abs(abs(vQ.x)-${(this.wacht - 0.4).toFixed(2)}))*step(kant,0.)*step(.15,q));
                a=mix(a,vec3(.46,.46,.44),st*step(q,${half.toFixed(2)})*(.7+.4*r.b));
                // platen tussen en naast de rails
                for(int i=0;i<${sp.length};i++){
                  vec2 d=vP.xz-uSp[i].xy;
                  float e=abs(d.x*uSp[i].w-d.y*uSp[i].z),l=dot(d,uSp[i].zw),fe=fwidth(e)+.003;
                  float pl=smoothstep(1.45+fe,1.45-fe,e);
                  a=mix(a,vec3(.115,.112,.108)*(.75+.5*r.g)*(1.-.5*smoothstep(.02+fe,.0,abs(fract(l/1.2)-.5)*1.2)),pl);
                  a=mix(a,vec3(.012),smoothstep(.075+fe,.075-fe,abs(e-.735)));
                  a=mix(a,vec3(.30,.29,.28),smoothstep(.036+fe,.036-fe,abs(e-.77)));
                }
                a=mix(a,vec3(.060,.080,.028)*(.6+.8*r.b),smoothstep(${half.toFixed(2)},${(half + 0.2).toFixed(2)},q));
                vec4 l1,l2;
                vec3 up=vec3(0.,1.,0.);
                plek(vP,l1,l2);
                vec3 c=a*(EZ*uZon.y*zonlicht(vP,up)*mix(1.,smoothstep(0.,.6,hol),.8)+omgevingp(up,l1,l2)*voerao(vP)*hol)*PI1;
                o=vec4(klaar(c,vP),1.);
              }
            `,
        }),
      );
    o.frustumCulled = false;
    o.renderOrder = 5;
    this.g.add(o);
  }
  materiaal(U) {
    return new T.RawShaderMaterial({
      glslVersion: T.GLSL3,
      uniforms: U,
      side: T.DoubleSide,
      vertexShader:
        KOP +
        `
          in vec3 position,a_n;
          in float a_k;
          uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
          out vec3 vP,vN,vL;
          flat out float vK;
          void main(){
            vL=position;
            vP=(modelMatrix*vec4(position,1.)).xyz;
            vN=mat3(modelMatrix)*a_n;
            vK=a_k;
            gl_Position=projectionMatrix*(viewMatrix*vec4(vP,1.));
          }
        `,
      fragmentShader: VAST_F,
    });
  }
  /** per kant: rechts een paal met slagboom, links een paal met alleen lampen */
  maakPalen() {
    const HALF = this.half + PAAL,
      mat = this.materiaal(this.U),
      matB = this.materiaal(this.UB),
      paal = new Vorm(),
      boom = new Vorm();
    // in de paal wijst +x naar het aankomende verkeer
    paal.rol([0, 1.45, 0], 1, 0.055, 1.45, 0, 10);
    paal.doos(-0.2, 0.2, 0, 0.25, -0.2, 0.2, 0);
    // andreaskruis: wit met rode punten
    for (const h of [-0.5, 0.5]) {
      const c = Math.cos(h),
        s = Math.sin(h),
        lat = (van, tot, k, dik) =>
          paal.blok(
            [0.09, 2.75 + (s * (van + tot)) / 2, (c * (van + tot)) / 2],
            [dik, 0, 0],
            [0, (s * (tot - van)) / 2, (c * (tot - van)) / 2],
            [0, c * 0.07, -s * 0.07],
            k,
          );
      lat(-0.36, 0.36, 3, 0.012);
      lat(-0.6, -0.36, 4, 0.012);
      lat(0.36, 0.6, 4, 0.012);
    }
    // zwart bord met twee rode lampen
    paal.doos(0.05, 0.09, 1.86, 2.3, -0.42, 0.42, 5);
    for (const [z, k] of [
      [-0.21, 6],
      [0.21, 7],
    ])
      paal.rol([0.11, 2.08, z], 0, 0.105, 0.025, k, 16);
    // slagboom: draait om het begin, +x langs de boom
    boom.doos(-0.75, 0, -0.09, 0.09, -0.07, 0.07, 0);
    boom.doos(-0.95, -0.6, -0.2, 0.2, -0.13, 0.13, 5);
    boom.doos(0, HALF - 0.35, -0.055, 0.055, -0.025, 0.025, 2);
    for (const x of [1.7, 3.3, HALF - 0.45]) boom.rol([x, 0.1, 0], 2, 0.055, 0.06, 8, 10);
    const gp = paal.klaar(),
      gb = boom.klaar(),
      kast = new Vorm();
    kast.doos(-0.24, 0.24, 0, 1.12, -0.2, 0.2, 0);
    const gk = kast.klaar();
    this.bomen = [];
    for (const r of [1, -1])
      // r: rijrichting van het verkeer dat hier aankomt
      for (const k of [1, -1]) {
        const o = r * k * HALF,
          [x, , z] = this.punt(-r * this.boom, o, 0),
          y = this.hoogte(x, z),
          q = new T.Mesh(gp, mat),
          // de richting van de weg bij deze paal
          m = this.krom ? this.weg.op(this.s - r * this.boom, 0, {}) : this.m,
          uit = Math.atan2(m.dz * r, -m.dx * r); // +x tegen het verkeer in
        q.position.set(x, y, z);
        q.rotation.y = uit;
        q.frustumCulled = false;
        this.g.add(q);
        if (k < 0) continue;
        const c = new T.Mesh(gk, mat),
          b = new T.Mesh(gb, matB),
          [kx, , kz] = this.punt(-r * (this.boom - 0.45), o, 0);
        c.position.set(kx, y, kz);
        c.rotation.y = uit;
        b.position.set(kx, y + 1.0, kz);
        // +x van de boom wijst dwars over de rechter weghelft
        const wx = m.dz * r,
          wz = -m.dx * r;
        b.rotation.order = 'YZX';
        b.rotation.y = Math.atan2(-wz, wx);
        c.frustumCulled = b.frustumCulled = false;
        this.g.add(c, b);
        this.bomen.push(b);
      }
  }
  zetBomen() {
    const t = this.stand * this.stand * (3 - 2 * this.stand);
    for (const b of this.bomen) b.rotation.z = t * 1.48;
  }
  open() {
    this.dicht = false;
    this.lampen = 0;
    this.stand = 1;
    this.U.uLamp.value.set(0, 0, 0, 0);
    this.zetBomen();
  }
  tik(dt, dicht) {
    this.tijd += dt;
    this.sinds = dicht === this.dicht ? this.sinds + dt : 0;
    this.dicht = dicht;
    this.lampen = dicht ? this.lampen + dt : 0;
    // eerst vijf tellen waarschuwen, dan zakken de bomen in acht tellen
    const oud = this.stand;
    if (dicht) {
      if (this.lampen > 5) this.stand = Math.max(0, this.stand - dt / 8);
    } else this.stand = Math.min(1, this.stand + dt / 5);
    // de lampen knipperen door tot de bomen weer omhoog staan
    const aan = dicht || this.stand < 0.9,
      om = this.tijd % 1 < 0.5;
    this.U.uLamp.value.set(aan && om ? 1 : 0, aan && !om ? 1 : 0, aan && om ? 1 : 0, 0);
    this.UB.uNr.value = oud === this.stand ? 0 : 19;
    if (oud !== this.stand) this.zetBomen();
  }
  /** rood licht: verkeer dat nog kan stoppen, wacht */
  get rood() {
    return this.dicht || this.stand < 0.9;
  }
  /** meters tot de stopstreep voor wie op s rijdt in richting r */
  tot(s, r) {
    return (this.s - s) * r - this.wacht;
  }
  raak(x, z) {
    if (this.stand > 0.35) return null;
    const [a, o] = this.lokaal(x, z);
    for (const r of [1, -1])
      if (Math.abs(a * r + this.boom - 0.45) < 0.14 && o * r > 0.35 && o * r < this.half + PAAL + 0.3) return this;
    return null;
  }
}
