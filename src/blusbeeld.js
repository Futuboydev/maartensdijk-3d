// Een brand in het dorp in beeld: het ding dat brandt en zwart wordt, vlammen, een rookpluim die je van ver ziet, de slang van de
// wagen naar je hand, het water en de stoom, en de gloed van vuur en zwaailicht. Wat er gebeurt weet blus.js.
import * as T from 'three';
import { blusding, KLEUR, straalpijp } from './blusding.js';
import { KOP, LICHT } from './glsl.js';
import { alsModel } from './valscherm.js';
import { stofNr, Voertuig } from './voertuig.js';

const VELLEN = 760, // zoveel vlakjes tegelijk
  VLAMMEN = 4, // per stuk dat brandt
  RINGEN = 60, // van de slang
  ZIJDEN = 9,
  DIK = 0.034,
  BEWEEGT = 19, // nummer voor wat snel verandert, zie beeld.js
  VER = 2400, // zo ver zie je de rook
  // wat er op een vlakje staat
  WATER = 0,
  STOOM = 1,
  ROOK = 2,
  VLAM = 3,
  GLOED = 4,
  BLAUW = 5,
  ROET = 6;

const vert =
    KOP +
    `
      in vec3 position;
      in vec4 a_v;
      in float a_z;
      uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
      out vec4 vU;
      out vec3 vP;
      flat out float vZ;
      void main(){
        vU=a_v;vZ=a_z;
        vec4 w=modelMatrix*vec4(position,1.);
        vP=w.xyz;
        gl_Position=projectionMatrix*(viewMatrix*w);
      }
    `,
  frag =
    KOP +
    LICHT +
    `
      in vec4 vU;
      in vec3 vP;
      flat in float vZ;
      uniform float uKlok;
      out vec4 o;
      void main(){
        float r=length(vU.xy),k=vU.w,dag=clamp(uDaglicht.x,0.,1.);
        vec3 boven=(EZ*.42+omgeving(vec3(0.,1.,0.)))*PI1;
        if(vU.z<.5){
          float a=smoothstep(1.,.2,abs(vU.x))*smoothstep(1.,.4,abs(vU.y))*.55*k;
          if(a<.004)discard;
          o=vec4(horizon(afwerking(vec3(.62,.70,.78)*boven*1.5),vP)*a,a);
        } else if(vU.z<2.5){
          float q=texture(tRuis,vU.xy*.17+vZ*3.7+uKlok*.013).r,q2=texture(tRuis,vU.xy*.41-vZ*1.9-uKlok*.02).r;
          float a=smoothstep(1.,.15,r+(q-.5)*1.1+(q2-.5)*.5)*smoothstep(1.,.72,r)*k;
          if(a<.004)discard;
          // bol: de bovenkant vangt licht
          float l=.62+.38*(vU.y*.6+q-.2);
          vec3 c=vU.z<1.5?vec3(.80):vec3(.075,.070,.066);
          o=vec4(horizon(afwerking(c*boven*l*1.4),vP)*a,a);
        } else if(vU.z<3.5){
          // een vlam: likt omhoog, van geel onderin naar diep oranje
          float t=uKlok,h=vU.y*.5+.5,x=vU.x;
          vec2 q=vec2(x*.30+vZ*.37,h*.34-t*.46-vZ*.11);
          float a=texture(tRuis,q).r,b=texture(tRuis,q*2.3+vec2(a*.12,-t*.27)).r;
          x+=(a-.5)*.9*h;
          float hoog=.40+.75*k,breed=(1.-pow(clamp(h/hoog,0.,1.),1.5))*(.55+.45*k);
          float s=(a*.62+b*.5-.52)*1.8+breed-abs(x)*1.02-h*.22;
          float w=smoothstep(.10,.55,s)*smoothstep(0.,.10,h)*smoothstep(1.,.80,abs(vU.x))*smoothstep(1.,.80,h);
          if(w<.004)discard;
          vec3 c=mix(vec3(.85,.05,.002),vec3(2.7,.62,.02),smoothstep(.15,.75,s));
          c=mix(c,vec3(4.4,2.4,.45),smoothstep(.75,1.35,s));
          // overdag moet een vlam het van de zon winnen
          o=vec4(horizon(afwerking(c*mix(.42,.6,dag)),vP)*w,w*mix(.75,.9,dag));
        } else if(vU.z<5.5){
          // gloed: alleen licht erbij, overdag bijna niets
          float a=pow(max(0.,1.-r),2.2)*k*mix(1.,.22,dag);
          if(a<.004)discard;
          o=vec4((vU.z<4.5?vec3(1.,.42,.10):vec3(.10,.34,1.))*a,0.);
        } else {
          float q=texture(tRuis,vP.xz*.31).r*.6+texture(tRuis,vP.xz*1.3).r*.4;
          float a=smoothstep(1.,.45,r+(q-.5)*.9)*k*.86;
          if(a<.004)discard;
          o=vec4(horizon(afwerking(vec3(.012,.011,.010)*boven),vP)*a,a);
        }
      }
    `;

const A = new T.Vector3(),
  B = new T.Vector3(),
  C = new T.Vector3(),
  OP = new T.Vector3(0, 1, 0);
const naarOog = (oog, m) => C.set(oog.x - m[0], oog.y - m[1], oog.z - m[2]).normalize();

export class Blusbeeld {
  /** W = Blus, S = de speler, wagen() = de brandweerwagen of niets */
  constructor(M, W, S, wagen) {
    Object.assign(this, { M, W, S, wagen });
    this.wolken = [];
    this.rook = this.klok = 0;
    const net = new T.BufferGeometry(),
      I = [];
    for (let i = 0; i < VELLEN; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    for (const [naam, n] of [
      ['position', 3],
      ['a_v', 4],
      ['a_z', 1],
    ])
      net.setAttribute(naam, new T.BufferAttribute(new Float32Array(VELLEN * 4 * n), n).setUsage(T.DynamicDrawUsage));
    net.setIndex(I);
    net.setDrawRange(0, 0);
    this.uKlok = { value: 0 };
    this.vel = new T.Mesh(
      net,
      new T.RawShaderMaterial({
        name: 'Vuur, rook en bluswater',
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: { ...M.U, uKlok: this.uKlok },
        transparent: true,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneFactor,
      }),
    );
    this.vel.frustumCulled = false;
    this.vel.renderOrder = 13;
    this.vel.visible = false;
    M.sc.add(this.vel);
    // de slang en de straalpijp
    const H = (this.H = new Voertuig(M, { delen: {} }, BEWEEGT)),
      buis = new T.TubeGeometry(new T.LineCurve3(new T.Vector3(), OP.clone()), RINGEN, 1, ZIJDEN - 1, false);
    this.vorm = H.model.delen.slang = alsModel(buis, 'dons', 0.85);
    H.model.delen.pijp = straalpijp();
    H.deel('slang', null, { schaduw: false }).frustumCulled = false;
    this.pijp = H.deel('pijp', null, { schaduw: false });
    this.pijp.matrixAutoUpdate = false;
    this.pijp.frustumCulled = false;
    H.g.visible = false;
    M.voertuigen.add(H.g);
    M.leven.push(this);
  }
  /** er is een nieuwe brand, of hij is weg */
  zet() {
    const { M, W } = this;
    if (this.D) {
      this.D.g.removeFromParent();
      this.D.sch.removeFromParent();
      this.D = null;
      M.schp = null;
    }
    this.wolken = [];
    this.vel.geometry.setDrawRange(0, 0);
    this.vel.visible = !!W.plek;
    if (!W.plek) return;
    const { x, z, kijk, soort } = W.plek,
      D = (this.D = new Voertuig(M, blusding(soort), 0));
    this.grond = M.ophoging?.(x, z) || 0;
    for (const naam of ['hout', 'dons', 'bruin']) {
      const v = D.U.uMa.value[stofNr(naam)];
      v.set(...KLEUR[naam], v.w);
    }
    this.kleur = D.U.uMa.value.map((v) => v.clone());
    D.U.uLak.value.set(...KLEUR.lak);
    D.U.uLak2.value.set(...KLEUR.lak2);
    D.U.uLamp.value.set(0, 0, 0, 0);
    this.lak = [D.U.uLak.value.clone(), D.U.uLak2.value.clone()];
    D.deel('romp');
    M.voertuigen.add(D.g);
    M.sch?.add(D.sch);
    D.zet(new T.Vector3(x, this.grond, z), new T.Quaternion().setFromAxisAngle(OP, kijk));
    M.schp = null;
    this.midden = [x, this.grond, z];
    this.vel.position.set(x, this.grond, z);
    this.vel.updateMatrixWorld(true);
  }
  /** plek in de wereld, gemeten vanaf de brand */
  bijBrand(x, y, z) {
    const [a, b, c] = this.midden;
    return [x - a, y - b, z - c];
  }
  stoom(x, y, z) {
    const r = () => Math.random() - 0.5;
    this.wolk(STOOM, this.bijBrand(x, y, z), [r() * 0.8, 1 + Math.random(), r() * 0.8], 1.8, 0.34, 0.25, 0.7);
  }
  wolk(soort, p, v, duur, sterk, m, groei) {
    if (this.wolken.length < 300) this.wolken.push({ soort, p, v, duur, sterk, m, groei, t: 0, z: Math.random() });
  }
  tik(dt) {
    const { W, D } = this;
    if (!W.plek || !D) return;
    this.klok = this.uKlok.value = (this.klok + dt) % 600;
    // alles wordt zwarter naarmate het langer brandt
    const f = 1 - 0.93 * Math.sqrt(W.roet);
    D.U.uMa.value.forEach((v, i) => {
      const k = this.kleur[i];
      v.set(k.x * f, k.y * f, k.z * f, k.w + (0.95 - k.w) * W.roet);
    });
    D.U.uLak.value.copy(this.lak[0]).multiplyScalar(f);
    D.U.uLak2.value.copy(this.lak[1]).multiplyScalar(f);
    // rook: hoe meer er brandt, hoe dikker. Na het blussen dampt het nog even na
    const s = Math.sin(W.plek.kijk),
      c = Math.cos(W.plek.kijk);
    this.rook += dt * (W.branden ? 5 + 9 * W.kracht : 1.2);
    for (; this.rook > 1; this.rook--) {
      const v = W.vuur[Math.floor(Math.random() * W.vuur.length)],
        r = () => Math.random() - 0.5,
        [x, z] = [v.x + r() * 0.5, v.z + r() * 0.5],
        p = [x * c - z * s, v.y + 0.6, -x * s - z * c];
      if (v.k > 0)
        this.wolk(ROOK, p, [r() * 0.5, 2.9 + Math.random() * 1.4, r() * 0.5], 19, 0.24 + 0.4 * v.k, 0.45, 0.42);
      else this.wolk(STOOM, p, [r() * 0.3, 0.9, r() * 0.3], 4, 0.13, 0.3, 0.35);
    }
    // de wind neemt de pluim mee, boven meer dan onder
    for (const q of this.wolken) {
      q.t += dt;
      const wind = Math.min(1, q.p[1] / 14) * 1.7;
      q.p[0] += (q.v[0] + wind) * dt;
      q.p[1] += q.v[1] * dt;
      q.p[2] += (q.v[2] + wind * 0.45) * dt;
      q.m += dt * q.groei;
    }
    this.wolken = this.wolken.filter((q) => q.t < q.duur);
  }
  vul(oog) {
    const { W, M } = this,
      { position: P, a_v: V, a_z: Z } = this.vel.geometry.attributes,
      p = P.array,
      v = V.array,
      z = Z.array,
      { kijk } = W.plek,
      s = Math.sin(kijk),
      c = Math.cos(kijk);
    let n = 0;
    // midden, halve as opzij, halve as omhoog
    const vlak = (m, u, h, soort, sterk, zaad = 0) => {
        if (n >= VELLEN) return;
        for (let q = 0; q < 4; q++) {
          const i = q === 1 || q === 2 ? 1 : -1,
            j = q > 1 ? 1 : -1,
            o = n * 4 + q;
          p[o * 3] = m[0] + u.x * i + h.x * j;
          p[o * 3 + 1] = m[1] + u.y * i + h.y * j;
          p[o * 3 + 2] = m[2] + u.z * i + h.z * j;
          v[o * 4] = i;
          v[o * 4 + 1] = j;
          v[o * 4 + 2] = soort;
          v[o * 4 + 3] = sterk;
          z[o] = zaad;
        }
        n++;
      },
      bol = (m, maat, soort, sterk, zaad) => {
        naarOog(oog, m);
        A.crossVectors(OP, C).normalize().multiplyScalar(maat);
        B.crossVectors(C, A).normalize().multiplyScalar(maat);
        vlak(m, A, B, soort, sterk, zaad);
      },
      plat = (m, maat, soort, sterk) => vlak(m, A.set(maat, 0, 0), B.set(0, 0, maat), soort, sterk);
    const { kracht } = W,
      [b, d] = W.ding.maat,
      flakker = 0.85 + 0.15 * Math.sin(this.klok * 11) * Math.sin(this.klok * 7.3);
    plat([0, 0.035, 0], Math.max(b, d) * 1.75, ROET, Math.min(1, W.roet * 2.4));
    if (kracht > 0.02) plat([0, 0.05, 0], 9, GLOED, 0.75 * kracht * flakker);
    // de verste eerst: rook en stoom achter het vuur en het water
    const o = this.bijBrand(oog.x, oog.y, oog.z),
      ver = (q) => (q.p[0] - o[0]) ** 2 + (q.p[1] - o[1]) ** 2 + (q.p[2] - o[2]) ** 2;
    oog = { x: o[0], y: o[1], z: o[2] };
    for (const q of this.wolken.sort((q, r) => ver(r) - ver(q)))
      bol(q.p, q.m, q.soort, q.sterk * Math.min(1, q.t * 2.5) * (1 - q.t / q.duur), q.z);
    // vlammen staan rechtop en draaien met je mee
    const vlammen = [];
    W.vuur.forEach((f, i) => {
      if (f.k <= 0) return;
      for (let j = 0; j < VLAMMEN; j++) {
        const h = i * 7 + j * 3,
          x = f.x + Math.sin(h * 1.7) * 0.36 * f.m,
          w = f.z + Math.cos(h * 2.3) * 0.3 * f.m,
          hoog = f.m * (0.95 + 0.35 * Math.sin(h)) * (0.45 + 0.75 * f.k);
        vlammen.push([[x * c - w * s, f.y - 0.42 + hoog, -x * s - w * c], hoog, 0.5 * f.m * (0.6 + 0.4 * f.k), f.k, h]);
      }
    });
    const af = ([m]) => (m[0] - oog.x) ** 2 + (m[2] - oog.z) ** 2;
    for (const [m, hoog, breed, k, h] of vlammen.sort((q, r) => af(r) - af(q))) {
      A.set(oog.z - m[2], 0, -(oog.x - m[0]))
        .normalize()
        .multiplyScalar(breed);
      vlak(m, A, B.set(0, hoog, 0), VLAM, k, h);
    }
    if (kracht > 0.02) bol([0, W.ding.maat[2] * 0.7, 0], 4.5, GLOED, 0.4 * kracht * flakker);
    // het zwaailicht straalt van de lampen af
    const w = this.wagen(),
      wat = w?.g.visible ? w.U.uFlits.value : 0;
    if (wat)
      for (const [x, y, hoogte] of w.model.lampen) {
        if (y > 0 !== (wat === 1)) continue;
        A.set(-y, hoogte, -x).applyMatrix4(w.kast.matrixWorld);
        bol(this.bijBrand(A.x, A.y, A.z), 1.5, BLAUW, 0.8);
      }
    for (const q of W.spat)
      for (let i = 0; i < 2; i++) {
        const m = this.bijBrand(...q),
          r = () => Math.random() - 0.5;
        bol(
          [m[0] + r() * 0.2, m[1] + Math.random() * 0.15, m[2] + r() * 0.2],
          0.04 + Math.random() * 0.07,
          STOOM,
          0.45,
        );
      }
    const { S } = this;
    for (const q of W.druppels) {
      const m = this.bijBrand(...q.p),
        weg = Math.hypot(q.p[0] - S.x, q.p[2] - S.z);
      naarOog(oog, m);
      B.set(...q.v).multiplyScalar(0.022);
      A.copy(B)
        .cross(C)
        .normalize()
        .multiplyScalar(0.018 + 0.0022 * weg);
      vlak(m, A, B, WATER, 1);
    }
    P.needsUpdate = V.needsUpdate = Z.needsUpdate = true;
    this.vel.geometry.setDrawRange(0, n * 6);
    M.brandlicht = kracht;
  }
  /** de slang van de pomp achter op de wagen over de grond naar je hand */
  leg(eind, richting) {
    const w = this.wagen(),
      [px, py, pz] = w.model.pomp,
      a = new T.Vector3(-py, pz, -px).applyMatrix4(w.kast.matrixWorld),
      uit = new T.Vector3(0, 0, 1).applyQuaternion(w.g.quaternion),
      grond = this.grond + DIK + 0.01,
      e = new T.Vector3(...eind),
      r = new T.Vector3(...richting).setY(0).normalize(),
      laag = (p, y = grond) => p.setY(y),
      A2 = laag(a.clone().addScaledVector(uit, 1.1)),
      E2 = laag(e.clone().addScaledVector(r, -1.5)),
      lang = A2.distanceTo(E2),
      dwars = new T.Vector3(A2.z - E2.z, 0, E2.x - A2.x).divideScalar(lang + 1e-6),
      slinger = Math.min(0.9, lang * 0.07),
      tussen = [0.2, 0.4, 0.6, 0.8].map((t, i) =>
        laag(A2.clone().lerp(E2, t)).addScaledVector(dwars, [0.8, -0.6, 0.7, -0.4][i] * slinger),
      ),
      L = new T.CatmullRomCurve3(
        [
          a,
          a
            .clone()
            .addScaledVector(uit, 0.35)
            .setY(a.y - 0.06),
          laag(a.clone().addScaledVector(uit, 0.8), grond + 0.12),
          A2,
          ...tussen,
          E2,
          laag(e.clone().addScaledVector(r, -0.95), grond + 0.25),
          e
            .clone()
            .addScaledVector(r, -0.42)
            .setY(e.y - (e.y - grond) * 0.4),
          e,
        ],
        false,
        'centripetal',
      ).getSpacedPoints(RINGEN),
      { a_p: P, a_n: N } = this.vorm.attributes,
      o = this.H.g.position,
      t = new T.Vector3(),
      u = new T.Vector3(0.3, 1, 0.1),
      v = new T.Vector3(),
      n = new T.Vector3();
    for (let i = 0; i <= RINGEN; i++) {
      t.subVectors(L[Math.min(RINGEN, i + 1)], L[Math.max(0, i - 1)]).normalize();
      u.addScaledVector(t, -u.dot(t)).normalize();
      v.crossVectors(t, u);
      for (let j = 0; j < ZIJDEN; j++) {
        const h = (j / (ZIJDEN - 1)) * 2 * Math.PI,
          q = i * ZIJDEN + j;
        n.copy(u).multiplyScalar(Math.cos(h)).addScaledVector(v, Math.sin(h));
        P.setXYZ(
          q,
          (L[i].x + n.x * DIK - o.x) * 4000,
          (L[i].y + n.y * DIK - o.y) * 4000,
          (L[i].z + n.z * DIK - o.z) * 4000,
        );
        N.setXYZ(q, n.x, n.y, n.z);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
  // ---- wat de motor van alles wat beweegt wil weten ----
  bij(oog) {
    const { W, S, H } = this;
    if (!W.plek || !this.D) {
      H.g.visible = false;
      return;
    }
    const d = Math.hypot(oog.x - W.plek.x, oog.z - W.plek.z);
    this.vel.visible = d < VER;
    this.D.g.visible = d < 420;
    if (this.vel.visible) this.vul(oog);
    H.g.visible = W.slang && !!this.wagen();
    if (!H.g.visible) return;
    const { p, v } = W.straalpijp(S);
    H.g.position.set(...this.midden);
    C.set(...v)
      .normalize()
      .negate();
    A.crossVectors(OP, C).normalize();
    B.crossVectors(C, A);
    // de punt van de pijp zit 34 cm voor de hand
    const m = p.map((q, i) => q - v[i] * 0.34),
      k = m.map((q, i) => q - this.midden[i]);
    this.pijp.matrix.makeBasis(A, B, C).setPosition(...k);
    this.leg(
      m.map((q, i) => q - v[i] * 0.2),
      v,
    );
    H.g.updateMatrixWorld(true);
  }
  raak(x, z) {
    return this.W.plek && this.W.raak(x, z) ? this : null;
  }
}
