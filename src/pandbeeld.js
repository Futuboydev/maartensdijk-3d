// Je eigen panden in het dorp: een bord bij de weg, en alles wat je verbouwt. Muren, dakpannen en kozijnen krijgen in het bestaande
// huis een ander materiaal of een andere kleur; zonnepanelen, bakken met planten en lampen komen erbij. Zie pand.js.
import * as T from 'three';
import { KOP, LICHT, VLAKTE } from './glsl.js';
import { breedte, bij, inPand, naarHuis, PANDEN, uitPand } from './pand.js';
import { bijTaal, t } from './taal.js';
import { schaduwvorm, vert } from './voerbeeld.js';
import { Vorm } from './vorm.js';

const PALEN = 0,
  BORD = 1,
  RAND = 2,
  GLAS = 3,
  BAK = 4,
  GROEN = 5,
  BLOEM = 6,
  LAMP = 7,
  ZWART = 8,
  VER = 260,
  // lagen van bouw/bouwstenen.py, met de tint die de shader er keer twee overheen legt
  STUC = 5,
  DAKPAN = {
    antraciet: [12, 118, 122, 130],
    oranje: [11, 128, 122, 118],
    bruin: [13, 122, 112, 104],
    sedum: [21, 122, 132, 84],
  },
  MUUR = { wit: [150, 149, 146], zand: [158, 140, 108], salie: [112, 126, 102], blauw: [98, 116, 138] },
  HOUT = { zwart: [5, 5, 6], groen: [5, 19, 11], blauw: [7, 16, 46], wit: [146, 146, 142] },
  VERFLAAG = 27; // kozijnen, goten en deuren

const frag =
  KOP +
  LICHT +
  VLAKTE +
  `
    in vec3 vP,vN,vL;
    flat in float vK;
    uniform sampler2D tBord;
    uniform vec4 uBord;
    uniform vec3 uKant;
    out vec4 o;
    void main(){
      vec3 N=normalize(vN),V=normalize(uOog-vP),k,extra=vec3(0.);
      if(dot(N,V)<0.)N=-N;
      int s=int(vK+.5);
      float glans=0.,nacht=smoothstep(.06,-.04,uZon.y);
      vec3 r=texture(tRuis,vP.xz*.7+vP.y*.43).rgb,r2=texture(tRuis,vP.xz*3.1+vP.y*2.3).rgb;
      if(s==${PALEN})k=vec3(.42,.41,.38)*(.8+.3*texture(tRuis,vec2(vP.x*2.,vP.y*.6)).r);
      else if(s==${BORD}){
        vec2 u=vec2(dot(vP-uBord.xyz,uKant),vP.y-uBord.y);
        k=texture(tBord,vec2(.5)+u/vec2(1.2,.8)).rgb;k*=k;glans=.12;
        extra=k*nacht*.25;
      } else if(s==${RAND}){k=vec3(.42,.43,.44);glans=.35;}
      else if(s==${GLAS}){
        // zonnecellen: donkerblauw, met dunne lijnen
        vec2 u=vec2(dot(vP,normalize(cross(vec3(0.,1.,0.),N)+vec3(1e-4))),dot(vP,normalize(cross(N,cross(vec3(0.,1.,0.),N)+vec3(1e-4)))));
        vec2 c=abs(fract(u/.17)-.5),w=fwidth(u/.17);
        float lijn=max(smoothstep(.47-w.x,.47+w.x,c.x),smoothstep(.47-w.y,.47+w.y,c.y))*clamp(1.4-max(w.x,w.y)*2.,0.,1.);
        k=mix(vec3(.010,.016,.040),vec3(.10,.12,.16),lijn*.6);glans=1.;
      } else if(s==${BAK})k=vec3(.055,.057,.062)*(.8+.4*r.r);
      else if(s==${GROEN}){N=normalize(N+(r2-.5)*1.5);k=mix(vec3(.030,.060,.016),vec3(.085,.135,.035),r2.g);}
      else if(s==${BLOEM}){N=normalize(N+(r2-.5));k=mix(vec3(.62,.10,.22),vec3(.75,.62,.60),step(.5,r.b));}
      else if(s==${LAMP}){k=vec3(.55,.52,.44);extra=vec3(3.4,2.4,1.2)*nacht;}
      else {k=vec3(.02);glans=.2;}
      vec4 l1,l2;
      plek(vP,l1,l2);
      vec3 c=k*(EZ*max(dot(N,uZon),0.)*zonlicht(vP,normalize(vN))+omgevingp(N,l1,l2))*PI1+extra;
      if(glans>0.){
        vec3 R=reflect(-V,N);
        c+=glans*lin(lucht(vec3(R.x,abs(R.y),R.z),2.))*(.04+.75*pow(1.-max(dot(N,V),0.),5.));
      }
      o=vec4(klaar(c,vP),1.);
    }
  `;

/** ramen (64 en hoger) hebben de kleur van hun kozijn; een raam zonder eigen kleur is een plaatje en blijft zo */
const isKozijn = (laag, [r, g, b]) => laag > 63 && laag !== 71 && laag < 184 && !(r === 128 && g === 128 && b > 120);

/** het bord: een huisje, en van wie het is; wie = { naam, kleur }, of niets als het van jou is */
function plaat(wie) {
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = 384;
  c.height = 256;
  x.fillStyle = wie?.kleur || '#0b5a3c';
  x.fillRect(0, 0, 384, 256);
  // op geel en oranje is wit niet te lezen
  x.strokeStyle = x.fillStyle = ['#e8b400', '#ea7014'].includes(wie?.kleur) ? '#101418' : '#fff';
  x.lineWidth = 7;
  x.strokeRect(13, 13, 358, 230);
  x.lineWidth = 13;
  x.lineJoin = x.lineCap = 'round';
  x.beginPath();
  x.moveTo(132, 98);
  x.lineTo(192, 46);
  x.lineTo(252, 98);
  x.moveTo(150, 88);
  x.lineTo(150, 142);
  x.lineTo(234, 142);
  x.lineTo(234, 88);
  x.stroke();
  x.fillRect(182, 108, 20, 34);
  x.font = '700 52px sans-serif';
  x.textAlign = 'center';
  x.fillText(wie ? t('Van {0}', wie.roepnaam || t(wie.naam)) : t('Van jou'), 192, 214, 320);
  const p = new T.CanvasTexture(c);
  p.colorSpace = T.NoColorSpace;
  return p;
}

export class Pandbeeld {
  constructor(M) {
    this.M = M;
    this.delen = {}; // per pand: welke hoekpunten van welk blok bij de muur, het dak en de kozijnen horen
    this.los = {}; // per pand wat er los bij staat
    this.vorig = '';
    this.borden = {}; // per eigenaar
    this.anderen = {};
    bijTaal(() => {
      for (const b of Object.values(this.borden)) b.dispose();
      this.borden = {};
      for (const [id, g] of Object.entries(this.los)) g.mat.uniforms.tBord.value = this.bord(this.eigenaar(id));
    });
  }
  eigenaar(id) {
    return this.staat[id] ? this.ik : this.anderen[id];
  }
  bijBord(x, z) {
    for (const id in this.los) {
      const [a, b] = uitPand(id, PANDEN[id].bord);
      if ((x - a) ** 2 + (z - b) ** 2 < 36) {
        const p = this.eigenaar(id);
        return p ? t('Van {0}', p.roepnaam || t(p.naam)) : t('Van jou');
      }
    }
    return '';
  }
  bord(wie) {
    return (this.borden[wie ? wie.kleur + '|' + (wie.roepnaam || wie.naam) : ''] ||= plaat(wie));
  }
  blokken(id) {
    const { W } = this.M,
      m = uitPand(id, [breedte(id) / 2, PANDEN[id].diep / 2]);
    return W.blokken.filter(
      ({ userData: { bron, c } }) => bron && Math.abs(c.x - m[0]) < 75 && Math.abs(c.z - m[1]) < 75,
    );
  }
  /** loop door de driehoeken van dit pand: doe(blok, hoekpunten, laag, plekken) */
  loop(id, doe) {
    for (const o of this.blokken(id)) {
      const { bron: b, c } = o.userData,
        P = new Int16Array(b.p),
        K = new Uint8Array(b.k),
        I = b.breed ? new Uint32Array(b.i) : new Uint16Array(b.i);
      for (let i = 0; i < I.length; i += 3) {
        const h = [I[i], I[i + 1], I[i + 2]],
          mx = (P[h[0] * 4] + P[h[1] * 4] + P[h[2] * 4]) / 300 + c.x,
          mz = (P[h[0] * 4 + 2] + P[h[1] * 4 + 2] + P[h[2] * 4 + 2]) / 300 + c.z;
        if (!bij(id, mx, mz)) continue;
        doe(
          o,
          h,
          K[h[0] * 4 + 3],
          h.map((j) => [P[j * 4] / 100 + c.x, P[j * 4 + 1] / 100, P[j * 4 + 2] / 100 + c.z]),
          K.subarray(h[0] * 4, h[0] * 4 + 3),
        );
      }
    }
  }
  /** staan alle blokken er, dan een keer uitzoeken wat waar bij hoort */
  zoek(id) {
    if (this.delen[id]) return this.delen[id];
    const uit = new Map(),
      { dak, luik } = PANDEN[id],
      vlakken = [];
    this.loop(id, (o, h, laag, q, tint) => {
      const hoog = Math.max(...q.map((p) => p[1]));
      if (hoog < 0.35) return;
      const [a, b, c] = q,
        u = b.map((v, i) => v - a[i]),
        v = c.map((w, i) => w - a[i]),
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        lang = Math.hypot(...n) || 1,
        plat = Math.abs(n[1]) / lang;
      let wat = null;
      // een luifel voor de gevel is ook stuc, maar blijft zoals hij is
      if (laag <= STUC) wat = q.every(([x, , z]) => inPand(id, x, z)[1] < -0.2) ? null : 'gevel';
      // de plint is ook verf, maar blijft zoals hij is
      else if (laag === VERFLAAG) wat = hoog > 0.95 && plat < 0.9 ? 'kozijn' : null;
      else if (isKozijn(laag, tint) || (laag === luik && tint[1] < 30 && hoog < 3.2)) wat = 'kozijn';
      else if (dak === 'plat' ? laag === 14 && plat > 0.9 && hoog > 5 : laag > 10 && laag < 14) wat = 'dak';
      if (laag > 10 && laag < 16) vlakken.push({ q, n: n.map((e) => (e / lang) * Math.sign(n[1] || 1)) });
      if (!wat) return;
      if (!uit.has(o)) uit.set(o, { gevel: new Set(), dak: new Set(), kozijn: new Set() });
      for (const j of h) uit.get(o)[wat].add(j);
    });
    if (!uit.size) return null;
    return (this.delen[id] = { uit, vlakken });
  }
  /** hoogte en helling van het dak boven een plek; geeft [y, normaal] of niets */
  dakOp(id, plek) {
    const [x, z] = uitPand(id, plek);
    let beste = null;
    for (const { q, n } of this.zoek(id)?.vlakken || []) {
      if (n[1] < 0.2) continue;
      const [a, b, c] = q,
        d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
      if (Math.abs(d) < 1e-6) continue;
      const s = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / d,
        r = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / d;
      if (s < -0.01 || r < -0.01 || s + r > 1.01) continue;
      const y = a[1] + s * (b[1] - a[1]) + r * (c[1] - a[1]);
      if (!beste || y > beste[0]) beste = [y, n];
    }
    return beste;
  }
  /** staat = { id: { gevel, dak, kozijn, zon, tuin } } voor elk pand dat van jou is; anderen = { id: { naam, kleur, saldo } } */
  zet(staat, anderen = this.anderen, ik = this.ik) {
    this.ik = ik;
    this.staat = staat;
    this.anderen = anderen;
    this.vorig = null;
  }
  /** elk beeld: kijk of er iets veranderd is, of een blok nu pas binnen is */
  bij(oog) {
    for (const [id, g] of Object.entries(this.los)) {
      const [x, z] = PANDEN[id].a;
      g.o.visible = Math.hypot(oog.x - x, oog.z - z, oog.y) < VER;
    }
    if (!this.staat || (this.nr = (this.nr || 0) + 1) % 20) return;
    // van een ander zie je het bord en wat hij verbouwde
    const andermans = Object.entries(this.anderen).map(([id, p]) => [id, p.saldo?.verbouwd?.[id] || {}]);
    this.alle = { ...Object.fromEntries(andermans), ...this.staat };
    const er = Object.keys(this.alle).filter((id) => PANDEN[id] && this.zoek(id)),
      nu = JSON.stringify([er, this.alle, er.map((id) => !this.staat[id] && this.anderen[id].naam)]);
    if (nu === this.vorig) return;
    this.vorig = nu;
    this.verf(er);
    for (const id of Object.keys(this.los)) this.weg(id);
    for (const b of Object.values(this.borden)) b.dispose();
    this.borden = {};
    for (const id of er) this.bouw(id);
    this.M.laatst[0] = 1e9;
    this.M.schp = null;
  }
  dingen() {
    return [];
  }
  /** de kleuren van alle gekochte panden opnieuw over de oude heen */
  verf(er) {
    const nieuw = new Map(),
      van = (o) => {
        if (!nieuw.has(o)) nieuw.set(o, new Uint8Array(o.userData.bron.k).slice());
        return nieuw.get(o);
      };
    for (const id of er)
      for (const [o, deel] of this.delen[id].uit) {
        const w = this.alle[id];
        if (MUUR[w.gevel]) for (const j of deel.gevel) van(o).set([...MUUR[w.gevel], STUC], j * 4);
        if (DAKPAN[w.dak]) {
          const [laag, ...kleur] = DAKPAN[w.dak];
          for (const j of deel.dak) van(o).set([...kleur, laag], j * 4);
        }
        if (HOUT[w.kozijn]) for (const j of deel.kozijn) van(o).set(HOUT[w.kozijn], j * 4);
      }
    // wat weer gewoon is, krijgt zijn oude kleur terug
    for (const o of this.geverfd || []) if (!nieuw.has(o)) van(o);
    for (const [o, k] of nieuw) {
      const a = o.geometry.attributes.a_k;
      a.array = o.userData.verf = k;
      a.needsUpdate = true;
    }
    this.geverfd = [...nieuw.keys()].filter((o) => er.some((id) => this.delen[id].uit.has(o)));
  }
  weg(id) {
    const { M } = this,
      { o, s } = this.los[id];
    M.sc.remove(o);
    if (s) M.sch.remove(s);
    o.geometry.dispose();
    o.material.dispose();
    delete this.los[id];
  }
  bouw(id) {
    const { M } = this,
      v = new Vorm(),
      w = this.alle[id],
      p = PANDEN[id],
      kijk = naarHuis(id),
      // langs = van links naar rechts, in = naar het huis toe
      langs = [Math.cos(kijk), 0, -Math.sin(kijk)],
      in_ = [-Math.sin(kijk), 0, -Math.cos(kijk)],
      op = (x, y, z) => [x, y + (M.ophoging?.(x, z, 0) || 0), z],
      keer = (a, m) => a.map((q) => q * m),
      [bx, bz] = uitPand(id, p.bord),
      bord = op(bx, 1.32, bz);
    // het bord staat op twee palen, met de tekst naar de straat
    for (const s of [-1, 1]) {
      const c = bord.map((q, i) => q + langs[i] * s * 0.56 + in_[i] * 0.05);
      v.blok([c[0], c[1] - 0.42, c[2]], keer(langs, 0.035), [0, 0.92, 0], keer(in_, 0.035), PALEN);
    }
    v.blok(
      bord.map((q, i) => q + in_[i] * 0.005),
      keer(langs, 0.62),
      [0, 0.42, 0],
      keer(in_, 0.012),
      RAND,
    );
    {
      const n = in_.map((q) => -q),
        hoek = (a, b) => bord.map((q, i) => q + langs[i] * a + (i === 1 ? b : 0) + n[i] * 0.012);
      v.vlak([hoek(-0.6, -0.4), hoek(0.6, -0.4), hoek(0.6, 0.4), hoek(-0.6, 0.4)], n, BORD);
    }
    if (w.tuin)
      for (const [i, plek] of p.tuin.entries()) {
        const [x, z] = uitPand(id, plek),
          c = op(x, 0, z);
        v.blok([c[0], c[1] + 0.24, c[2]], keer(langs, 0.3), [0, 0.24, 0], keer(in_, 0.3), BAK);
        this.bol(v, [c[0], c[1] + 0.78, c[2]], 0.38, GROEN);
        for (let q = 0; q < 14; q++) {
          const a = q * 2.4,
            r = 0.3 * Math.sqrt(((q * 7) % 14) / 14 + 0.1);
          this.bol(v, [c[0] + Math.cos(a) * 0.27, c[1] + 0.5 + r * 0.1, c[2] + Math.sin(a) * 0.27], 0.06, BLOEM, 4);
        }
        // een lamp aan de muur erboven
        const [lx, lz] = uitPand(id, [plek[0] + (i ? 0.35 : -0.05), 0]),
          l = op(lx, 2.05, lz).map((q, k) => q - in_[k] * 0.09);
        v.blok(l, keer(langs, 0.06), [0, 0.15, 0], keer(in_, 0.06), ZWART);
        v.blok([l[0], l[1] - 0.17, l[2]], keer(langs, 0.05), [0, 0.03, 0], keer(in_, 0.05), LAMP);
      }
    if (w.zon) this.panelen(v, id, langs, in_);
    const g = v.klaar(),
      mat = new T.RawShaderMaterial({
        name: 'Eigen pand',
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        uniforms: {
          ...M.U,
          tBord: { value: this.bord(this.eigenaar(id)) },
          uBord: { value: new T.Vector4(...bord, 0) },
          uKant: { value: new T.Vector3(...langs) },
        },
        vertexShader: vert,
        fragmentShader: frag,
      }),
      o = new T.Mesh(g, mat);
    o.matrixAutoUpdate = false;
    M.sc.add(o);
    const n = M.sch?.children.length;
    schaduwvorm(M, g, o.matrix);
    this.los[id] = { o, mat, s: M.sch?.children[n] };
  }
  bol(v, c, r, k, n = 9) {
    const q = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n; j++) {
        const a = (i / n) * Math.PI,
          b = (j / n) * 2 * Math.PI,
          e = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
        q.push(
          v.punt(
            c.map((m, s) => m + e[s] * r),
            e,
            k,
          ),
        );
      }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const a = i * (n + 1) + j;
        v.I.push(q[a], q[a + 1], q[a + n + 2], q[a], q[a + n + 2], q[a + n + 1]);
      }
  }
  /** zonnepanelen in rijen langs de goot, of schuin op een plat dak; wat naast het dakvlak valt komt er niet */
  panelen(v, id, langs, in_) {
    const maal = (a, m) => a.map((q) => q * m);
    for (const [l, d, n, rijen] of PANDEN[id].zon) {
      const dak = this.dakOp(id, [l, d]);
      if (!dak) continue;
      const [y0, h] = dak,
        [x0, z0] = uitPand(id, [l, d]),
        plat = h[1] > 0.97,
        m = Math.hypot(h[0], h[2]) || 1,
        u = plat ? langs : [h[2] / m, 0, -h[0] / m],
        op = plat ? in_ : [h[1] * u[2] - h[2] * u[1], h[2] * u[0] - h[0] * u[2], h[0] * u[1] - h[1] * u[0]],
        // op een plat dak staan ze 15 graden schuin
        lig = plat ? [in_[0] * 0.966, 0.259, in_[2] * 0.966] : op,
        boven = plat ? [-in_[0] * 0.259, 0.966, -in_[2] * 0.259] : h;
      for (let r = 0; r < rijen; r++)
        for (let i = 0; i < n; i++) {
          const a = (i - (n - 1) / 2) * 1.06,
            b = r * (plat ? 2.3 : 1.7),
            p = [x0, y0, z0].map((q, k) => q + u[k] * a + op[k] * b),
            hier = [-0.8, 0.8].map((s) => {
              const e = p.map((q, k) => q + op[k] * s);
              return Math.abs((this.dakOp(id, inPand(id, e[0], e[2]))?.[0] ?? 99) - e[1]) < 0.12;
            });
          if (!hier[0] || !hier[1]) continue;
          const c = p.map((q, k) => q + boven[k] * (plat ? 0.32 : 0.09)),
            hoek = (e, g) => c.map((q, k) => q + u[k] * e + lig[k] * g + boven[k] * 0.024);
          v.blok(c, maal(u, 0.51), maal(lig, 0.82), maal(boven, 0.02), RAND);
          v.vlak([hoek(-0.48, -0.79), hoek(0.48, -0.79), hoek(0.48, 0.79), hoek(-0.48, 0.79)], boven, GLAS);
        }
    }
  }
  /** sta je bij een pand van jou? */
  hier(x, z) {
    return Object.keys(this.staat || {}).find((id) => {
      const [l, d] = inPand(id, x, z);
      return l > -8 && l < breedte(id) + 8 && d > -14 && d < 4;
    });
  }
}
