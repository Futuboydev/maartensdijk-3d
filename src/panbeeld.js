// Het pannenkoekenhuis in beeld: een haardvuur, blauwe tegels, en een pannenkoek die bruin wordt, door de lucht gaat en stroop of suiker
// krijgt. De vormen staan in panvorm.js, wat er gebeurt in pannenkoek.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { gast } from './eetbeeld.js';
import { bord } from './eetvorm.js';
import { ETEN } from './eetzaal.js';
import { KOP, LICHT } from './glsl.js';
import { BELEG, DEUR, GOED, KOM, MEUBELS, TAFELS, VLUCHT, ZAAL } from './pannenkoek.js';
import {
  BANK,
  beleg,
  BLAD,
  BORD,
  DIK,
  garde,
  K,
  koek,
  LAMPEN,
  lepel,
  pan,
  PUI,
  SCHOUW,
  STRAAL,
  TAFEL,
  vlammen,
  VUURPLEK,
  zaal,
} from './panvorm.js';
import { t } from './taal.js';
import { BUITEN, f, klem, plaats, uv, vert, winkellicht, Winkelbeeld, zacht } from './winkelbeeld.js';

export const NAAM = {
  appel: () => t('appel'),
  spek: () => t('spek'),
  kaas: () => t('kaas'),
  rozijn: () => t('rozijnen'),
  stroop: () => t('stroop'),
  suiker: () => t('poedersuiker'),
};
const GLSL = winkellicht({
  zaal: ZAAL,
  pui: PUI,
  lampen: LAMPEN,
  meubels: MEUBELS,
  lamp: 'vec3(1.50,1.14,.72)',
  om: ['vec3(.19,.145,.10)', 'vec3(.27,.22,.16)'],
  // het haardvuur
  extra: `{
      vec3 d=vec3(${f(SCHOUW[2])},.42,2.45)-p;float q=dot(d,d)+.05;d/=sqrt(q);
      float w=.85+.15*sin(uKlok*9.)*sin(uKlok*5.3+1.);
      float m=p.z>2.51?1.:smoothstep(-.15,.35,d.z);
      vec3 e=vec3(1.5,.58,.15)*w*m/(q+.22);
      L+=e*max(dot(n,d)*.8+.2,0.);S+=e*pow(max(dot(R,d),0.),ruw)*.5;
    }`,
});
const VLAKKEN = { bord: [0, 0, 1024, 390], delft: [0, 400, 512, 128] };
const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    uniform vec4 uKoek; // hoe gaar de onderkant en de bovenkant zijn, kaas, en welk deel al op is
    uniform vec2 uTop; // suiker en stroop
    out vec4 o;
    ${BUITEN}
    /** van beslag via goudbruin naar zwart; 1 = klaar */
    vec3 bak(float g,float a,float b){
      vec3 k=mix(vec3(.80,.67,.42),vec3(.74,.47,.17),smoothstep(.25,1.,g));
      // bruine vlekken en kringen zoals in een echte pan
      k=mix(k,vec3(.40,.17,.045),smoothstep(.62-.22*g,.80-.16*g,a*.6+b*.4)*smoothstep(.35,1.05,g));
      k=mix(k,vec3(.20,.075,.022),smoothstep(1.02,1.5,g)*(.45+.5*a));
      return mix(k,vec3(.024,.017,.013),smoothstep(1.35,1.85,g)*(.86+.14*b));
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=texture(tRuis,m*.21).r,fijn=texture(tRuis,m*2.3).r;
      bool los=abs(vE.x)<.3&&abs(vE.z)<.3; // wat je zelf maakt, niet wat er in de bakken ligt
      if(los&&(vK==${K.KOEK}||vK>=${K.APPEL}&&vK<=${K.ROZIJN})&&atan(vE.z,vE.x)/6.2832+.5<uKoek.w)discard;
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LAMP}){licht(vec3(4.4,3.5,2.3));return;}
      if(vK==${K.VUUR}){
        float u=(p.x-${f(SCHOUW[2])})/.31,v=(p.y-.13)/.47,s=p.z*9.;
        float a=texture(tRuis,vec2(p.x*1.1+s,v*.35-uKlok*.55)).r,b=texture(tRuis,vec2(p.x*2.7-s,v*.8-uKlok*1.1)).r;
        float g=(1.-u*u)*(.55+1.1*a*b*2.)-v*(.9+.5*b);
        if(g<.12)discard;
        licht(mix(vec3(.95,.12,.008),mix(vec3(1.9,.52,.045),vec3(3.2,1.75,.42),smoothstep(.55,1.05,g)),smoothstep(.12,.5,g)));
        return;
      }
      if(vK==${K.VLAM}){
        float h=(p.y-${f(VUURPLEK[1] - 0.055)})/.035;
        if(h>.75+.25*sin(uKlok*23.+p.z*90.+p.x*70.))discard;
        licht(mix(vec3(.10,.32,1.5),vec3(.5,.85,1.9),h));return;
      }
      if(vK==${K.KAARS}){licht(mix(vec3(3.2,1.1,.2),vec3(5.5,3.6,1.3),fract(p.y*9.)));return;}
      if(vK==${K.GLOED}){float g=texture(tRuis,m*3.+uKlok*.02).r;licht(mix(vec3(.05,.02,.01),vec3(2.4,.56,.07),smoothstep(.42,.72,g)));return;}
      if(vK==${K.VLOER}){
        // brede planken
        float i=floor(p.z/.19),q=p.x+i*.73,r=fract(sin(i*12.9+floor(q/1.9)*78.2)*437.5);
        float a=texture(tRuis,vec2(p.z*3.1,q*.16+r)).r,b=texture(tRuis,vec2(p.z*11.,q*.5+r)).r;
        k=mix(vec3(.23,.125,.062),vec3(.34,.20,.105),r)*(.58+.5*a+.3*b);
        k*=1.-.65*max(naad(p.z/.19,.018),naad(q/1.9,.0018));
        if(p.x<.0)k=vec3(.10,.085,.065)*(.7+.6*fijn);
        glans=.08;ruw=44.;
      } else if(vK==${K.MUUR}){
        k=mix(vec3(.64,.50,.31),vec3(.70,.57,.38),vuil)*(.92+.12*fijn);
        if(p.z>2.4&&p.y<1.2&&p.x>3.05&&p.x<4.35)k*=.7;
      } else if(vK==${K.PLAFOND})k=vec3(.60,.53,.42)*(.94+.1*vuil);
      else if(vK==${K.HOUT}||vK==${K.DONKER}){
        vec2 u=an.y>.6?p.zx:an.x>.6?p.yz:p.yx;
        if(vK==${K.DONKER}&&p.y>2.6)u=p.yz;
        float q=texture(tRuis,vec2(u.x*2.6,u.y*.12)).r,r=texture(tRuis,vec2(u.x*8.,u.y*.4)+.3).r;
        k=(vK==${K.HOUT}?vec3(.40,.24,.12):vec3(.135,.068,.034))*(.64+.42*q+.28*r);glans=.07;ruw=40.;
      } else if(vK==${K.STAAL}||vK==${K.KOPER}){
        vec3 R=reflect(-V,n);float s=smoothstep(-.4,.7,R.y+.25*R.x);
        k=vK==${K.STAAL}?mix(vec3(.20,.195,.185),vec3(.72,.70,.66),s):mix(vec3(.20,.065,.025),vec3(.80,.38,.19),s);
        k*=.88+.18*fijn;glans=.24;ruw=44.;
        if(an.y>.6&&p.x>7.05)k*=.55;
      } else if(vK==${K.ZWART}){k=vec3(.028,.026,.025)*(.8+.4*fijn);glans=.08;ruw=40.;}
      else if(vK==${K.BORD})k=tekst(${uv(VLAKKEN.bord, `(p.z-${f(BORD[0])})/${f(BORD[1] - BORD[0])}`, `(p.y-${f(BORD[2])})/${f(BORD[3] - BORD[2])}`)});
      else if(vK==${K.DELFT}||vK==${K.TEGEL}){
        // witte tegeltjes met een blauw prentje
        vec2 g=m/.15;if(an.z>.6)g.y+=.2;
        vec2 c=floor(g),e=fract(g);
        float r=fract(sin(dot(c,vec2(12.9,78.2)))*437.5),weg=smoothstep(.05,.30,length(fwidth(g)));
        k=mix(vec3(.60,.61,.58),vec3(.70,.70,.66),r)*(.95+.08*vuil);
        if(vK==${K.DELFT}){
          float i=floor(r*3.999);
          vec3 q=textureLod(uPlaat,vec2((${f(VLAKKEN.delft[0])}+(i+e.x)*128.)/1024.,1.-(${f(VLAKKEN.delft[1] + 128)}-e.y*128.)/1024.),0.).rgb;
          float b=mix(1.-q.r,.17,weg);
          k=mix(k,vec3(.045,.095,.27),clamp(b,0.,1.)*.92);
        }
        k=mix(k,vec3(.44,.41,.35),max(naad(g.x,.018),naad(g.y,.018))*(1.-.5*weg));glans=.15;ruw=80.;
      } else if(vK==${K.STEEN}){
        vec2 g=m/vec2(.21,.065);g.x+=.5*mod(floor(g.y),2.);
        k=mix(vec3(.30,.11,.06),vec3(.42,.19,.11),fijn);k=mix(k,vec3(.36,.31,.25),max(naad(g.x,.03),naad(g.y,.09)));
      } else if(vK==${K.ROET})k=vec3(.070,.050,.038)*(.6+.8*fijn);
      else if(vK==${K.WIT}){
        k=vec3(.70,.69,.64)*(.95+.08*vuil);glans=.11;ruw=60.;
        if(los){float r=length(vE.xz);k=mix(k,vec3(.05,.11,.30),smoothstep(.006,.003,abs(r-.172))*.9);
          // kruimels en vegen stroop
          float a=texture(tRuis,vE.xz*5.).r,b=texture(tRuis,vE.xz*29.).r;
          k=mix(k,vec3(.13,.045,.014),smoothstep(.62,.74,a)*step(r,.13)*.7);k=mix(k,vec3(.42,.22,.08),smoothstep(.74,.78,b)*step(r,.15)*.8);}
      } else if(vK==${K.ROOD}){k=vec3(.50,.045,.040);}
      else if(vK==${K.BLAUW}){
        k=mix(vec3(.050,.095,.22),vec3(.075,.135,.29),vuil)*(.85+.3*fijn);glans=.09;ruw=46.;
        if(p.x<4.3&&abs(p.y-${f(TAFEL)})<.14&&abs(p.z)>1.&&abs(p.z)<2.5)k=mix(k,vec3(.62,.60,.54),step(.5,fract(p.x/.055))*.35);
      } else if(vK==${K.GROEN}){k=mix(vec3(.022,.085,.030),vec3(.045,.14,.045),fijn);glans=.08;}
      else if(vK==${K.POT}){k=mix(vec3(.26,.105,.045),vec3(.34,.15,.07),fijn);glans=.18;ruw=60.;}
      else if(vK==${K.ZAK})k=vec3(.60,.50,.36)*(.82+.28*fijn);
      else if(vK==${K.STROOP}){k=vec3(.030,.010,.004);glans=.12;ruw=110.;}
      else if(vK==${K.BESLAG}){k=vec3(.78,.67,.44)*(.95+.1*fijn);glans=.13;ruw=50.;}
      else if(vK==${K.KOEK}){
        float r=length(vE.xz)/${f(STRAAL)},a=texture(tRuis,vE.xz*5.+(vE.y>0.?.4:0.)).r,b=texture(tRuis,vE.xz*17.+.3).r;
        bool boven=vE.y>0.;
        float g=boven?uKoek.y:uKoek.x;
        // de rand wordt altijd wat bruiner; nat beslag glimt
        k=bak(g+.22*smoothstep(.86,1.,r)*step(.3,uKoek.x),a,b)*(.94+.12*fijn);
        float nat=boven?1.-smoothstep(.15,.5,uKoek.x):0.;
        glans=.04+.14*nat;ruw=40.;
        if(boven){
          // belletjes als de onderkant gaar wordt
          k*=1.-.35*smoothstep(.74,.80,b)*smoothstep(.3,.7,uKoek.x)*(1.-smoothstep(.2,.6,uKoek.y));
          float w=texture(tRuis,vE.xz*vec2(37.,9.)).r,x=texture(tRuis,vE.xz*vec2(9.,37.)+.4).r;
          float rasp=smoothstep(.60,.66,max(w,x)),smelt=smoothstep(.34,.46,a*.6+b*.4);
          k=mix(k,mix(vec3(.86,.58,.14),vec3(.80,.44,.09),b),uKoek.z*step(r,.86)*mix(rasp,smelt,smoothstep(.2,.7,uKoek.x))*.92);
          // stroop in een krul van binnen naar buiten
          float h=atan(vE.z,vE.x)/6.2832,lijn=abs(fract(r*3.6-h+.05*(a-.5))-.5);
          float st=smoothstep(.17,.13,lijn)*step(r,min(.86,uTop.y*.9))*step(.01,uTop.y);
          k=mix(k,vec3(.045,.014,.005),st*.95);if(st>.5){glans=.13;ruw=110.;}
          float z=smoothstep(.30,.72,texture(tRuis,vE.xz*31.).r*.5+b*.3+.2);
          k=mix(k,vec3(.84,.83,.80),uTop.x*(.35+.65*z)*smoothstep(.98,.80,r)*.9);
        }
      } else {
        float b=texture(tRuis,vE.xz*23.+vE.y*9.).r;
        k=vK==${K.APPEL}?mix(vec3(.76,.68,.42),vec3(.82,.76,.55),b):vK==${K.SCHIL}?mix(vec3(.50,.045,.03),vec3(.42,.20,.05),b):
          vK==${K.SPEK}?mix(vec3(.46,.10,.07),vec3(.80,.58,.46),step(.52,fract(vE.z*31.+vE.x*17.))*.8):
          vK==${K.RASP}?vec3(.82,.52,.10)*(.55+.6*smoothstep(.40,.62,max(texture(tRuis,vE.xz*vec2(37.,8.)).r,texture(tRuis,vE.xz*vec2(8.,37.)).r))):
          vec3(.050,.018,.016)*(.7+.6*b);
        if(los){k=mix(k,k*vec3(.80,.60,.42),smoothstep(.3,1.,uKoek.y));k=mix(k,vec3(.84,.83,.80),uTop.x*smoothstep(.40,.7,b)*.6*step(0.,n.y));}
        glans=vK==${K.SPEK}?.16:.06;
      }
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;
/** 1 = goudbruin, 2 = zwart */
const kleur = (g) => (g < GOED[0] ? g / GOED[0] : 1 + (g - GOED[0]) * 0.055);

export class Panbeeld extends Winkelbeeld {
  /** model = speler.json, W = wat er gebeurt, uit pannenkoek.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    super(M, W, S, DEUR);
    Object.assign(this.eigen, { uKoek: { value: new T.Vector4() }, uTop: { value: new T.Vector2() } });
    const { erbij, mat, eigen: e } = this,
      vast = mat(vert, frag, { uKoek: e.uKoek, uTop: e.uTop }),
      los = (vorm) => {
        const q = erbij(vorm.index ? vorm : vorm.klaar(), vast);
        q.matrixAutoUpdate = q.visible = false;
        return q;
      };
    erbij(zaal().klaar(), vast);
    erbij(vlammen().klaar(), vast);
    this.koek = los(koek());
    this.beleg = BELEG.map((q, i) => (q === 'kaas' ? null : los(beleg(i))));
    const b = bord().klaar();
    this.borden = TAFELS.map(() => los(b));
    this.mijn = los(b); // het bord in je hand
    this.pan = los(pan());
    this.garde = los(garde());
    this.lepel = los(lepel());
    this.pan.visible = this.garde.visible = true;
    this.plek = new T.Vector3(...VUURPLEK);
    this.sinds = 9;
    this.volk(M, model, GLSL);
  }
  schrijf(p = this.plaat) {
    const x = this.doek.getContext('2d'),
      zet = (tekst, a, b, maat, kl, breed = 999, dik = 700) => {
        x.fillStyle = kl;
        x.font = `${dik} ${maat}px Georgia, serif`;
        x.fillText(tekst, a, b, breed);
      };
    x.textBaseline = 'alphabetic';
    x.textAlign = 'center';
    const [a, b, w, h] = VLAKKEN.bord;
    x.fillStyle = '#23282a';
    x.fillRect(a, b, w, h);
    zet(t('Pannenkoeken'), a + w / 2, b + 86, 70, '#f6e6bd', w - 80);
    [
      [t('spek en stroop'), t('appel en poedersuiker')],
      [t('kaas en stroop'), t('rozijnen en poedersuiker')],
    ].forEach((rij, i) => rij.forEach((q, j) => zet(q, a + 262 + j * 500, b + 184 + i * 78, 46, '#eef0ea', 470, 400)));
    zet(t('Vers uit de pan'), a + w / 2, b + 348, 38, '#e0a95c', w - 100, 400);
    [molen, schip, bloem, vogel].forEach((teken, i) => {
      const [c, d] = VLAKKEN.delft;
      x.save();
      x.translate(c + i * 128, d);
      x.beginPath();
      x.rect(0, 0, 128, 128);
      x.clip();
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 128, 128);
      x.fillStyle = x.strokeStyle = '#000';
      x.lineWidth = 3;
      // een krul in elke hoek
      for (const [u, v] of [
        [0, 0],
        [128, 0],
        [0, 128],
        [128, 128],
      ]) {
        x.beginPath();
        x.arc(u, v, 15, 0, 7);
        x.stroke();
        x.beginPath();
        x.arc(u, v, 6, 0, 7);
        x.fill();
      }
      teken(x);
      x.restore();
    });
    p.needsUpdate = true;
  }
  /** wat jij net deed */
  deed(wat) {
    this.sinds = 0;
    this.wat = wat;
  }
  /** blik = waar jij staat, in maten van de zaal */
  tik(dt, blik) {
    this.tijd += dt;
    this.sinds += dt;
    const { W, eigen: e, tijd: tt } = this,
      k = W.klant;
    e.uKlok.value = tt;
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    this.deKoek(dt, blik, W.koek, k);
    this.borden.forEach((q, i) => {
      q.visible = W.vuil.has(i) || (k?.tafel === i && W.koek?.plek === 'tafel');
      if (q.visible) plaats(q.matrix, [TAFELS[i][0] - 0.12, TAFEL, TAFELS[i][1]], 0);
    });
    gast(this, tt, blik, 2);
    e.uVolk.value.set(k?.l ?? 0, k?.r ?? 0, k ? 1 : 0, 0);
  }
  deKoek(dt, blik, p, k) {
    const { eigen: e, sinds, wat, tijd: tt, plek } = this,
      bezig = (naam, duur) => (wat === naam && sinds < duur ? sinds / duur : -1),
      u = e.uKoek.value,
      top = e.uTop.value,
      [px, py, pz] = VUURPLEK;
    // de garde staat in de kom en draait als je klopt
    const q = bezig('klop', 1),
      a = q >= 0 ? q * Math.PI * 8 : 0.6,
      wijd = q >= 0 ? 0.07 : 0.09;
    plaats(
      this.garde.matrix,
      [7.4 + wijd * Math.cos(a), BANK + 0.105, KOM + wijd * Math.sin(a)],
      a,
      0,
      q >= 0 ? -0.25 : -0.5,
    );
    // de pan gaat mee als je gooit en vangt
    const gooi = bezig('gooi', 0.35),
      vang = bezig('vang', 0.35),
      wip = gooi >= 0 ? Math.sin(gooi * Math.PI) : vang >= 0 ? -0.35 * Math.sin(vang * Math.PI) : 0;
    plaats(this.pan.matrix, [px, py + 0.05 * wip, pz], 0, 0, -0.16 * wip);
    const giet = bezig('giet', 0.9);
    this.lepel.visible = giet >= 0;
    if (giet >= 0) plaats(this.lepel.matrix, [px - 0.01, py + 0.13, pz], 0, 0.1 * Math.sin(giet * 9), -0.15);
    const er = !!p && p.plek !== 'kom';
    this.koek.visible = er;
    this.mijn.visible = false;
    this.beleg.forEach((w, i) => w && (w.visible = er && p.beleg.includes(BELEG[i])));
    if (!er) {
      this.maat = 0.15;
      u.set(0, 0, 0, 0);
      top.set(0, 0);
      plek.set(px, py, pz);
      this.hoek = 0;
      return;
    }
    const naar = (v, doel, tempo) => v + (doel - v) * (1 - Math.exp(-dt * tempo));
    this.maat = naar(this.maat, 1, 3.2);
    u.x = kleur(p.gaar[0]);
    u.y = kleur(p.gaar[1]);
    u.z = naar(u.z, p.beleg.includes('kaas') ? 1 : 0, 6);
    u.w = p.plek === 'tafel' && k ? Math.floor((k.eet / ETEN) * 8 + 0.001) / 8 : 0;
    top.x = p.top === 'suiker' ? Math.min(1, top.x + dt * 1.5) : 0;
    top.y = p.top === 'stroop' ? Math.min(1, top.y + dt * 1.1) : 0;
    const kijk = this.S.kijk ?? 0,
      [da, db] = DEUR.u,
      wx = -Math.sin(kijk),
      wz = -Math.cos(kijk),
      vl = wx * da + wz * db,
      vr = -wx * db + wz * da,
      balie = blik[0] > 5.5 && blik[0] < 6.15 && blik[1] < 1.1;
    let h = 0,
      hand = false,
      hoek = 0;
    if (p.plek === 'pan') {
      const s = p.lucht / VLUCHT;
      // anderhalve keer rond, en op zijn andere kant weer neer
      hoek = p.lucht ? Math.PI * 3 * zacht(s * 1.02) : p.kant ? Math.PI : 0;
      const naast = p.scheef ? 0.045 : 0;
      V.set(px + naast, py + 0.05 * wip + 0.56 * 4 * s * (1 - s), pz + naast);
      plek.copy(V);
    } else {
      if (p.plek === 'tafel') V.set(TAFELS[k.tafel][0] - 0.12, TAFEL + 0.01, TAFELS[k.tafel][1]);
      else if (balie) V.set(5.1, BLAD + 0.01, klem(blik[1], -1.3, 0));
      else {
        hand = true;
        h = Math.atan2(vr, vl);
        V.set(blik[0] + vl * 0.55, 1.2 + 0.004 * Math.sin(tt * 2), blik[1] + vr * 0.55);
      }
      if (hand && this.inHand) plek.copy(V);
      else plek.lerp(V, 1 - Math.exp(-dt * 8));
      if (plek.distanceTo(V) < 0.04) this.inHand = hand;
      else if (!hand) this.inHand = false;
      // op het bord ligt hij met het beleg naar boven
      const om = bezig('haal', 0.5);
      if (om >= 0) hoek = Math.PI * (1 - zacht(om));
    }
    const punt = [plek.x, plek.y + DIK, plek.z],
      val = wat === 'beleg' ? 0.1 * (1 - zacht(sinds / 0.35)) : 0;
    if (p.plek === 'bord') {
      this.mijn.visible = true;
      plaats(this.mijn.matrix, [plek.x, plek.y - 0.01, plek.z], h);
    }
    // mislukt gevangen: hij ligt half dubbel tegen de rand
    plaats(this.koek.matrix, punt, h, 0, hoek + (p.scheef && p.plek === 'pan' ? 0.13 : 0));
    this.koek.matrix.scale(SC.set(this.maat, 1, this.maat));
    this.beleg.forEach((w, i) => {
      if (!w?.visible) return;
      const laatst = BELEG[i] === p.beleg.at(-1);
      plaats(w.matrix, [punt[0], punt[1] + (laatst ? val : 0), punt[2]], h, 0, hoek);
    });
  }
}
/** prentjes voor de tegels, zwart op wit; de shader maakt ze blauw */
function molen(x) {
  x.beginPath();
  x.moveTo(50, 104);
  x.lineTo(57, 58);
  x.lineTo(71, 58);
  x.lineTo(78, 104);
  x.fill();
  x.beginPath();
  x.arc(64, 57, 9, 3.14, 0);
  x.fill();
  for (let i = 0; i < 4; i++) {
    const h = 0.5 + (i * Math.PI) / 2,
      [c, s] = [Math.cos(h), Math.sin(h)];
    x.beginPath();
    x.moveTo(64, 54);
    x.lineTo(64 + c * 38, 54 + s * 38);
    x.stroke();
    x.beginPath();
    x.moveTo(64 + c * 10, 54 + s * 10);
    x.lineTo(64 + c * 37, 54 + s * 37);
    x.lineTo(64 + c * 37 - s * 9, 54 + s * 37 + c * 9);
    x.lineTo(64 + c * 10 - s * 9, 54 + s * 10 + c * 9);
    x.closePath();
    x.stroke();
  }
  golf(x, 107);
}
function schip(x) {
  x.beginPath();
  x.moveTo(30, 82);
  x.quadraticCurveTo(64, 104, 98, 82);
  x.lineTo(90, 98);
  x.lineTo(40, 98);
  x.fill();
  x.fillRect(63, 26, 3, 60);
  for (const s of [-1, 1]) {
    x.beginPath();
    x.moveTo(64.5 + s * 4, 32);
    x.quadraticCurveTo(64 + s * 36, 54, 64 + s * 30, 78);
    x.lineTo(64.5 + s * 4, 78);
    x.closePath();
    s > 0 ? x.fill() : x.stroke();
  }
  golf(x, 104);
}
function bloem(x) {
  x.beginPath();
  x.moveTo(64, 108);
  x.quadraticCurveTo(58, 82, 64, 62);
  x.stroke();
  for (const s of [-1, 1]) {
    x.beginPath();
    x.ellipse(64 + s * 15, 88, 17, 6, s * -0.7, 0, 7);
    x.fill();
  }
  for (let i = 0; i < 7; i++) {
    const h = (i / 7) * 6.283;
    x.beginPath();
    x.ellipse(64 + Math.cos(h) * 16, 46 + Math.sin(h) * 16, 12, 6, h, 0, 7);
    i % 2 ? x.fill() : x.stroke();
  }
  x.beginPath();
  x.arc(64, 46, 7, 0, 7);
  x.fill();
}
function vogel(x) {
  x.beginPath();
  x.ellipse(62, 66, 25, 14, 0.25, 0, 7);
  x.fill();
  x.beginPath();
  x.arc(86, 50, 9, 0, 7);
  x.fill();
  x.beginPath();
  x.moveTo(94, 47);
  x.lineTo(106, 52);
  x.lineTo(93, 54);
  x.fill();
  x.beginPath();
  x.moveTo(42, 60);
  x.lineTo(18, 46);
  x.lineTo(24, 66);
  x.fill();
  for (const u of [58, 68]) {
    x.beginPath();
    x.moveTo(u, 78);
    x.lineTo(u + 3, 98);
    x.stroke();
  }
  golf(x, 101);
}
function golf(x, y) {
  x.beginPath();
  for (let i = 0; i <= 20; i++) x.lineTo(28 + i * 3.6, y + 2.5 * Math.sin(i * 0.9));
  x.stroke();
}
const SC = new T.Vector3(),
  V = new T.Vector3();
