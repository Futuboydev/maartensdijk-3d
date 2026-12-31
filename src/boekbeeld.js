// De boekwinkel in beeld: kasten vol ruggen, boeken met een getekende kaft, cadeaupapier en een strik. De vormen staan in boekvorm.js,
// wat er gebeurt in boekwinkel.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import {
  BALIE,
  BOEK,
  boek,
  BORDEN,
  K,
  KASSA,
  LAMPEN,
  pak,
  POSTER,
  PUI,
  strik,
  TAFEL,
  tas,
  vel,
  VOOR,
  zaal,
} from './boekvorm.js';
import { AFDELINGEN, DEUR, KAST0, kastplek, kleur, MEUBELS, onderwerp, RIJ, VAK, ZAAL } from './boekwinkel.js';
import { KOP, LICHT } from './glsl.js';
import { t } from './taal.js';
import {
  BUITEN,
  f,
  glasfrag,
  klem,
  PLAAT,
  plaats,
  toeval,
  uv,
  vert,
  winkellicht,
  Winkelbeeld,
  zacht,
} from './winkelbeeld.js';

const BOEKEN = 110,
  AANTAL = AFDELINGEN * RIJ,
  KAFT = [128, 170], // zo groot is een kaft op de plaat
  GELEUND = 0.16;
export const ONDERWERP = [
    () => t('dieren'),
    () => t('sprookjes'),
    () => t('de ruimte'),
    () => t('koken'),
    () => t('de boerderij'),
    () => t('reizen'),
  ],
  KLEUR = [
    () => t('rode'),
    () => t('blauwe'),
    () => t('groene'),
    () => t('gele'),
    () => t('paarse'),
    () => t('oranje'),
  ];
const BORD = [
    () => t('Dieren'),
    () => t('Sprookjes'),
    () => t('Ruimte'),
    () => t('Koken'),
    () => t('Boerderij'),
    () => t('Reizen'),
  ],
  TITEL = [
    () => t('De egel zoekt een huis'),
    () => t('Wilde vossen'),
    () => t('Vogels in de tuin'),
    () => t('Koe Bella gaat uit'),
    () => t('De slapende draak'),
    () => t('Het gouden kasteel'),
    () => t('Prinses in de mist'),
    () => t('De reus en de muis'),
    () => t('Naar de maan'),
    () => t('Sterren kijken'),
    () => t('De snelste raket'),
    () => t('Leven op Mars'),
    () => t('Soep voor iedereen'),
    () => t('Honderd taarten'),
    () => t('Pannenkoeken'),
    () => t('Uit de moestuin'),
    () => t('Oude trekkers'),
    () => t('Een jaar op de boerderij'),
    () => t('Het kalfje'),
    () => t('Hooien in juni'),
    () => t('De wereld rond'),
    () => t('Met de trein'),
    () => t('Verre eilanden'),
    () => t('Fietsen door Nederland'),
  ],
  // kleur van de kaft en van de tekening erop
  VERF = [
    ['#b8261f', '#ffe3b8'],
    ['#1f55a5', '#ffe9a8'],
    ['#2b7a3a', '#f4f0c8'],
    ['#e9b41d', '#4a2b12'],
    ['#6b3192', '#ffd9ee'],
    ['#e2701c', '#fff1d0'],
  ],
  RUG = [
    '.33,.035,.03',
    '.035,.10,.32',
    '.04,.17,.06',
    '.62,.38,.04',
    '.18,.045,.27',
    '.55,.17,.03',
    '.50,.44,.33',
    '.05,.055,.07',
    '.08,.24,.25',
    '.30,.14,.06',
    '.58,.55,.48',
    '.24,.05,.09',
  ];
export const titel = (nr) => TITEL[nr]();

const GLSL = winkellicht({
  zaal: ZAAL,
  pui: PUI,
  lampen: LAMPEN,
  meubels: MEUBELS,
  lamp: 'vec3(2.15,1.72,1.15)',
  om: ['vec3(.22,.165,.115)', 'vec3(.31,.27,.21)'],
});
const VLAKKEN = { bord: [0, 520, 341, 90], scherm: [0, 712, 480, 300], poster: [500, 712, 520, 113] };
const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    uniform int uPapier;
    out vec4 o;
    const vec3 RUG[12]=vec3[12](${RUG.map((q) => `vec3(${q})`)});
    ${BUITEN}
    /** cadeaupapier: vier patronen */
    vec3 papier(int i,vec2 p){
      p*=1.;
      if(i==0){vec2 g=p/.045;g.x+=.5*mod(floor(g.y),2.);return mix(vec3(.50,.04,.045),vec3(.78,.72,.60),smoothstep(.24,.20,length(fract(g)-.5)));}
      if(i==1){float s=fract((p.x+p.y)/.05);return s<.4?vec3(.05,.17,.40):s<.5?vec3(.74,.55,.20):vec3(.62,.72,.78);}
      if(i==2){
        vec2 g=fract(p/.06)-.5;float a=atan(g.y,g.x),r=length(g);
        return mix(vec3(.05,.24,.12),vec3(.85,.70,.28),smoothstep(.02,-.02,r-.17-.09*cos(a*5.)));
      }
      vec2 g=p/.034;vec2 c=step(.5,fract(g));return mix(vec3(.72,.66,.55),vec3(.46,.12,.30),(c.x+c.y)*.42);
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=texture(tRuis,m*.21).r,fijn=texture(tRuis,m*2.3).r;
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LAMP}){licht(vec3(4.8,3.9,2.5));return;}
      if(vK==${K.SCHERM}){
        licht(tekst(${uv(VLAKKEN.scherm, `(${f(KASSA + 0.145)}-p.z)/.29`, `(p.y-${f(BALIE + 0.13)})/.2`)})*1.7+.01);
        return;
      }
      if(vK==${K.VLOER}){
        // brede roodbruine planken
        float r=floor(p.z/.17),e=fract(p.z/.17),q=p.x/1.9+fract(sin(r*12.9)*43.7),i=fract(sin(dot(vec2(r,floor(q)),vec2(12.9,78.2)))*437.5);
        float nerf=texture(tRuis,vec2(p.x*.09+i,p.z*1.7+i*7.)).r;
        k=vec3(.255,.105,.052)*(.68+.4*i)*(.62+.72*nerf);
        k*=1.-.55*max(naad(p.z/.17,.018),naad(q,.0016));
        if(p.x<.0)k=vec3(.10,.085,.065)*(.7+.6*fijn);
        glans=.09;ruw=44.;
      } else if(vK==${K.MUUR}){k=vec3(.62,.50,.34)*(.92+.14*vuil);if(p.y<.1)k=vec3(.62,.60,.55);}
      else if(vK==${K.PLAFOND})k=vec3(.68,.655,.60)*(.96+.06*vuil);
      else if(vK==${K.HOUT}||vK==${K.KAST}){
        vec2 u=an.y>.6?p.zx:an.x>.6?p.yz:p.yx;
        if(vK==${K.KAST})u=an.x>.6?p.yz:p.xy;
        float q=texture(tRuis,vec2(u.x*.12,u.y*2.6)).r,r=texture(tRuis,vec2(u.x*.4,u.y*8.)+.3).r;
        k=(vK==${K.HOUT}?vec3(.27,.135,.062):vec3(.50,.36,.21))*(.64+.42*q+.28*r);glans=.07;ruw=44.;
        // diep in de kast is het donkerder
        if(vK==${K.KAST})ao=mix(.42,1.,smoothstep(${f(ZAAL.half)},${f(ZAAL.half - 0.29)},abs(p.z)));
      } else if(vK>=${K.RUG}){
        k=RUG[vK-${K.RUG}]*(.82+.3*fijn);
        // een randje en een stukje titel op de rug, bladzijden bovenop
        if(an.z>.6){float y=fract(p.y*3.1+float(vK)*.17);k=mix(k,vec3(.68,.55,.30),(step(.10,y)*step(y,.125)+step(.17,y)*step(y,.18))*.85);}
        else if(an.y>.6)k=vec3(.60,.54,.42)*(.7+.4*fijn);
        glans=.05;ruw=30.;
        if(p.x>.9&&p.x<5.9&&abs(p.z)>2.)ao=mix(.45,1.,smoothstep(${f(ZAAL.half - 0.05)},${f(ZAAL.half - 0.24)},abs(p.z)));
      } else if(vK==${K.BORD}){
        float a=floor((p.x-${f(KAST0)})/${f(VAK)}),u=(p.x-${f(KAST0)}-a*${f(VAK)}-.2)/${f(VAK - 0.4)};
        if(p.z>0.)u=1.-u;
        vec2 q=${uv(VLAKKEN.bord, 'u', `(p.y-${f(BORDEN[0])})/${f(BORDEN[1] - BORDEN[0])}`)}+vec2(a*${f(341 / PLAAT)},p.z>0.?-${f(92 / PLAAT)}:0.);
        k=tekst(q);
      } else if(vK==${K.POSTER})k=tekst(${uv(VLAKKEN.poster, `(p.z-(${f(POSTER[0])}))/${f(POSTER[1] - POSTER[0])}`, `(p.y-${f(POSTER[2])})/${f(POSTER[3] - POSTER[2])}`)});
      else if(vK==${K.KLEED}){
        vec2 q=vec2(p.x-2.5,p.z+.025),e=vec2(1.45,.975)-abs(q);
        float rand=min(e.x,e.y),w=.85+.3*texture(tRuis,p.xz*14.).r;
        vec2 g=abs(fract(q/.24)-.5);
        k=mix(vec3(.30,.045,.04),vec3(.05,.07,.16),step(g.x+g.y,.30));
        k=mix(k,vec3(.60,.46,.26),step(abs(g.x+g.y-.34),.035));
        if(rand<.17)k=rand<.03||rand>.13?vec3(.58,.45,.26):vec3(.05,.07,.16);
        k*=w;
      } else if(vK==${K.WIT}){k=vec3(.68,.67,.63)*(.94+.1*vuil);glans=.05;}
      else if(vK==${K.ZWART}){k=vec3(.024,.023,.022)*(.8+.4*fijn);glans=.05;ruw=40.;}
      else if(vK==${K.MARINE}){k=vec3(.026,.046,.105)*(.85+.3*fijn);glans=.05;ruw=30.;}
      else if(vK==${K.MESSING}){
        vec3 R=reflect(-V,n);
        k=mix(vec3(.24,.15,.05),vec3(.82,.60,.27),smoothstep(-.35,.6,R.y+.2*R.x));glans=.22;ruw=44.;
      } else if(vK==${K.STAAL}){k=vec3(.4);glans=.3;}
      else if(vK==${K.KARTON})k=vec3(.42,.28,.16)*(.85+.3*fijn);
      else if(vK==${K.PAPIER}){k=papier(uPapier,an.y>.5?vE.xz:an.x>.5?vE.yz:vE.xy);glans=.10;ruw=40.;}
      else if(vK==${K.LINT}){k=uPapier==0?vec3(.75,.58,.25):uPapier==1?vec3(.60,.05,.05):uPapier==2?vec3(.62,.06,.06):vec3(.12,.05,.24);glans=.14;ruw=30.;}
      else if(vK==${K.GROEN}){k=mix(vec3(.030,.085,.022),vec3(.085,.17,.045),fijn)*(.7+.5*vuil);glans=.05;}
      else if(vK==${K.POT}){k=vec3(.50,.47,.41)*(.9+.2*fijn);glans=.05;}
      else if(vK>=${K.ROL}&&vK<${K.ROL + 4}){k=papier(vK-${K.ROL},vec2(p.z,p.y*1.6));glans=.10;ruw=40.;}
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;
// losse boeken: a_b = welke kaft
const BOEKVERT =
  KOP +
  `
    in vec3 position,a_n;in float a_k,a_b;in mat4 instanceMatrix;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    out vec3 vL,vN,vE,vM;flat out float vB;flat out int vK;
    void main(){
      vB=a_b;vK=int(a_k+.5);vE=position;vM=a_n;
      mat4 m=modelMatrix*instanceMatrix;
      vec4 w=m*vec4(position,1.);
      vL=(uHuis*w).xyz;vN=mat3(uHuis)*(mat3(m)*a_n);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
const BOEKFRAG =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE,vM;flat in float vB;flat in int vK;
    uniform sampler2D uPlaat;
    out vec4 o;
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),k;
      if(dot(n,V)<0.)n=-n;
      if(vK==1)k=vec3(.66,.61,.50)*(.75+.35*texture(tRuis,vec2(vE.x*60.,.3)).r);
      else{
        vec2 c=vec2(mod(vB,8.),floor(vB/8.)),u=vM.x>.5&&vE.x>0.?vec2(.5-vE.z/${f(BOEK[2])},.5+vE.y/${f(BOEK[1])}):vec2(.03,.5);
        u=clamp(u,.012,.988);
        k=texture(uPlaat,vec2((c.x+u.x)*${f(KAFT[0])}/${f(PLAAT)},1.-(c.y+1.-u.y)*${f(KAFT[1])}/${f(PLAAT)})).rgb;
        k*=k;
      }
      float ao=vL.x>.9&&vL.x<5.9&&abs(vL.z)>2.2?.8+.2*smoothstep(${f(VOOR)},${f(VOOR + 0.1)},vL.y):1.;
      o=uit(zaallicht(vL,n,V,k,.07,46.,ao));
    }
  `;

export class Boekbeeld extends Winkelbeeld {
  /** model = speler.json, W = wat er gebeurt, uit boekwinkel.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    super(M, W, S, DEUR);
    this.eigen.uPapier = { value: 0 };
    const { erbij, mat } = this,
      vast = mat(vert, frag, { uPapier: this.eigen.uPapier }),
      los = (vorm) => {
        const q = erbij(vorm.klaar(), vast);
        q.matrixAutoUpdate = q.visible = false;
        return q;
      };
    erbij(zaal().klaar(), vast);
    this.vel = los(vel());
    this.pak = los(pak());
    this.strik = los(strik());
    this.tas = los(tas());
    const v = boek().klaar();
    v.setAttribute('a_b', new T.InstancedBufferAttribute(new Float32Array(BOEKEN), 1));
    this.boek = erbij(v, mat(BOEKVERT, BOEKFRAG, {}), (a, b) => new T.InstancedMesh(a, b, BOEKEN), BOEKEN);
    this.vaste();
    this.volk(M, model, GLSL);
    erbij(glasruiten(), mat(vert, glasfrag(GLSL, LAMPEN), {}, { transparent: true, depthWrite: false })).renderOrder =
      2;
  }
  /** boeken die altijd op dezelfde plek liggen: op de tafel en in de etalage */
  vaste() {
    const lijst = [],
      [a, , c] = MEUBELS.tafel;
    // stapels op de tafel, met een boek rechtop erachter
    for (let i = 0; i < 6; i++) {
      const nr = (i * 7 + 3) % AANTAL,
        x = a + 0.24 + (i % 3) * 0.4,
        z = c + 0.24 + Math.floor(i / 3) * 0.42,
        n = 3 + Math.floor(4 * toeval(i, 1));
      for (let q = 0; q < n; q++)
        lijst.push([
          nr,
          [x, TAFEL + 0.013 + q * 0.0265, z],
          (i < 3 ? Math.PI / 2 : -Math.PI / 2) + 0.25 * (toeval(q + i * 7, 2) - 0.5),
          Math.PI / 2,
        ]);
    }
    // de etalage kijkt naar buiten
    [MEUBELS.etalage1, MEUBELS.etalage2].forEach(([, , z0, z1], j) => {
      for (let i = 0; i < 6; i++)
        lijst.push([(i * 5 + j * 3 + 1) % AANTAL, [0.2, 0.6, z0 + 0.22 + (i * (z1 - z0 - 0.44)) / 5], Math.PI, 0.2]);
      for (let i = 0; i < 4; i++)
        lijst.push([(i * 7 + j * 5 + 2) % AANTAL, [0.47, 0.74, z0 + 0.42 + (i * (z1 - z0 - 0.95)) / 3], Math.PI, 0.2]);
    });
    this.lijst = lijst;
  }
  schrijf(p = this.plaat) {
    const x = this.doek.getContext('2d'),
      { klant: k, pakje } = this.W,
      zet = (tekst, a, b, maat, kl, breed = 999, dik = 700) => {
        x.fillStyle = kl;
        x.font = `${dik} ${maat}px Georgia, serif`;
        x.fillText(tekst, a, b, breed);
      };
    x.textBaseline = 'alphabetic';
    if (!this.geverfd) {
      this.geverfd = true;
      for (let nr = 0; nr < AANTAL; nr++) kaft(x, nr, zet);
      BORD.forEach((naam, i) => {
        const [a, b] = [(i % 3) * 341, 520 + Math.floor(i / 3) * 92];
        x.fillStyle = '#131d3a';
        x.fillRect(a, b, 341, 92);
        x.textAlign = 'center';
        zet(naam(), a + 170, b + 62, 52, '#f3dfb0', 320);
      });
      const [a, b, w, h] = VLAKKEN.poster;
      x.fillStyle = '#f1e6cf';
      x.fillRect(a, b, w, h);
      zet(t('Lezen is reizen'), a + w / 2, b + 54, 44, '#1a2750', w - 30);
      zet(t('zonder koffer'), a + w / 2, b + 95, 36, '#a33327', w - 30, 400);
    }
    const [a, b, w, h] = VLAKKEN.scherm;
    x.fillStyle = '#0f1830';
    x.fillRect(a, b, w, h);
    if (pakje && k) {
      x.textAlign = 'center';
      zet(titel(pakje.boek), a + w / 2, b + 90, 40, '#ffffff', w - 40, 400);
      zet('€ 15', a + w / 2, b + 180, 64, '#ffd166');
      if (k.cadeau) zet(t('als cadeau'), a + w / 2, b + 250, 36, '#9fd8b4', w - 40, 400);
    }
    p.needsUpdate = true;
  }
  /** blik = waar jij staat, in maten van de winkel */
  tik(dt, blik) {
    this.tijd += dt;
    const { W, eigen: e, tijd: tt, boek: B } = this,
      k = W.klant,
      sleutel = W.pakje ? `${W.pakje.boek},${k?.nr}` : '';
    if (sleutel !== this.was) {
      this.was = sleutel;
      this.schrijf();
    }
    e.uKlok.value = tt;
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    if (k) e.uPapier.value = (k.nr % 8) >> 1;
    // boeken
    const nr = B.geometry.getAttribute('a_b');
    let n = 0;
    const leg = (i, m) => {
      if (n >= BOEKEN) return;
      B.setMatrixAt(n, m);
      nr.setX(n++, i);
    };
    for (const [i, p, h, op] of this.lijst) leg(i, plaats(M, p, h, 0, op));
    W.kast.forEach((er, i) => {
      if (!er) return;
      const [l, s] = kastplek(i);
      leg(i, plaats(M, [l, VOOR + BOEK[1] / 2 + 0.006, s * (ZAAL.half - 0.215)], (-s * Math.PI) / 2, 0, GELEUND));
    });
    W.doos
      .slice(-4)
      .forEach((i, j) => leg(i, plaats(M, [6.68, 0.7 + 0.004 * j, 1.72 + 0.075 * j], Math.PI / 2, 0, 0.12)));
    // het pakje op de balie: boek, vel papier, ingepakt, met strik
    const { pakje } = W,
      stap = pakje?.stap ?? -1;
    if (stap !== this.stap) {
      this.stap = stap;
      this.nieuwe = 0;
    }
    this.nieuwe = Math.min(1, (this.nieuwe ?? 1) + dt * 2.2);
    const plek = k?.cadeau ? [5.3, BALIE, -0.52] : [5.3, BALIE, 0.12],
      q = zacht(this.nieuwe);
    this.vel.visible = stap === 1;
    this.pak.visible = stap >= 2;
    this.strik.visible = stap >= 3;
    if (pakje) {
      if (stap < 2)
        leg(
          pakje.boek,
          plaats(M, [plek[0], plek[1] + 0.017 + (stap ? 0.004 : 0.1 * (1 - q)), plek[2]], 0, 0, Math.PI / 2),
        );
      plaats(this.vel.matrix, [plek[0], plek[1] + 0.002, plek[2]], Math.PI / 2);
      plaats(this.pak.matrix, [plek[0], plek[1] + 0.001, plek[2]], Math.PI / 2);
      if (stap === 2) this.pak.matrix.scale(SC.set(1 + 0.5 * (1 - q), 1, 1 + 0.4 * (1 - q)));
      plaats(this.strik.matrix, [plek[0], plek[1] + 0.001 + 0.12 * (1 - q), plek[2]], Math.PI / 2);
    }
    // in je hand
    if (W.hand !== null) {
      const [a, b] = DEUR.u,
        kijk = this.S.kijk ?? 0,
        wx = -Math.sin(kijk),
        wz = -Math.cos(kijk),
        vl = wx * a + wz * b,
        vr = -wx * b + wz * a;
      leg(
        W.hand,
        plaats(
          M,
          [blik[0] + vl * 0.55 - vr * 0.16, 1.3 + 0.004 * Math.sin(tt * 2), blik[1] + vr * 0.55 + vl * 0.16],
          Math.atan2(vr, vl) + Math.PI + 0.12,
          0,
          0.35,
        ),
      );
    }
    this.deKlant(tt, blik, leg);
    B.count = n;
    B.instanceMatrix.needsUpdate = nr.needsUpdate = true;
    e.uVolk.value.set(k?.l ?? 0, k?.r ?? 0, k ? 1 : 0, 0);
  }
  deKlant(tt, blik) {
    const { W, mensen: m } = this,
      p = W.klant,
      mee = p?.fase === 'weg';
    this.tas.visible = mee && !p.cadeau;
    if (!p) m.weg(0);
    else {
      this.kleed(p, p.nr + 9);
      const c = Math.cos(p.h),
        s = Math.sin(p.h),
        wacht = p.fase === 'wacht',
        op = (v, r, y) => [p.l + v * c - r * s, y, p.r + v * s + r * c],
        hand = [null, null];
      if (mee && p.cadeau) {
        hand[0] = [op(0.34, -0.1, 1.08), 1];
        hand[1] = [op(0.34, 0.1, 1.08), 1];
        this.pak.visible = this.strik.visible = true;
        plaats(this.pak.matrix, op(0.38, 0, 1.08), p.h + Math.PI / 2);
        this.strik.matrix.copy(this.pak.matrix);
      } else if (mee) {
        hand[1] = [op(0.06, 0.26, 0.84), 1];
        plaats(this.tas.matrix, op(0.06, 0.28, 0.43), p.h + Math.PI / 2);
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
  }
}
/** een spiegelend vlak voor de poster en het scherm hoeft niet; alleen de ruiten binnen glimmen */
function glasruiten() {
  const g = new T.BufferGeometry(),
    P = [],
    I = [];
  for (const s of [-1, 1]) {
    const k = P.length / 3,
      [a, b] = [s * PUI[2], s * (ZAAL.half - 0.08)];
    P.push(-0.05, PUI[0], a, -0.05, PUI[0], b, -0.05, PUI[1], b, -0.05, PUI[1], a);
    I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute(
    'a_n',
    new T.Float32BufferAttribute(
      P.map((_, i) => (i % 3 ? 0 : 1)),
      3,
    ),
  );
  g.setAttribute('a_k', new T.Float32BufferAttribute(new Float32Array(P.length / 3), 1));
  g.setIndex(I);
  g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
  return g;
}
/** tekent de kaft van boek nr op zijn plek op de plaat */
function kaft(x, nr, zet) {
  const [w, h] = KAFT,
    [grond, lijn] = VERF[kleur(nr)];
  x.save();
  x.translate((nr % 8) * w, Math.floor(nr / 8) * h);
  x.beginPath();
  x.rect(0, 0, w, h);
  x.clip();
  x.fillStyle = grond;
  x.fillRect(0, 0, w, h);
  x.strokeStyle = lijn;
  x.lineWidth = 2;
  x.strokeRect(7, 7, w - 14, h - 14);
  // de titel, op twee of drie regels
  x.textAlign = 'center';
  const regels = [''];
  for (const q of titel(nr).split(' ')) {
    const l = regels.length - 1;
    if (regels[l] && (regels[l] + ' ' + q).length > 11) regels.push(q);
    else regels[l] = (regels[l] + ' ' + q).trim();
  }
  regels.forEach((q, i) => zet(q, w / 2, 31 + i * 17, 16, lijn, w - 22));
  x.translate(w / 2, 114);
  x.fillStyle = x.strokeStyle = lijn;
  x.lineWidth = 4;
  x.lineCap = 'round';
  TEKENING[onderwerp(nr)](x, grond, nr % RIJ);
  x.restore();
}
const rondje = (x, a, b, r) => {
    x.beginPath();
    x.arc(a, b, r, 0, 7);
    x.fill();
  },
  veel = (x, ...p) => {
    x.beginPath();
    p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
    x.closePath();
    x.fill();
  },
  streep = (x, ...p) => {
    x.beginPath();
    p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
    x.stroke();
  };
const TEKENING = [
  // een kop met oren
  (x, g, i) => {
    const o = [10, 24, 6, 14][i];
    for (const s of [-1, 1]) veel(x, [s * 27, -4], [s * (24 + o / 4), -14 - o], [s * 7, -20]);
    x.beginPath();
    x.ellipse(0, 4, 30, 26, 0, 0, 7);
    x.fill();
    x.fillStyle = g;
    for (const s of [-1, 1]) rondje(x, s * 11, 0, 4);
    rondje(x, 0, 13, 5);
  },
  // een kasteel
  (x, g, i) => {
    x.fillRect(-32, -4, 64, 36);
    for (const a of [-32, -7, 18]) {
      x.fillRect(a, -16 - (a === -7 ? 12 : 0), 14, 30);
      veel(
        x,
        [a - 3, -16 - (a === -7 ? 12 : 0)],
        [a + 7, -34 - (a === -7 ? 10 : 0)],
        [a + 17, -16 - (a === -7 ? 12 : 0)],
      );
    }
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 20, 8, Math.PI, 0);
    x.fill();
    x.fillRect(-8, 20, 16, 12);
    for (let q = 0; q <= i; q++) x.fillRect(-26 + q * 15, 4, 5, 7);
  },
  // een raket met sterren
  (x, g, i) => {
    x.save();
    x.rotate(0.25 + i * 0.15);
    veel(x, [0, -36], [12, -12], [12, 16], [-12, 16], [-12, -12]);
    veel(x, [12, 2], [24, 22], [12, 16]);
    veel(x, [-12, 2], [-24, 22], [-12, 16]);
    veel(x, [-7, 19], [7, 19], [0, 34]);
    x.fillStyle = g;
    rondje(x, 0, -8, 5);
    x.restore();
    for (const [a, b] of [
      [-38, -22],
      [36, -26],
      [40, 18],
      [-36, 24],
    ])
      rondje(x, a, b, 2.5);
  },
  // een pan met damp
  (x, g, i) => {
    x.fillRect(-28, -2, 56, 30);
    x.fillRect(-32, -8, 64, 6);
    rondje(x, 0, -12, 4);
    streep(x, [28, 8], [42, 4]);
    for (let q = -1; q <= 1; q++) streep(x, [q * 14, -20], [q * 14 + 4, -26], [q * 14 - 2, -32 - i * 2]);
  },
  // een trekker
  (x, g, i) => {
    x.fillRect(-20, -6, 48, 16);
    x.fillRect(-20, -28, 24, 24);
    x.fillRect(18, -20, 4, 16);
    rondje(x, -14, 16, 16);
    rondje(x, 22, 21, 10);
    x.fillStyle = g;
    x.fillRect(-16, -24, 15, 14);
    rondje(x, -14, 16, 6 + i);
    rondje(x, 22, 21, 4);
  },
  // een wereldbol
  (x, g, i) => {
    rondje(x, 0, 0, 32);
    x.strokeStyle = g;
    x.lineWidth = 2.5;
    for (const q of [10, 22]) {
      x.beginPath();
      x.ellipse(0, 0, q, 32, 0, 0, 7);
      x.stroke();
    }
    for (const q of [-15, 0, 15]) streep(x, [-30, q], [30, q]);
    x.fillStyle = g;
    rondje(x, -14 + i * 9, -8 + i * 5, 6);
  },
];
const M = new T.Matrix4(),
  SC = new T.Vector3();
