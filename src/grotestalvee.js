// De koeien in de grote stal: aan het voerhek eten ze van het hooi en kijken ze af en toe op, in de boxen liggen ze te herkauwen.
// De vormen en vlekken zijn die van het dorp (bouw/koe.py); hier beweegt alleen de kop.
import * as T from 'three';

const LOD = [12, 36], // tot zoveel meter alle krullen, en tot zoveel meter nog een goede vorm
  GRAAST = [0, 2, 3], // houdingen met de kop omlaag, zie koe.py
  /** i_b = een eigen getal, hoeveel de kop knikt, hoeveel hij opzij gaat, en hoe ver hij soms omhoog komt */
  KOP = `vec3 l=position*.001;
      float t=uTijd+i_b.x*97.,kop=smoothstep(.70,1.05,l.x),op=i_b.w*smoothstep(.62,.80,.5+.5*sin(t*.19));
      kop*=op+i_b.y*(.5+.5*sin(t*1.4))*(1.-step(.01,op)*smoothstep(0.,.3,op));
      l.xy=vec2(.62,1.12)+mat2(cos(kop),sin(kop),-sin(kop),cos(kop))*(l.xy-vec2(.62,1.12));
      l.z+=smoothstep(.70,1.05,position.x*.001)*(i_b.z*sin(t*.37)+.007*sin(t*6.));
      l*=i_a.w;`,
  RICHTING = 'vec3 n=a_n.xyz;';

export class Vee {
  /** dieren = [[x, z, draaiing, schaal, houding], ...] */
  constructor(M, dieren) {
    const { D } = M,
      mat = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        vertexShader: D.mat.vertexShader
          .replace('uniform mat4 projectionMatrix', 'uniform float uTijd;uniform mat4 projectionMatrix')
          .replace('vec3 l=position*.001*i_a.w;', KOP)
          .replace(RICHTING, RICHTING + 'n.xy=mat2(cos(kop),sin(kop),-sin(kop),cos(kop))*n.xy;'),
        fragmentShader: D.mat.fragmentShader,
        uniforms: D.mat.uniforms,
        side: T.DoubleSide,
      }),
      lijst = (n) => new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage);
    this.g = new T.Group();
    this.sch = new T.Group(); // hun schaduw, met een simpele vorm
    this.L = [];
    for (let houding = 0; houding < 6; houding++) {
      const l = dieren.filter((d) => d[4] === houding),
        n = l.length;
      if (!n) continue;
      const lods = [0, 1, 2].map((k) => D.stel(`koe${houding}_${k}`, n, mat, lijst(n), lijst(n))),
        s = D.stel(`koe${houding}_2`, n, D.diep, lijst(n), lijst(n)),
        graast = GRAAST.includes(houding);
      l.forEach((d, i) => {
        s.IA.array.set(d.slice(0, 4), i * 4);
        d.eigen = [(d[0] * 0.618 + d[1] * 0.317) % 1, graast ? 0.16 : 0.05, graast ? 0.05 : 0.09, graast ? 0.62 : 0];
      });
      s.g.instanceCount = n;
      this.sch.add(s.o);
      this.g.add(...lods.map((q) => q.o));
      this.L.push({ l, lods });
    }
  }
  /** elke koe in het model dat bij haar afstand hoort */
  bij(oog) {
    for (const { l, lods } of this.L) {
      for (const q of lods) q.n = 0;
      for (const d of l) {
        const ver = Math.hypot(d[0] - oog.x, d[1] - oog.z),
          q = lods[ver < LOD[0] ? 0 : ver < LOD[1] ? 1 : 2];
        q.IA.array.set(d.slice(0, 4), q.n * 4);
        q.IB.array.set(d.eigen, q.n * 4);
        q.n++;
      }
      for (const q of lods) {
        q.g.instanceCount = q.n;
        q.o.visible = q.n > 0;
        q.IA.needsUpdate = q.IB.needsUpdate = true;
      }
    }
  }
}
