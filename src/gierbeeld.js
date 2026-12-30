// Wat de giertank achterlaat en waar hij gevuld wordt, in beeld: de donkere sleuven in het gras, en bij de mestsilo een standpijp
// met een zuigslang die van zijn haak naar de tank gaat. Waar er mest zit en of er gevuld wordt, weet gierland.js.
import * as T from 'three';
import { KOP, LAND, LICHT, VLAKTE } from './glsl.js';
import { HALM } from './landbeeld.js';
import { JAAR } from './seizoen.js';
import { alsModel } from './valscherm.js';
import { Voertuig } from './voertuig.js';

const STUKJES = 1400, // meer dan er op het hele perceel passen, dan is het oudste stuk allang weer dicht
  STAP = 0.5, // meter per stukje
  SLEUF = 0.02, // halve breedte: een sleuf is hooguit 5 centimeter breed
  RINGEN = 64, // van de slang
  ZIJDEN = 9,
  DIK = 0.07,
  LANG = 5.4, // zoveel slang ligt er op de grond, de rest hangt aan de standpijp en de tank
  BEWEEGT = 19, // nummer voor wat snel verandert, zie beeld.js
  GROND = 0.05, // het gemaaide gras ligt net boven het weiland, zoals in landbeeld.js
  VER = 170,
  klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  zacht = (t) => t * t * (3 - 2 * t);

const grasVert =
    KOP +
    `
      in vec3 position;
      uniform mat4 projectionMatrix,viewMatrix;
      out vec3 vP;
      void main(){
        vP=position;
        gl_Position=projectionMatrix*(viewMatrix*vec4(position,1.));
      }
    `,
  // het gemaaide gras van het perceel, met dezelfde kleur als het gemaaide deel van het hooiland
  grasFrag =
    KOP +
    LICHT +
    VLAKTE +
    JAAR +
    LAND +
    HALM +
    `
      in vec3 vP;
      out vec4 o;
      void main(){
        float g1=texture(tRuis,vP.xz*.0131).r,g2=texture(tRuis,vP.xz*.057).r,g3=texture(tRuis,vP.xz*.41).r,g4=texture(tRuis,vP.xz*1.7).r,ds=distance(vP,uOog);
        if(inperceel(vP.xz)<.9*g3+.5*g4-.35)discard;
        vec4 t=halmen(vP.xz,ds);
        vec3 a=echtgroen(t.rgb)*vec3(1.22,1.10,.98)*mix(vec3(.80,.84,.80),vec3(1.14,1.16,1.12),g1*.55+g2*.45),N=vec3(0.,1.,0.);
        a=mix(jaargras(a,g1),SNEEUW,sneeuwdek(vP,N,1.));
        float zl=zonlicht(vP,N),ao=textureLod(tAO,kuv(vP.xz),0.).r*1.25*voerao(vP),te=max(dot(normalize(vP-uOog),uZon),0.);
        te*=te;
        vec3 c=a*(EZ*zl*uZon.y+omgeving(N)*ao)*(.45+.65*t.a)+a*vec3(2.5,2.3,1.)*EZ*zl*(.03+te*te*.22)*.35;
        o=vec4(klaar(c*PI1,vP),1.);
      }
    `;

const vert =
    KOP +
    `
      in vec3 position;
      in float aS;
      uniform mat4 viewMatrix,projectionMatrix;
      out vec3 vP;
      out float vS;
      void main(){
        vP=position;
        vS=aS;
        gl_Position=projectionMatrix*(viewMatrix*vec4(position,1.));
      }
    `,
  frag =
    KOP +
    LICHT +
    VLAKTE +
    `
      in vec3 vP;
      in float vS;
      uniform float uSleuf,uZicht;
      out vec4 o;
      // een strook heeft een sleuf per kouter; van ver af blijft het gemiddelde over en flikkert er niets
      float som(float u,float h){
        return floor(u)*2.*h+clamp(fract(u)-.5+h,0.,2.*h);
      }
      void main(){
        float r1=texture(tRuis,vP.xz*.37).r,r2=texture(tRuis,vP.xz*1.9).r,r3=texture(tRuis,vP.xz*7.3).r;
        // de zode trekt hier wat open en daar weer dicht, dus een sleuf is niet overal even breed en niet kaarsrecht
        float h=uSleuf*(.35+.65*smoothstep(.2,.8,r2)),u=vS+.14*(r1-.5),w=max(fwidth(vS),.004),k=(som(u+w*.5,h)-som(u-w*.5,h))/w;
        // en er vallen sprieten overheen
        float a=min(1.,k*(.40+.75*r3))*.9*uZicht*(1.-uJaar.z);
        if(a<.01)discard;
        vec3 N=vec3(0.,1.,0.),c=vec3(.030,.021,.010)*(EZ*zonlicht(vP,N)*uZon.y+omgeving(N))*PI1;
        o=vec4(horizon(afwerking(c),vP)*a,a);
      }
    `;

/** de sleuven: per stukje van een halve meter een strook zo breed als de open kouters, de shader tekent de lijnen */
class Sleuven {
  constructor(M, steek) {
    this.U = { ...M.U, uSleuf: { value: SLEUF / steek }, uZicht: { value: 1 } };
    const g = (this.net = new T.BufferGeometry()),
      I = [],
      kaal = (n, m) => new T.BufferAttribute(new Float32Array(STUKJES * 4 * n), n).setUsage(m);
    for (let i = 0; i < STUKJES; i++) I.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 1, 4 * i + 3, 4 * i + 2);
    g.setIndex(I);
    g.setAttribute('position', kaal(3, T.DynamicDrawUsage));
    g.setAttribute('aS', kaal(1, T.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    this.o = new T.Mesh(
      g,
      new T.RawShaderMaterial({
        name: 'Sleuven met mest',
        glslVersion: T.GLSL3,
        uniforms: this.U,
        vertexShader: vert,
        fragmentShader: frag,
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        // net iets verder naar voren dan het gras van het perceel
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -24,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneFactor,
      }),
    );
    this.o.frustumCulled = false;
    this.o.renderOrder = 10;
    M.sc.add(this.o);
    this.leeg();
  }
  leeg() {
    this.n = this.vol = 0; // het stukje dat nu groeit, en hoeveel er al zijn
    this.nu = null;
    this.net.setDrawRange(0, 0);
  }
  /** van de ene stand van de balk naar de volgende, elk [[x, z] links, [x, z] rechts]; a en b = de open kouters */
  trek(van, tot, a, b, y) {
    const { nu } = this,
      sluit = nu && nu.a === a && nu.b === b && Math.hypot(van[0][0] - nu.eind[0][0], van[0][1] - nu.eind[0][1]) < 0.05,
      weg = (l) => Math.max(...[0, 1].map((k) => Math.hypot(tot[k][0] - l[k][0], tot[k][1] - l[k][1])));
    if (!sluit || weg(nu.begin) > STAP) {
      if (nu) this.n = (this.n + 1) % STUKJES;
      this.vol = Math.max(this.vol, this.n + 1);
      this.nu = { a, b, begin: sluit ? nu.eind : van, eind: tot };
      this.net.setDrawRange(0, this.vol * 6);
    }
    const s = this.nu,
      { position: P, aS: S } = this.net.attributes;
    s.eind = tot;
    [...s.begin, ...tot].forEach(([x, z], i) => {
      P.setXYZ(this.n * 4 + i, x, y, z);
      S.setX(this.n * 4 + i, i % 2 ? b : a);
    });
    P.needsUpdate = S.needsUpdate = true;
  }
}

/** het perceel zelf: pas gemaaid, anders zie je de sleuven niet tussen het hoge gras */
function perceel(M, land) {
  const g = new T.BufferGeometry(),
    hoek = [
      [0, 0],
      [land.breed, 0],
      [land.breed, land.lang],
      [0, land.lang],
    ].map(([p, q]) => land.uit(p, q));
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(hoek.flatMap(([x, z]) => [x, GROND, z])), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const o = new T.Mesh(
    g,
    new T.RawShaderMaterial({
      name: 'Perceel van de giertank',
      glslVersion: T.GLSL3,
      uniforms: M.U,
      vertexShader: grasVert,
      fragmentShader: grasFrag,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -8,
    }),
  );
  o.renderOrder = 2;
  M.sc.add(o);
  // groen.js houdt de sprieten daar kort
  M.U.uGier.value.set(land.x, land.z, -land.langs[1], land.langs[0]);
  M.U.uGierM.value.set(land.breed / 2, land.lang / 2);
}

/** punten op een vloeiende lijn door deze plekken, even ver uit elkaar */
const lijn = (punten) =>
  new T.CatmullRomCurve3(
    punten.map((p) => new T.Vector3(...p)),
    false,
    'centripetal',
  ).getSpacedPoints(RINGEN);

export class Gierbeeld {
  /** model uit giertank.bin; V = Vulpunt uit gierland.js, land = Gierland */
  constructor(M, model, V, land) {
    Object.assign(this, { M, V, land });
    perceel(M, land);
    this.sleuven = new Sleuven(M, model.steek);
    // de standpijp staat stil; de slang krijgt zijn nummer als hij beweegt
    const Z = (this.Z = new Voertuig(M, model, 0));
    Z.U.uLak2.value.set(0.03, 0.17, 0.18);
    Z.deel('zuil');
    M.voertuigen.add(Z.g);
    M.sch?.add(Z.sch);
    const e = new T.Euler(0, V.kijk, 0);
    Z.zet(new T.Vector3(V.x, M.ophoging?.(V.x, V.z) || 0, V.z), new T.Quaternion().setFromEuler(e));
    // de slang ligt in de wereld, om de standpijp heen gemeten
    const S = (this.S = new Voertuig(M, { delen: {} }, 0));
    S.g.position.copy(Z.g.position);
    M.voertuigen.add(S.g);
    M.sch?.add(S.sch);
    const buis = new T.TubeGeometry(
        new T.LineCurve3(new T.Vector3(), new T.Vector3(0, 1, 0)),
        RINGEN,
        1,
        ZIJDEN - 1,
        false,
      ),
      vorm = (this.vorm = alsModel(buis, 'rubber', 0.85));
    S.model.delen.slang = vorm;
    S.deel('slang', null, { schaduw: false }).frustumCulled = false;
    const sch = new T.Mesh(vorm, S.diep);
    sch.frustumCulled = sch.matrixAutoUpdate = sch.matrixWorldAutoUpdate = false;
    sch.matrixWorld.makeTranslation(S.g.position);
    S.sch.add(sch);
    // de koppeling aan het losse eind
    const ring = new T.CylinderGeometry(0.1, 0.1, 0.16, 14);
    ring.rotateX(Math.PI / 2);
    S.model.delen.ring = alsModel(ring, 'metaal', 0.9);
    this.ring = S.deel('ring');
    const s = Math.sin(V.kijk),
      c = Math.cos(V.kijk),
      [mx, mz] = model.zuil;
    this.mond = new T.Vector3(-s * mx, mz, -c * mx);
    this.uit = new T.Vector3(-s, 0, -c);
    this.haak = lijn(
      // in de maten van de standpijp: naar buiten, naar links en omhoog. Twee slagen over de haak, het eind hangt vrij
      [
        [mx, 0, mz],
        [0.52, 0, 1.05],
        [0.62, -0.08, 0.76],
        [0.54, -0.24, 0.4],
        [0.34, -0.5, 0.28],
        [0.16, -0.7, 0.56],
        [0.08, -0.6, 1.3],
        [0.06, -0.42, 1.8],
        [0.03, -0.26, 1.3],
        [0.0, -0.2, 0.62],
        [-0.02, -0.42, 0.28],
        [-0.03, -0.66, 0.58],
        [-0.05, -0.58, 1.3],
        [-0.07, -0.42, 1.8],
        [-0.12, -0.3, 1.3],
        [-0.16, -0.26, 0.72],
      ].map(([x, y, z]) => [-s * x - c * y, z, -c * x + s * y]),
    );
    this.ligt = this.haak;
    this.vorige = -1;
    this.leg(0);
  }
  /** een stuk sleuf erbij, zie giertank.js */
  sleuf(van, tot, a, b) {
    this.sleuven.trek(van, tot, a, b, GROND + 0.012);
  }
  /** zo ligt de slang als hij op de tank zit: naar de grond, met een bocht erin als hij langer is dan nodig, en weer omhoog */
  baan({ x, y, z, dx, dz }) {
    const P = this.Z.g.position,
      A = this.mond,
      K = new T.Vector3(x - P.x, y - P.y, z - P.z),
      k = new T.Vector3(dx, 0, dz),
      // staan ze dicht bij elkaar, dan zakt hij steiler
      e = klem(Math.hypot(K.x - A.x, K.z - A.z) * 0.36, 0.4, 1.25),
      zak = (p, r, hoogten) =>
        hoogten.map(([d, h]) =>
          p
            .clone()
            .addScaledVector(r, d * e)
            .setY(h),
        ),
      heen = zak(A, this.uit, [
        [0.22, A.y - 0.03],
        [0.52, A.y * 0.62],
        [0.8, 0.2],
        [1.05, DIK],
      ]),
      terug = zak(K, k, [
        [1.05, DIK],
        [0.8, 0.18],
        [0.5, K.y * 0.6],
        [0.22, K.y - 0.03],
      ]),
      [a, b] = [heen[3], terug[0]],
      d = Math.hypot(b.x - a.x, b.z - a.z) + 1e-6,
      bocht = d < LANG ? Math.min(1.1, Math.sqrt((LANG - d) * d) / Math.PI) : 0,
      n = new T.Vector3((a.z - b.z) / d, 0, (b.x - a.x) / d),
      midden = [0.25, 0.5, 0.75].map((t, i) =>
        a
          .clone()
          .lerp(b, t)
          .addScaledVector(n, [1, 0, -1][i] * bocht)
          .setY(DIK),
      );
    return lijn([A, ...heen, ...midden, ...terug, K].map((p) => p.toArray()));
  }
  /** de slang tussen de haak (0) en de tank (1) in; het losse eind gaat voorop */
  leg(aan) {
    const { haak, ligt } = this,
      { a_p: P, a_n: N } = this.vorm.attributes,
      L = haak.map((h, i) => {
        const s = i / RINGEN,
          e = zacht(klem(aan * 1.6 - (1 - s) * 0.6, 0, 1)),
          p = h.clone().lerp(ligt[i], e);
        // onderweg wordt hij opgetild
        p.y += Math.sin(Math.PI * e) * 0.45 * s;
        return p;
      }),
      t = new T.Vector3(),
      u = new T.Vector3(0.3, 0.1, 1),
      v = new T.Vector3(),
      n = new T.Vector3();
    for (let i = 0; i <= RINGEN; i++) {
      t.subVectors(L[Math.min(RINGEN, i + 1)], L[Math.max(0, i - 1)]).normalize();
      // de dwarsrichting draait mee met de vorige ring, dan zit er geen slag in
      u.addScaledVector(t, -u.dot(t)).normalize();
      v.crossVectors(t, u);
      for (let j = 0; j < ZIJDEN; j++) {
        const h = (j / (ZIJDEN - 1)) * 2 * Math.PI,
          q = i * ZIJDEN + j;
        n.copy(u).multiplyScalar(Math.cos(h)).addScaledVector(v, Math.sin(h));
        P.setXYZ(q, (L[i].x + n.x * DIK) * 4000, (L[i].y + n.y * DIK) * 4000, (L[i].z + n.z * DIK) * 4000);
        N.setXYZ(q, n.x, n.y, n.z);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
    this.ring.position.copy(L[RINGEN]).addScaledVector(t, -0.04);
    this.ring.lookAt(this.ring.position.clone().add(this.S.g.position).add(t));
  }
  /** het gras is weer dicht */
  leeg() {
    this.sleuven.leeg();
  }
  tik() {
    const { V, S, land, sleuven } = this;
    if (V.vult) this.ligt = this.baan(V.eind);
    const beweegt = V.aan !== this.vorige;
    if (beweegt) {
      this.leg(V.aan);
      this.vorige = V.aan;
      // zijn schaduw hoort bij de vaste dingen; pas als hij stil ligt is een nieuwe nodig
      if (V.aan === 0 || V.aan === 1) this.M.schp = null;
    }
    S.U.uNr.value = beweegt ? BEWEEGT : 0;
    S.g.updateMatrixWorld(true);
    S.g.traverse((m) => m.userData.schaduw && m.userData.schaduw.matrixWorld.copy(m.matrixWorld));
    sleuven.U.uZicht.value = land.zicht;
  }
  // ---- wat de motor van alles wat beweegt wil weten ----
  bij(oog, f) {
    const { V, land } = this;
    this.Z.g.visible = this.S.g.visible = Math.hypot(oog.x - V.x, oog.z - V.z, oog.y) < VER * f;
    this.sleuven.o.visible = this.sleuven.vol > 0 && Math.hypot(land.ver(oog.x, oog.z), oog.y) < VER * f;
  }
}
