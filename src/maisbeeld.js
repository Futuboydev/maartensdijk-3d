// Maïs op het veld, de gemarkeerde kuilplaat en een zichtbare stroom haksel in de bak.
import * as T from 'three';
import { KOP, LICHT, VLAKTE } from './glsl.js';
import { AKKER, KUIL } from './maisplek.js';
import { Snippers } from './snippers.js';

const vert =
  KOP +
  `
  in vec3 position,kleur;
  uniform mat4 projectionMatrix,viewMatrix;
  out vec3 vP,vK;
  void main(){vP=position;vK=kleur;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}
`;
const frag =
  KOP +
  LICHT +
  VLAKTE +
  `
  in vec3 vP,vK;
  out vec4 o;
  void main(){vec3 N=vec3(0.,1.,0.);o=vec4(klaar(vK*(EZ*zonlicht(vP,N)*.65+omgeving(N))*PI1,vP),1.);}
`;

export class Maisbeeld {
  constructor(M, werk) {
    this.werk = werk;
    const P = [],
      C = [],
      drie = (a, b, c, k) => {
        P.push(...a, ...b, ...c);
        C.push(...k, ...k, ...k);
      },
      vier = (a, b, c, d, k) => {
        drie(a, b, c, k);
        drie(a, c, d, k);
      },
      grond = (x, z) => M.ophoging?.(x, z) || 0,
      maak = () => {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
        g.setAttribute('kleur', new T.Float32BufferAttribute(C, 3));
        const o = new T.Mesh(
          g,
          new T.RawShaderMaterial({
            name: 'Maïsakker en kuilplaat',
            glslVersion: T.GLSL3,
            uniforms: M.U,
            vertexShader: vert,
            fragmentShader: frag,
            side: T.DoubleSide,
          }),
        );
        M.sc.add(o);
        return o;
      };
    // Omgekeerde volgorde: de voorste, gesneden maïs valt bij het eind van het tekenbereik weg.
    this.kolommen = Math.floor((AKKER.eind - AKKER.begin) / 0.45);
    for (let i = this.kolommen - 1; i >= 0; i--)
      for (let j = 0; j < 5; j++) {
        const x = AKKER.begin + i * 0.45,
          z = AKKER.z - 1.6 + j * 0.8,
          y = grond(x, z),
          h = 1.8 + 0.25 * Math.sin(i * 3.1 + j),
          groen = [0.13, 0.23, 0.035],
          blad = [0.2, 0.31, 0.06];
        vier([x - 0.035, y, z], [x + 0.035, y, z], [x + 0.035, y + h, z], [x - 0.035, y + h, z], groen);
        vier([x, y, z - 0.035], [x, y, z + 0.035], [x, y + h, z + 0.035], [x, y + h, z - 0.035], groen);
        drie([x, y + 0.75, z], [x + 0.55, y + 1.12, z + 0.14], [x, y + 1.08, z], blad);
        drie([x, y + 1.13, z], [x - 0.48, y + 1.5, z - 0.15], [x, y + 1.48, z], blad);
        drie([x - 0.09, y + h - 0.25, z], [x + 0.08, y + h - 0.25, z], [x, y + h + 0.13, z], [0.39, 0.31, 0.09]);
      }
    this.mais = maak();
    this.perKolom = P.length / 3 / this.kolommen;
    P.length = C.length = 0;
    const r = KUIL.straal,
      { x, z } = KUIL,
      y = grond(x, z) + 0.04,
      plaat = [0.3, 0.28, 0.22],
      rand = [0.74, 0.51, 0.1];
    vier([x - r, y, z - r], [x + r, y, z - r], [x + r, y, z + r], [x - r, y, z + r], plaat);
    for (const s of [-1, 1]) {
      const a = s * r,
        b = s * (r - 0.18);
      vier(
        [x - r, y + 0.015, z + a],
        [x + r, y + 0.015, z + a],
        [x + r, y + 0.015, z + b],
        [x - r, y + 0.015, z + b],
        rand,
      );
      vier(
        [x + a, y + 0.015, z - r],
        [x + b, y + 0.015, z - r],
        [x + b, y + 0.015, z + r],
        [x + a, y + 0.015, z + r],
        rand,
      );
    }
    this.plaat = maak();
    this.snippers = new Snippers(M, { hooi: 0.65 });
  }
  tik(dt) {
    const { H, stroom, doel } = this.werk,
      gesneden = Math.max(0, Math.floor((H.x + H.model.voor - AKKER.begin) / 0.45));
    this.mais.geometry.setDrawRange(0, Math.max(0, this.kolommen - gesneden) * this.perKolom);
    this.snippers.straal(dt, stroom, H.straal.plek, doel);
  }
  bij(oog, f) {
    this.mais.visible = Math.hypot(oog.x - AKKER.begin, oog.z - AKKER.z) < 160 * f;
    this.plaat.visible = Math.hypot(oog.x - KUIL.x, oog.z - KUIL.z) < 160 * f;
  }
}
