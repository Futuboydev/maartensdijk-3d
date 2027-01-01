// Schade in beeld: palen die omvallen, planken van een hek die wegvliegen, deuken in blik en rook onder de motorkap.
import * as T from 'three';
import { KOP, LICHT, VLAKTE } from './glsl.js';
import { Flares } from './flares.js';
import { Schade } from './schade.js';

const klem = (v, a, b) => Math.max(a, Math.min(b, v)),
  STUKKEN = 60,
  PLAT = 1.5, // zo ver kantelt een paal, in radialen
  ROOK = 0.6, // vanaf zoveel schade
  VERS = 6, // zie schade.js
  BLIK = 8; // meer past er niet in dingen.js

const vert =
    KOP +
    `
      in vec3 position,normal;
      in vec4 iP,iM;
      in vec2 iR;
      uniform mat4 viewMatrix,projectionMatrix;
      out vec3 vP,vN,vL;
      flat out float vK;
      void main(){
        float a=cos(iP.w),b=sin(iP.w),c=cos(iR.x),d=sin(iR.x);
        mat3 R=mat3(a,0.,-b,0.,1.,0.,b,0.,a)*mat3(1.,0.,0.,0.,c,d,0.,-d,c);
        vL=position*iM.xyz;
        vP=R*vL+iP.xyz;
        vN=R*normal;
        vK=iM.w;
        gl_Position=projectionMatrix*(viewMatrix*vec4(vP,1.));
      }
    `,
  frag =
    KOP +
    LICHT +
    VLAKTE +
    `
      in vec3 vP,vN,vL;
      flat in float vK;
      uniform float uNr;
      out vec4 o;
      void main(){
        vec3 N=normalize(vN);
        float r=texture(tRuis,vec2(vL.x*7.+vK*3.,vL.y*.5+vK)).r;
        vec3 k=vK<.5?vec3(.25,.185,.12)*(.55+.8*r):vec3(.62,.61,.58)*(.8+.3*r);
        vec4 l1,l2;
        plek(vP,l1,l2);
        vec3 c=k*(EZ*max(dot(N,uZon),0.)*zonlicht(vP,N)+omgevingp(N,l1,l2))*PI1;
        o=vec4(klaar(c,vP),1.-uNr/255.);
      }
    `;

/** de losse planken en latten, allemaal in een tekenopdracht */
class Stukken {
  constructor(M) {
    this.M = M;
    this.L = [];
    const d = new T.BoxGeometry(1, 1, 1),
      g = (this.g = new T.InstancedBufferGeometry()),
      maak = (n) => new T.InstancedBufferAttribute(new Float32Array(STUKKEN * n), n).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', d.attributes.position);
    g.setAttribute('normal', d.attributes.normal);
    g.setIndex(d.index);
    g.setAttribute('iP', (this.P = maak(4)));
    g.setAttribute('iM', (this.K = maak(4)));
    g.setAttribute('iR', (this.Q = maak(2)));
    this.U = { ...M.U, uNr: { value: 0 } };
    this.o = new T.Mesh(
      g,
      new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        uniforms: this.U,
        vertexShader: vert,
        fragmentShader: frag,
      }),
    );
    this.o.frustumCulled = this.o.visible = false;
    M.voertuigen.add(this.o);
  }
  erbij(s) {
    if (this.L.length >= STUKKEN) this.L.shift();
    this.L.push({ t: 0, plat: false, ...s });
    this.nieuw = true;
  }
  tik(dt) {
    const { L } = this,
      vast = this.L.every((s) => s.plat);
    if (vast && !this.nieuw) {
      this.U.uNr.value = 0;
      return;
    }
    this.nieuw = false;
    this.U.uNr.value = 19;
    L.forEach((s, i) => {
      if (!s.plat) {
        s.vy -= 9.8 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        s.kijk += s.draai * dt;
        s.op += s.tol * dt;
        const op = this.M.ophoging?.(s.x, s.z) || 0;
        if (s.y < op + 0.04 && s.vy < 0) {
          s.y = op + 0.04;
          if (s.vy > -1.2) {
            // hij blijft plat liggen
            s.plat = true;
            s.op = (Math.round(s.op / Math.PI - 0.5) + 0.5) * Math.PI;
          } else {
            s.vy *= -0.3;
            s.vx *= 0.55;
            s.vz *= 0.55;
            s.tol *= 0.5;
          }
        }
      }
      this.P.array.set([s.x, s.y, s.z, s.kijk], i * 4);
      this.K.array.set([s.b, s.h, s.d, s.wit ? 1 : 0], i * 4);
      this.Q.array.set([s.op, 0], i * 2);
    });
    for (const a of [this.P, this.K, this.Q]) a.needsUpdate = true;
    this.g.instanceCount = L.length;
    this.o.visible = L.length > 0;
  }
}

export class Schadebeeld {
  constructor(M) {
    this.M = M;
    this.om = new Map();
    this.blik = []; // deuken in geparkeerde auto's
    this.anders = new Map(); // nummer van een andere speler -> zijn deuken in geparkeerde auto's
    this.nieuw = false; // jij hebt net iets geraakt, zie samenschade.js
    this.wolk = new Flares(M);
    this.stukken = new Stukken(M);
    this.tegoed = 0;
    this.S = new Schade(M, {
      om: (q, dx, dz, vaart) => this.val(q, dx, dz, vaart),
      op: (q) => this.recht(q),
      hek: (gat, alle) => this.gat(gat, alle),
      auto: (q, x, y, z, k) => this.auto(x, y, z, k),
      deuk: (v) => this.deuk(v),
    });
  }
  val(q, dx, dz, vaart) {
    this.recht(q);
    const k = this.M.D.kantel(q.soort, q.i, q.om.schaal, dx, dz);
    // zijn schaduw hoort bij de vaste dingen
    this.M.schp = null;
    if (!k) return;
    // wat een ander al een tijd geleden omreed, ligt er meteen
    const oud = q.om.t > VERS;
    if (q.om.van === undefined) this.nieuw = true;
    this.om.set(q, { k, hoek: oud ? PLAT : 0.02, v: oud ? 0 : klem(vaart * 0.45, 2, 7), t: oud ? 2.9 : 0 });
    if (!oud) this.stof(q.i[0], q.i[1], 5, 0.35);
    if (q.soort !== 'lamp') return;
    // een lantaarn die om ligt, geeft geen licht meer
    const L = this.M.D.lampen,
      n = L.findIndex((l) => Math.hypot(l.x - q.i[0], l.z - q.i[1]) < 1.7);
    if (n >= 0) this.om.get(q).licht = L.splice(n, 1)[0];
  }
  recht(q) {
    const o = this.om.get(q);
    if (!o) return;
    o.k.weg();
    if (o.licht) this.M.D.lampen.push(o.licht);
    this.om.delete(q);
    this.M.schp = null;
  }
  gat(gat, alle) {
    const { U } = this.M;
    alle.forEach((g, i) => U.uGat.value[i].set(g.x, g.z, g.lx, g.lz));
    U.uGaten.value = alle.length;
    if (!gat) return;
    if (gat.van === undefined) this.nieuw = true;
    this.stof(gat.x, gat.z, 8, 0.6);
    const r = Math.random;
    for (let i = 0; i < 9; i++) {
      const opzij = (r() - 0.5) * 1.8,
        vaart = gat.vaart * (0.25 + 0.4 * r());
      this.stukken.erbij({
        x: gat.x - gat.dz * opzij,
        y: 0.3 + r() * 1.1,
        z: gat.z + gat.dx * opzij,
        vx: gat.dx * vaart + (r() - 0.5) * 3,
        vy: 1.5 + r() * 3,
        vz: gat.dz * vaart + (r() - 0.5) * 3,
        kijk: r() * 6.3,
        op: r() * 3,
        draai: (r() - 0.5) * 9,
        tol: (r() - 0.5) * 14,
        b: 0.09 + r() * 0.07,
        h: gat.laag ? 0.5 + r() * 0.4 : 0.7 + r() * 0.9,
        d: 0.025,
        wit: gat.laag,
      });
    }
  }
  auto(x, y, z, k) {
    this.blik.push([x, y, z, klem(k * 0.3, 0.05, 0.2)]);
    if (this.blik.length > BLIK) this.blik.shift();
    this.nieuw = true;
    this.blikBij();
  }
  /** wat een andere speler in geparkeerde auto's heeft gereden */
  blikVan(id, L) {
    if (!L.length && !this.anders.get(id)?.length) return;
    this.anders.set(id, L);
    this.blikBij();
  }
  /** die van jou gaan voor */
  blikBij() {
    const U = this.M.D.mat.uniforms,
      L = [...[...this.anders.values()].flat(), ...this.blik].slice(-BLIK);
    L.forEach((b, i) => U.uDeuk.value[i].set(...b));
    U.uDeuken.value = L.length;
  }
  deuk(v) {
    this.nieuw = true;
    this.deukBij(v);
  }
  deukBij(v) {
    v.deuken.forEach((d, i) => v.U.uDeuk.value[i].set(...d));
    v.U.uDeuken.value = v.deuken.length;
  }
  stof(x, z, n, dik) {
    const r = () => Math.random() - 0.5;
    for (let i = 0; i < n; i++)
      this.wolk.puf(x + r(), 0.2 + Math.random() * 0.4, z + r(), {
        vx: r() * 2,
        vy: 0.6,
        vz: r() * 2,
        van: 0.2,
        tot: 1.1,
        duur: 0.9,
        dek: dik,
        stof: 1,
      });
  }
  /** total loss: een grote wolk, en daarna blijft hij nog even walmen */
  crash(v) {
    const y = v.lucht ? v.pos.y : v.h || 0;
    this.wrak = { v, t: 45, oud: 0 };
    this.nieuw = true;
    this.wolkBij(v.x, y, v.z);
  }
  /** het wrak is opgeruimd */
  geruimd(v) {
    if (this.wrak?.v === v) this.wrak = null;
  }
  wolkBij(x, y, z) {
    const r = () => Math.random() - 0.5;
    for (let i = 0; i < 26; i++)
      this.wolk.puf(x + r() * 3, y + 0.5 + Math.random() * 1.5, z + r() * 3, {
        vx: r() * 7,
        vy: 1 + Math.random() * 3,
        vz: r() * 7,
        van: 0.5,
        tot: 3.2,
        duur: 2.6,
        dek: 0.55,
        stof: 0.3,
      });
  }
  /** met veel schade rookt hij; wie = waar het tegoed in staat, want een andere speler rookt voor zichzelf */
  rook(dt, v, schade, wie) {
    if (v.motor && schade > ROOK) this.walm(dt, v, 4 + 20 * (schade - ROOK), wie);
  }
  /** rook, n pufjes per tel: bij een auto onder de motorkap vandaan, bij een vliegtuig achter de motor */
  walm(dt, v, n, wie = this) {
    wie.tegoed = (wie.tegoed || 0) + dt * n;
    const s = Math.sin(v.kijk),
      c = Math.cos(v.kijk),
      l = v.voet[1] * (v.lucht ? -0.4 : 0.75),
      y = v.lucht ? v.pos.y + 2 : (v.h || 0) + 0.95,
      [vx, vz] = v.lucht ? [v.v.x * 0.5, v.v.z * 0.5] : [-s * v.v * 0.6, -c * v.v * 0.6],
      groot = v.lucht ? 1.8 : 1;
    while (wie.tegoed > 1) {
      wie.tegoed--;
      this.wolk.puf(v.x - s * l + (Math.random() - 0.5) * 0.6, y, v.z - c * l, {
        vx,
        vy: 1,
        vz,
        van: 0.16 * groot,
        tot: 1.2 * groot,
        duur: 1.5,
        dek: 0.4,
        stof: 0.35,
      });
    }
  }
  /** v is waar je in zit, x en z waar je bent */
  tik(dt, v, x, z) {
    this.S.tik(dt, x, z);
    for (const o of this.om.values()) {
      if (o.t > 3) continue;
      o.t += dt;
      o.v += Math.sin(o.hoek) * 9 * dt;
      o.hoek += o.v * dt;
      if (o.hoek > PLAT) {
        o.hoek = PLAT;
        o.v = o.v > 1 ? -o.v * 0.22 : 0;
      }
      o.k.val(o.hoek, o.t > 2.9 ? 0 : 19);
    }
    this.stukken.tik(dt);
    if (v) this.rook(dt, v, v.schade || 0);
    if (this.wrak?.v === v) this.wrak = null;
    if (this.wrak) this.wrak.oud += dt;
    if (this.wrak && (this.wrak.t -= dt) > 0) this.walm(dt, this.wrak.v, 6 + this.wrak.t * 0.6);
    if (this.wolk.pufjes.length || this.wolk.rook.visible) this.wolk.tik(dt);
  }
}
