// De kapper in beeld: haar dat per kant korter wordt, verf, schuim en föhnen, plukken op de vloer, en spiegels die echt spiegelen.
// Achter elke spiegel zit een gat in de muur met de hele zaak nog eens, omgekeerd. De vormen staan in kappervorm.js en kapperhaar.js,
// wat er gebeurt in kapper.js; tekenen gaat via Motor.zaal.
import * as T from 'three';
import { BROEK, HAAR, HUID, TRUI } from './bakkerbeeld.js';
import { KOP, LICHT } from './glsl.js';
import { haarindex, haarlokken, haarvorm, LOKKEN, punt, RIJEN } from './kapperhaar.js';
import { DEUR, MEUBELS, STOEL, STOEL2, WAS, ZAAL } from './kapper.js';
import {
  BALIE,
  bezem,
  foehn,
  glas,
  K,
  kam,
  KASSA,
  LAMPEN,
  mantel,
  pluk,
  PRIJS,
  PUI,
  schaar,
  SPIEGELS,
  SPIEGELVLAK,
  stoel,
  straal,
  verfbak,
  wasstoel,
  WENS,
  zaal,
} from './kappervorm.js';
import { mensFrag, mensVert } from './raadhuisbeeld.js';
import { Mensen } from './raadhuismens.js';
import { t } from './taal.js';
import { BUITEN, f, klem, toeval, uv, vert, winkellicht, Winkelbeeld, zacht } from './winkelbeeld.js';

const PLUKKEN = 110,
  VERF = [
    [0.42, 0.03, 0.02],
    [0.03, 0.12, 0.46],
    [0.56, 0.1, 0.27],
    [0.62, 0.41, 0.15],
  ];
export const LENGTE = [() => t('over de oren'), () => t('tot de kin'), () => t('tot de schouders')],
  KLEUR = [() => t('rood'), () => t('blauw'), () => t('roze'), () => t('goudblond')];
/** wat er op de lijst staat en op de kassa komt, in hele euro's */
const EURO = { knip: 25, verf: 30 };

const GLSL = winkellicht({
  zaal: ZAAL,
  pui: PUI,
  lampen: LAMPEN,
  meubels: { ...MEUBELS, plank: [2.92, 3.28, -2.6, -2.3] },
  lamp: 'vec3(1.75,1.55,1.25)',
  om: ['vec3(.21,.18,.15)', 'vec3(.30,.285,.255)'],
  extra: `{
      // de lichtlijnen naast de spiegels
      ${SPIEGELS.map(
        ([a, b]) => `for(int i=0;i<2;i++){
        vec3 d=vec3(i==0?${f(a - 0.075)}:${f(b + 0.075)},clamp(p.y,1.05,2.05),${f(-ZAAL.half + 0.05)})-p;
        float q=dot(d,d)+.03;d/=sqrt(q);
        L+=vec3(.92,.86,.74)/(q*1.6+sqrt(q)*.8+.12)*.42*max(dot(n,d)*.8+.2,0.);
      }`,
      ).join('\n')}
    }`,
});
const VLAKKEN = { prijs: [0, 0, 512, 384], wens: [512, 0, 400, 500], scherm: [0, 400, 480, 330] };
const frag =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;
    flat in int vK;
    uniform sampler2D uPlaat;
    out vec4 o;
    ${BUITEN}
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),p=vL,k=vec3(.5);
      if(dot(n,V)<0.)n=-n;
      vec3 an=abs(n);
      float glans=0.,ruw=30.,ao=1.;
      vec2 m=an.x>.6?p.zy:an.z>.6?p.xy:p.xz;
      float vuil=texture(tRuis,m*.21).r,fijn=texture(tRuis,m*2.3).r;
      if(vK==${K.RAAM}){o=vec4(buiten(-V),236./255.);return;}
      if(vK==${K.LAMP}){licht(vec3(4.6,4.1,3.2));return;}
      if(vK==${K.LICHTLIJN}){licht(vec3(3.6,3.4,3.0));return;}
      if(vK==${K.SCHERM}){
        licht(tekst(${uv(VLAKKEN.scherm, `(${f(KASSA + 0.145)}-p.z)/.29`, `(p.y-${f(BALIE + 0.13)})/.2`)})*1.7+.01);
        return;
      }
      if(vK==${K.VLOER}){
        // eiken planken in visgraat
        vec2 u=p.xz*mat2(.7071,-.7071,.7071,.7071)/.11,g=floor(u);
        float q=mod(g.x-g.y,8.),liggend=step(q,3.5);
        vec2 e=liggend>.5?vec2(u.x-(g.x-q),u.y-g.y):vec2(u.y-(g.y-7.+q),u.x-g.x);
        vec2 id=liggend>.5?vec2(g.x-q,g.y):vec2(g.x,g.y-7.+q);
        float r=fract(sin(dot(id,vec2(12.9,78.2)))*437.5),w=fwidth(u.x)+.01;
        float nerf=texture(tRuis,vec2(e.x*.035+r,e.y*.32+r*7.)).r;
        k=vec3(.40,.265,.15)*(.66+.34*r)*(.66+.62*nerf);
        float rand=min(min(e.y,1.-e.y),min(e.x,4.-e.x));
        k*=1.-.45*smoothstep(.02+w,.02,rand)*clamp(1.4-w*3.,0.,1.);
        if(p.x<.0)k=vec3(.10,.085,.065)*(.7+.6*fijn);
        glans=.07;ruw=50.;
      } else if(vK==${K.MUUR}){
        k=vec3(.66,.63,.57)*(.93+.12*vuil);
        if(p.z<-2.5)k=vec3(.155,.215,.175)*(.9+.2*vuil);
        // glanzende tegeltjes achter de wasbak
        if(p.z>2.5&&p.x>4.2&&p.x<5.8&&p.y<2.3){
          vec2 u=vec2(p.x,p.y)/vec2(.075,.15);u.y+=.5*mod(floor(u.x),2.);
          vec2 g=floor(u);float r=fract(sin(dot(g,vec2(12.9,78.2)))*437.5);
          k=mix(vec3(.10,.19,.155),vec3(.17,.28,.23),r)*(1.-.45*max(naad(u.x,.04),naad(u.y,.025)));
          n=normalize(n+vec3(r-.5,fract(r*7.)-.5,0.)*.06);glans=.12;ruw=70.;
        }
        if(p.y<.09)k=vec3(.62,.60,.55);
      } else if(vK==${K.PLAFOND})k=vec3(.68,.67,.64)*(.96+.06*vuil);
      else if(vK==${K.STAAL}){
        vec3 R=reflect(-V,n);
        k=mix(vec3(.16,.155,.15),vec3(.62,.62,.61),smoothstep(-.3,.6,R.y+.25*R.x));
        glans=.34;ruw=60.;
      } else if(vK==${K.LEER}){
        k=vec3(.215,.088,.038)*(.72+.5*texture(tRuis,vE.xz*3.+vE.y*4.).r);glans=.08;ruw=26.;
      } else if(vK==${K.WIT}){k=vec3(.64,.62,.57)*(.94+.1*vuil);glans=.05;}
      else if(vK==${K.ZWART}){k=vec3(.024,.023,.022)*(.8+.4*fijn);glans=.05;ruw=40.;}
      else if(vK==${K.KOPER}){
        vec3 R=reflect(-V,n);
        k=mix(vec3(.22,.12,.05),vec3(.78,.53,.27),smoothstep(-.35,.6,R.y+.2*R.x));glans=.25;ruw=44.;
      } else if(vK==${K.HOUT}){
        vec2 u=an.y>.6?p.zx:an.x>.6?p.zy:p.xy;
        float q=texture(tRuis,vec2(u.x*.12,u.y*2.6)).r,r=texture(tRuis,vec2(u.x*.4,u.y*8.)+.3).r;
        k=vec3(.30,.175,.085)*(.62+.45*q+.30*r);glans=.06;ruw=40.;
      } else if(vK==${K.KERAMIEK}){k=vec3(.74,.735,.71);glans=.16;ruw=120.;}
      else if(vK==${K.WATER}){licht(vec3(.55,.68,.74)*(.5+.6*texture(tRuis,vec2(p.x*9.,p.y*2.+uKlok*3.)).r));return;}
      else if(vK==${K.PRIJS})k=tekst(${uv(VLAKKEN.prijs, `(${f(PRIJS[1])}-p.x)/${f(PRIJS[1] - PRIJS[0])}`, `(p.y-${f(PRIJS[2])})/${f(PRIJS[3] - PRIJS[2])}`)});
      else if(vK==${K.WENS})k=tekst(${uv(VLAKKEN.wens, `(p.x-${f(WENS[0])})/${f(WENS[1] - WENS[0])}`, `(p.y-${f(WENS[2])})/${f(WENS[3] - WENS[2])}`)});
      else if(vK==${K.FLES}){k=mix(vec3(.30,.13,.035),vec3(.52,.47,.38),smoothstep(.45,.55,fract(p.y*6.)))*(.9+.2*fijn);glans=.12;ruw=60.;}
      ${VERF.map((c, i) => `else if(vK==${K.VERF + i}){k=vec3(${c.map(f)});glans=.10;ruw=40.;}`).join('\n      ')}
      else if(vK==${K.GROEN}){k=mix(vec3(.030,.085,.022),vec3(.085,.17,.045),fijn)*(.7+.5*vuil);glans=.05;}
      else if(vK==${K.POT}){k=vec3(.50,.47,.41)*(.9+.2*fijn);glans=.05;}
      else if(vK==${K.STRO})k=vec3(.42,.27,.09)*(.6+.8*fijn);
      else if(vK==${K.DOEK}){k=vec3(.055,.075,.085)*(.8+.4*texture(tRuis,vE.xz*8.+vE.y*5.).r);glans=.05;ruw=14.;if(p.z>2.2)k=vec3(.62,.58,.50)*(.85+.3*fijn);}
      o=uit(zaallicht(p,n,V,k,glans,ruw,ao));
    }
  `;
const HAARVERT =
  KOP +
  `
    in vec3 position,a_n;in vec2 a_l;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    uniform float uKlok;
    uniform vec4 uHaar;
    out vec3 vL,vN;out vec2 vA;
    void main(){
      vA=a_l;
      vec3 p=position;
      // wapperen in de wind van de föhn
      float w=uHaar.z*smoothstep(.35,1.,a_l.y);
      p+=w*vec3(.022*sin(uKlok*23.+a_l.x*31.+a_l.y*5.),.012*sin(uKlok*19.+a_l.x*47.),.020*sin(uKlok*21.+a_l.x*19.))+a_n*w*.014;
      vec4 q=modelMatrix*vec4(p,1.);
      vL=(uHuis*q).xyz;
      vN=mat3(uHuis)*(mat3(modelMatrix)*a_n);
      gl_Position=projectionMatrix*(viewMatrix*q);
    }
  `;
// uHaar = [nat, schuim, wind, verf die erop zit]
const HAARFRAG =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN;in vec2 vA;
    uniform vec4 uHaar;
    uniform vec3 uHaarkleur;
    out vec4 o;
    void main(){
      vec3 n=normalize(vN),V=normalize(uOogK-vL),k=uHaarkleur;
      float binnen=step(dot(n,V),0.);
      if(binnen>.5)n=-n;
      float a=texture(tRuis,vec2(vA.x*5.,vA.y*.22)).r,b=texture(tRuis,vec2(vA.x*17.,vA.y*.5)).g,c=texture(tRuis,vec2(vA.x*41.,vA.y*.8)).b;
      if(vA.y>.94&&c>.35+(1.-vA.y)*9.)discard;
      k*=(.42+.55*a+.55*b+.25*c)*mix(1.,.62,uHaar.x);
      n=normalize(n+(vec3(b,a,c)-.5)*.5);
      vec3 T=normalize(vec3(0.,-1.,0.)-n*dot(n,vec3(0.,-1.,0.))+1e-4),H=normalize(V+vec3(0.,1.,-.35));
      float s=sqrt(max(1.-dot(T,H)*dot(T,H),0.));
      float sch=uHaar.y*smoothstep(.62-.5*uHaar.y,.75-.4*uHaar.y,texture(tRuis,vA*vec2(4.,1.3)).r+.25*c);
      k=mix(k,vec3(.80,.82,.82),sch);
      float ao=mix(1.,.35,binnen)*mix(.75,1.,smoothstep(0.,.25,vA.y));
      vec3 e=zaallicht(vL,n,V,k,.02+.05*uHaar.x+.05*uHaar.w,20.,ao);
      e+=(k*.5+.035)*pow(s,mix(36.,90.,uHaar.x))*(.35+.75*uHaar.x+.5*uHaar.w)*(1.-binnen)*(.5+b);
      o=uit(e);
    }
  `;
const PLUKVERT =
  KOP +
  `
    in vec3 position,a_n,a_c;in mat4 instanceMatrix;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix,uHuis;
    out vec3 vL,vN,vC;
    void main(){
      mat4 m=modelMatrix*instanceMatrix;
      vec4 w=m*vec4(position,1.);
      vC=a_c;vL=(uHuis*w).xyz;vN=mat3(uHuis)*(mat3(m)*a_n);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
const PLUKFRAG =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vC;out vec4 o;
    void main(){
      vec3 V=normalize(uOogK-vL);
      o=uit(zaallicht(vL,normalize(vN),V,vC*.8,.03,20.,1.));
    }
  `;
const GLASFRAG =
  KOP +
  LICHT +
  GLSL +
  `
    in vec3 vL,vN,vE;flat in int vK;out vec4 o;
    void main(){o=vec4(afwerking(vec3(.62,.70,.68)*(.35+.5*dag())),.055);}
  `;

/** iemand met geverfd haar houdt zijn eigen wenkbrauwen en ogen */
const mensGeverfd = (n) => {
  const was = 'k=vHaar*',
    q = mensFrag(n, GLSL);
  if (!q.includes(was)) throw new Error('mensFrag is veranderd');
  return q.replace(was, 'k=mix(vHaar,vec3(.055,.032,.018),step(vE.z,-.086)*step(vE.y,.785))*');
};

export class Kapperbeeld extends Winkelbeeld {
  /** model = speler.json, W = wat er gebeurt, uit kapper.js, S = de speler: { kijk } */
  constructor(M, model, W, S) {
    super(M, W, S, DEUR);
    this.eigen.uHaar = { value: new T.Vector4() };
    this.eigen.uHaarkleur = { value: new T.Vector3() };
    const { erbij, mat, g } = this,
      vast = mat(vert, frag, {}),
      los = (vorm) => {
        const q = erbij(vorm.klaar(), vast);
        q.matrixAutoUpdate = q.visible = false;
        return q;
      };
    erbij(zaal().klaar(), vast);
    this.stoel = los(stoel());
    const tweede = los(stoel()),
      bij = los(wasstoel());
    zet(tweede.matrix, [STOEL2[0], 0, STOEL2[1]], 0.7);
    zet(bij.matrix, [WAS[0], 0, WAS[1]], -Math.PI / 2);
    this.stoel.visible = tweede.visible = bij.visible = true;
    this.mantel = los(mantel());
    this.straal = los(straal());
    const half = schaar();
    this.schaar = [los(half), los(half)];
    this.kam = los(kam());
    this.foehn = los(foehn());
    this.verf = VERF.map((_, i) => los(verfbak(i)));
    this.bezem = los(bezem());
    // het haar: een vorm die meeverandert
    const v = (this.haarv = new T.BufferGeometry()),
      n = LOKKEN * RIJEN * 3;
    for (const a of ['position', 'a_n']) v.setAttribute(a, new T.BufferAttribute(new Float32Array(n), 3));
    v.setAttribute('a_l', new T.BufferAttribute(haarlokken(), 2));
    v.setIndex(haarindex());
    v.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
    this.haar = erbij(v, mat(HAARVERT, HAARFRAG, { uHaar: this.eigen.uHaar, uHaarkleur: this.eigen.uHaarkleur }));
    this.haar.matrixAutoUpdate = false;
    this.lang = [0, 0, 0];
    this.bol = 0.5;
    // plukken op de vloer
    const p = pluk().klaar();
    p.setAttribute('a_c', new T.InstancedBufferAttribute(new Float32Array(PLUKKEN * 3), 3));
    this.pluk = erbij(p, mat(PLUKVERT, PLUKFRAG, {}), (a, b) => new T.InstancedMesh(a, b, PLUKKEN), PLUKKEN / 2);
    this.plukken = [];
    this.volk(M, model, GLSL);
    for (const { material: m } of Object.values(this.mensen.d))
      m.fragmentShader = mensGeverfd(m.uniforms.uMa.value.length);
    this.spiegel(model);
    const q = new T.Mesh(glas().klaar(), mat(vert, GLASFRAG, {}, { transparent: true, depthWrite: false }));
    q.frustumCulled = false;
    q.renderOrder = 2;
    g.add(q);
  }
  /** de hele zaak nog eens, gespiegeld in de muur; dezelfde vormen, met een eigen oog */
  spiegel(model) {
    const { g, sc, mat, mensen } = this,
      s = (this.g2 = new T.Group()),
      om = new T.Matrix4().makeScale(1, 1, -1).setPosition(0, 0, 2 * SPIEGELVLAK);
    s.matrixAutoUpdate = false;
    s.matrix.multiplyMatrices(g.matrix, om);
    this.terug2 = s.matrix.clone().invert();
    this.oog2 = new T.Vector3();
    const anders = { uHuis: { value: this.terug2 }, uOogK: { value: this.oog2 } },
      al = new Map(),
      stof = (m) => {
        if (!al.has(m)) al.set(m, mat(m.vertexShader, m.fragmentShader, { ...m.uniforms, ...anders }));
        return al.get(m);
      };
    this.paren = [];
    const bron = [];
    g.traverse((q) => q.isMesh && bron.push(q));
    for (const q of bron) {
      const e = q.isInstancedMesh
        ? new T.InstancedMesh(q.geometry, stof(q.material), 1)
        : new T.Mesh(q.geometry, stof(q.material));
      if (q.isInstancedMesh) e.instanceMatrix = q.instanceMatrix;
      e.matrixAutoUpdate = e.frustumCulled = false;
      e.matrix = q.matrix;
      s.add(e);
      this.paren.push([q, e]);
    }
    this.driehoeken *= 2;
    // jij staat alleen in de spiegel
    const { uMa } = mensen.d.romp.material.uniforms;
    this.jij = new Mensen(model, 1, (deel) =>
      mat(mensVert, mensFrag(uMa.value.length, GLSL), { uMa, uDeel: { value: deel }, ...anders }),
    );
    this.jij.kleed(0, { trui: [0.03, 0.032, 0.036], mouw: 0.45, broek: BROEK[0], haar: HAAR[1], huid: HUID[0] });
    this.driehoeken += this.jij.driehoeken;
    s.add(this.jij.g);
    sc.add(s);
  }
  bij(p) {
    super.bij(p);
    this.oog2.copy(p).applyMatrix4(this.terug2);
    for (const [q, e] of this.paren) {
      e.visible = q.visible;
      if (q.isInstancedMesh) e.count = q.count;
    }
    this.g2.updateMatrixWorld(true);
  }
  /** de lijst met prijzen, het voorbeeld van wat de klant wil, en de kassa */
  schrijf(p = this.plaat) {
    const k = this.W.klant,
      x = this.doek.getContext('2d'),
      zet = (tekst, a, b, maat, kleur, breed = 999, dik = 600) => {
        x.fillStyle = kleur;
        x.font = `${dik} ${maat}px Arial, sans-serif`;
        x.fillText(tekst, a, b, breed);
      };
    x.textBaseline = 'alphabetic';
    {
      const [a, b, w, h] = VLAKKEN.prijs;
      x.fillStyle = '#23302a';
      x.fillRect(a, b, w, h);
      x.textAlign = 'center';
      zet(t('Kapper'), a + w / 2, b + 70, 52, '#e2b77a', w - 40);
      [
        [t('Knippen'), EURO.knip],
        [t('Verven'), EURO.verf],
        [t('Wassen'), 0],
        [t('Föhnen'), 0],
      ].forEach(([naam, euro], i) => {
        x.textAlign = 'left';
        zet(naam, a + 40, b + 145 + i * 60, 38, '#f2ece0', 290, 400);
        x.textAlign = 'right';
        zet(euro ? `€ ${euro}` : t('gratis'), a + w - 40, b + 145 + i * 60, 38, '#e2b77a', 170, 400);
      });
    }
    {
      const [a, b, w, h] = VLAKKEN.wens;
      x.fillStyle = '#efe7d8';
      x.fillRect(a, b, w, h);
      if (k && k.fase !== 'weg') this.tekening(x, a, b, w, h, k, zet);
    }
    const [a, b, w, h] = VLAKKEN.scherm;
    x.fillStyle = '#101c18';
    x.fillRect(a, b, w, h);
    if (k?.klus === 'reken') {
      const regels = [[t('Knippen'), EURO.knip]];
      if (k.kleur >= 0) regels.push([t('Verven'), EURO.verf]);
      regels.push([t('Totaal'), regels.reduce((q, r) => q + r[1], 0)]);
      regels.forEach(([naam, euro], i) => {
        x.textAlign = 'left';
        zet(naam, a + 30, b + 80 + i * 70, 44, '#ffffff', 280, 400);
        x.textAlign = 'right';
        zet(`€ ${euro}`, a + w - 30, b + 80 + i * 70, 44, '#ffd166', 150);
      });
    }
    p.needsUpdate = true;
  }
  /** een getekend hoofd met het haar zoals de klant het wil */
  tekening(x, a, b, w, h, k, zet) {
    const css = (c) => `rgb(${c.map((q) => Math.round(255 * klem(q) ** (1 / 2.2)))})`,
      m = a + w / 2,
      y0 = b + 150,
      laag = y0 + (0.752 - punt(k.doel)) * 850,
      haar = css(this.kleurVan(k, 1));
    x.fillStyle = haar;
    x.beginPath();
    x.moveTo(m - 92, y0);
    x.bezierCurveTo(m - 92, y0 - 145, m + 92, y0 - 145, m + 92, y0);
    x.lineTo(m + 96, laag);
    x.quadraticCurveTo(m, laag + 14, m - 96, laag);
    x.fill();
    const huid = css(HUID[(k.nr * 3 + 12) % HUID.length]);
    x.fillStyle = huid;
    x.fillRect(m - 30, y0 + 70, 60, 85);
    x.beginPath();
    x.ellipse(m, y0 + 10, 70, 104, 0, 0, 7);
    x.fill();
    x.beginPath();
    x.ellipse(m, y0 + 205, 125, 62, 0, Math.PI, 2 * Math.PI);
    x.fill();
    // de pony, en een gezicht
    x.fillStyle = haar;
    x.beginPath();
    x.moveTo(m - 84, y0 + 6);
    x.bezierCurveTo(m - 80, y0 - 130, m + 80, y0 - 130, m + 84, y0 + 6);
    x.quadraticCurveTo(m + 62, y0 - 50, m + 6, y0 - 60);
    x.quadraticCurveTo(m - 58, y0 - 52, m - 84, y0 + 6);
    x.fill();
    x.fillStyle = '#2a211c';
    for (const s of [-1, 1]) {
      x.beginPath();
      x.arc(m + s * 27, y0 + 4, 6, 0, 7);
      x.fill();
    }
    x.strokeStyle = '#7d3f34';
    x.lineWidth = 6;
    x.beginPath();
    x.arc(m, y0 + 42, 26, 0.35, Math.PI - 0.35);
    x.stroke();
    x.textAlign = 'center';
    zet(LENGTE[k.lang](), m, b + h - (k.kleur < 0 ? 45 : 68), 42, '#33241c', w - 30);
    if (k.kleur >= 0) zet(KLEUR[k.kleur](), m, b + h - 22, 38, '#8a4a2c', w - 30);
  }
  /** de haarkleur van een klant; sterk = hoe goed de verf pakte */
  kleurVan(k, sterk = k.geverfd ? k.sterk : 0) {
    const oud = HAAR[(k.nr * 2 + 1) % HAAR.length];
    return k.kleur < 0 ? oud : oud.map((q, i) => q + (VERF[k.kleur][i] - q) * sterk);
  }
  /** blik = waar jij staat, in maten van de kapper */
  tik(dt, blik) {
    this.tijd += dt;
    const { W, eigen: e, tijd: tt } = this,
      k = W.klant,
      sleutel = k ? [k.nr, k.klus, k.fase === 'weg'].join() : '';
    if (sleutel !== this.was) {
      this.was = sleutel;
      this.schrijf();
    }
    e.uKlok.value = tt;
    e.uZonK.value.copy(this.zon.value).transformDirection(this.terug);
    this.deKlant(dt, blik);
    this.vloer(dt);
    this.inHand(dt, blik);
    e.uVolk.value.set(k?.l ?? 0, k?.r ?? 0, k && !k.zit ? 1 : 0, 0);
  }
  deKlant(dt, blik) {
    const { W, mensen: m, tijd: tt, eigen: e } = this,
      k = W.klant;
    // de stoel draait mee met wie erin zit, en staat anders naar het pad toe
    const zit = k?.plek === 'stoel' && k.zit > 0;
    zet(this.stoel.matrix, [STOEL[0], 0, STOEL[1]], zit ? k.h : Math.PI / 2);
    this.haar.visible = !!k;
    this.mantel.visible = !!k?.mantel;
    this.straal.visible = !!k?.wast;
    if (!k) {
      m.weg(0);
      m.klaar();
      return;
    }
    const vers = this.wie !== k;
    if (vers) {
      this.wie = k;
      this.lang = [...k.haar];
      this.bol = 0.5;
      this.haaroud = null;
      this.knips = 0;
    }
    // haar
    const u = e.uHaar.value,
      smeer = k.verf !== null ? 1 : 0,
      kleur = smeer ? this.kleurVan(k, 0.45 + 0.55 * zacht(W.trekt * 1.2)) : this.kleurVan(k),
      q = Math.min(1, dt * 7);
    u.set(
      Math.max(k.nat, 0.6 * smeer),
      k.wast ? Math.sin(Math.PI * k.wast) : 0,
      u.z + ((k.fohnt ? 1 : 0) - u.z) * q,
      smeer,
    );
    e.uHaarkleur.value.set(...kleur);
    const kl = kleur.map((c) => c.toFixed(3)).join();
    if (vers || kl !== this.kl) {
      this.kl = kl;
      const i = k.nr;
      m.kleed(0, {
        trui: TRUI[(i * 3 + 1) % TRUI.length],
        mouw: i % 3 === 1 ? 0.45 : 1,
        broek: BROEK[i % BROEK.length],
        haar: kleur,
        huid: HUID[(i * 3 + 12) % HUID.length],
      });
    }
    this.lang = this.lang.map((v, i) => v + (k.haar[i] - v) * Math.min(1, dt * 14));
    this.bol += ((k.gefohnd ? 1 : 0.5) * (1 - k.nat) - this.bol) * Math.min(1, dt * 4);
    const nu = [...this.lang, this.bol].map((v) => v.toFixed(2)).join();
    if (nu !== this.haaroud) {
      this.haaroud = nu;
      const { position: P, a_n: N } = this.haarv.attributes;
      haarvorm(P.array, N.array, this.lang, this.bol, k.krul ? 0.4 + 0.6 * (1 - k.nat) : 0);
      P.needsUpdate = N.needsUpdate = true;
    }
    // houding
    const c = Math.cos(k.h),
      s = Math.sin(k.h),
      op = (v, r, y) => [k.l + v * c - r * s, y, k.r + v * s + r * c],
      was = k.plek === 'was' ? zacht(k.zit * 1.6 - 0.6) : 0,
      sta = k.fase === 'wacht' && !k.zit,
      schoot = zacht(k.zit * 2 - 1);
    m.zet(0, {
      l: k.l,
      r: k.r,
      h: k.h,
      zit: k.zit,
      stap: k.stap,
      loopt: k.loopt,
      draai: sta
        ? klem(k.h - Math.atan2(blik[1] - k.r, blik[0] - k.l), -0.8, 0.8)
        : k.kijkt
          ? 0.5 * Math.sin(k.kijkt * 6.28)
          : 0,
      knik: -0.34 * was + (sta ? 0.04 * zacht(Math.sin(tt * 1.7)) : 0),
      buig: 0.01 * Math.sin(tt * 1.4) - 0.44 * was,
      hand: schoot
        ? [
            [op(0.36, -0.13, 0.66), schoot],
            [op(0.36, 0.13, 0.66), schoot],
          ]
        : [],
    });
    m.klaar();
    this.haar.matrix.copy(m.hoofd.matrixWorld);
    this.mantel.matrix.copy(m.romp.matrixWorld);
  }
  /** haar dat valt, blijft liggen en opgeveegd wordt */
  vloer(dt) {
    const { W, plukken: L, pluk: q } = this,
      k = W.klant,
      C = q.geometry.getAttribute('a_c');
    if (k && k.knips > this.knips) {
      this.knips = k.knips;
      this.knip = 0.4;
      const [a, b] = [
        [-0.13, 0],
        [0, 0.13],
        [0.13, 0],
      ][k.kant];
      for (let i = 0; i < 7; i++) {
        const z = L.length + k.knips * 13 + i;
        if (L.length >= PLUKKEN) L.shift();
        L.push({
          p: [
            STOEL[0] + a + 0.1 * (toeval(z, 1) - 0.5),
            1.17 + 0.08 * toeval(z, 2),
            STOEL[1] + b + 0.1 * (toeval(z, 3) - 0.5),
          ],
          v: [
            a * (1 + 2.6 * toeval(z, 4)) * 1.6 + 0.35 * (toeval(z, 5) - 0.5),
            0,
            b * (1 + 2.6 * toeval(z, 6)) * 1.6 + 0.35 * (toeval(z, 7) - 0.5),
          ],
          h: 6.28 * toeval(z, 8),
          m: 0.8 + 0.7 * toeval(z, 9),
          k: this.kleurVan(k),
        });
      }
    }
    if (!W.vuil && L.length && !this.veeg) this.veeg = 1e-3;
    if (this.veeg) {
      this.veeg += dt / 1.5;
      if (this.veeg >= 1) {
        this.veeg = 0;
        L.length = 0;
      }
    }
    const w = this.veeg || 0;
    this.bezem.visible = w > 0;
    if (w) zet(this.bezem.matrix, [4.7 + 0.2 * w, 0, -1.25 + 0.13 * Math.sin(w * 19)], -0.75 + 0.2 * Math.sin(w * 19));
    L.forEach((o, i) => {
      if (o.p[1] > 0.006) {
        o.v[1] = Math.max(-1.1, o.v[1] - 5 * dt);
        for (let j = 0; j < 3; j++) o.p[j] += o.v[j] * dt;
        o.h += 3 * dt;
        if (o.p[1] <= 0.006) o.p[1] = 0.002 + 0.004 * toeval(i, 3);
      }
      // bij elkaar geveegd
      const x = o.p[0] + (4.92 - o.p[0]) * zacht(w * 1.3),
        z = o.p[2] + (-1.32 - o.p[2]) * zacht(w * 1.3),
        m = o.m * (1 - zacht(w * 5 - 4));
      q.setMatrixAt(i, X.compose(P.set(x, o.p[1], z), Q.setFromEuler(E.set(0, o.h, 0)), SC.set(m, m, m)));
      C.setXYZ(i, ...o.k);
    });
    q.count = L.length;
    q.instanceMatrix.needsUpdate = C.needsUpdate = true;
  }
  /** wat je in je handen hebt, laag in beeld, en jijzelf in de spiegel */
  inHand(dt, blik) {
    const { W, S, tijd: tt } = this,
      k = W.klant,
      [a, b] = DEUR.u,
      kijk = S.kijk ?? 0,
      wx = -Math.sin(kijk),
      wz = -Math.cos(kijk),
      vl = wx * a + wz * b,
      vr = -wx * b + wz * a,
      h = Math.atan2(vr, vl),
      nabij = k?.plek === 'stoel' && Math.hypot(blik[0] - STOEL[0], blik[1] - STOEL[1]) < 1.5,
      knipt = nabij && k.klus === 'knip' && W.teLang.length > 0,
      blaast = nabij && ((k.klus === 'knip' && !knipt) || !!k.fohnt),
      op = (v, r, y) => [blik[0] + v * vl - r * vr, y, blik[1] + v * vr + r * vl];
    this.knip = Math.max(0, (this.knip || 0) - dt);
    const hap = this.knip > 0 ? Math.abs(Math.sin(this.knip * 24)) : 0.35,
      naar = this.knip > 0 ? Math.sin((this.knip / 0.4) * Math.PI) : 0,
      hand = op(0.5 + 0.14 * naar, 0.17 - 0.07 * naar, 1.33 + 0.004 * Math.sin(tt * 2) - 0.04 * naar);
    this.schaar.forEach((q, i) => {
      q.visible = knipt;
      zet(q.matrix, hand, h - 0.25 + (i ? 1 : -1) * (0.03 + 0.26 * hap), i ? Math.PI : 0, 0.22);
    });
    this.kam.visible = knipt;
    zet(this.kam.matrix, op(0.52 + 0.1 * naar, -0.19 + 0.05 * naar, 1.34), h + 0.5, 0, 0.15);
    this.foehn.visible = blaast;
    zet(this.foehn.matrix, op(0.5, 0.2 + (k?.fohnt ? 0.09 * Math.sin(tt * 3.2) : 0), 1.34), h - 0.35, 0, 0.06);
    this.verf.forEach((q, i) => {
      q.visible = W.hand === i;
      zet(q.matrix, op(0.5, 0.12, 1.24 + 0.004 * Math.sin(tt * 2)), h);
    });
    const { jij } = this,
      vaart = Math.hypot(S.vx || 0, S.vz || 0);
    this.pas = (this.pas || 0) + vaart * dt * 4.4;
    const bezig = knipt || blaast || W.hand !== null;
    jij.zet(0, {
      l: blik[0] - 0.06 * vl,
      r: blik[1] - 0.06 * vr,
      h,
      stap: this.pas,
      loopt: klem(vaart / 1.4),
      hand: bezig
        ? [
            [op(0.42, -0.17, 1.27), 1],
            [op(0.42, 0.16, 1.27), 1],
          ]
        : [],
    });
    jij.klaar();
  }
}
/** matrix op een plek p, gedraaid naar h (0 = verder de zaak in), gerold om de lengteas en met de punt omhoog */
function zet(m, p, h, rol = 0, op = 0) {
  m.compose(P.set(...p), Q.setFromEuler(E.set(rol, -h, op, 'YZX')), SC.set(1, 1, 1));
}
const P = new T.Vector3(),
  Q = new T.Quaternion(),
  E = new T.Euler(),
  SC = new T.Vector3(),
  X = new T.Matrix4();
