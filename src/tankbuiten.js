// Het tankstation van buiten: de luifel in L-vorm, pompen met slangen, het prijzenbord, de winkel en het wasgebouwtje. Waar alles staat,
// en wat daarvan echt is, staat in tankplek.js. Zonder merk: de namen en prijzen zijn verzonnen.
import * as T from 'three';
import { KOP, LICHT, VLAKTE } from './glsl.js';
import {
  EILAND,
  HOEK,
  HOOG,
  INGANG,
  LUIFEL,
  PALEN,
  POMP,
  POMPEN,
  raak,
  RAMEN,
  uit,
  WAS,
  WINKEL,
  ZUIL,
} from './tankplek.js';
import { t } from './taal.js';
import { Vorm } from './vorm.js';
import { WINKEL as RUIT } from './winkelruit.js';

const VER = 520,
  BAK = 0.17, // zo hoog is een eilandje
  K = {
    GEVEL: 0,
    DAK: 1,
    KADER: 2,
    GLAS: 3,
    LUIFEL: 4,
    RAND: 5,
    STAAL: 6,
    WIT: 7,
    ROOD: 8,
    BETON: 9,
    ZWART: 10,
    WAS: 11,
    ROLDEUR: 12,
    LAMP: 13,
    GROEN: 14,
    BLAUW: 15,
    GEEL: 16,
  };
const f = (n) => n.toFixed(3);

/** rechte muren om een omtrek, met een plat dak en een randje */
function gebouw(v, P, hoog, muur, gaten = {}) {
  let opp = 0;
  P.forEach(([a, s], i) => {
    const [b, q] = P[(i + 1) % P.length];
    opp += a * q - b * s;
  });
  const om = Math.sign(opp);
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l],
      n = [om * d[1], 0, -om * d[0]],
      op = (w, y, uit = 0) => [p[0] + d[0] * w + n[0] * uit, y, p[1] + d[1] * w + n[2] * uit],
      stuk = (w0, w1, y0, y1, k, ver = 0) =>
        w1 - w0 > 0.01 &&
        y1 - y0 > 0.01 &&
        v.vlak([op(w0, y0, ver), op(w1, y0, ver), op(w1, y1, ver), op(w0, y1, ver)], n, k),
      G = gaten[i] || [];
    let w = 0;
    for (const [a, b, y0, y1] of G) {
      stuk(w, a, 0, hoog, muur);
      stuk(a, b, 0, y0, muur);
      stuk(a, b, y1, hoog, muur);
      w = b;
    }
    stuk(w, l, 0, hoog, muur);
    // dakrand
    const m = op(l / 2, hoog + 0.02, 0.03);
    v.blok(
      m,
      [(d[0] * l) / 2 + d[0] * 0.05, 0, (d[1] * l) / 2 + d[1] * 0.05],
      [0, 0.11, 0],
      [n[0] * 0.05, 0, n[2] * 0.05],
      K.KADER,
    );
  });
  const o = v.K.length;
  for (const [a, s] of P) v.punt([a, hoog, s], [0, 1, 0], K.DAK);
  for (const q of T.ShapeUtils.triangulateShape(
    P.map((p) => new T.Vector2(...p)),
    [],
  ))
    v.I.push(...q.map((i) => o + i));
}
/** een buis langs punten, voor de slangen */
function slang(v, L, r, k) {
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]],
      d = b.map((q, j) => q - a[j]),
      l = Math.hypot(...d) || 1,
      e = d.map((q) => q / l),
      u = Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
      x = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]],
      lx = Math.hypot(...x),
      w = x.map((q) => q / lx),
      y = [e[1] * w[2] - e[2] * w[1], e[2] * w[0] - e[0] * w[2], e[0] * w[1] - e[1] * w[0]],
      n = 7,
      o = v.K.length;
    for (let j = 0; j <= n; j++) {
      const h = (j / n) * 2 * Math.PI,
        N = w.map((q, m) => q * Math.cos(h) + y[m] * Math.sin(h));
      for (const p of [a, b])
        v.punt(
          p.map((q, m) => q + N[m] * r),
          N,
          k,
        );
      if (j < n) v.I.push(o + 2 * j, o + 2 * j + 1, o + 2 * j + 3, o + 2 * j, o + 2 * j + 3, o + 2 * j + 2);
    }
  }
}
/** een pomp met midden 0: schermen aan de kanten a- en a+, drie vulpistolen aan elke kant */
export function pomp(v, [a, s], y = BAK) {
  const { half: h, lang: l, hoog } = POMP,
    d = (x0, x1, y0, y1, z0, z1, k) => v.doos(a + x0, a + x1, y + y0, y + y1, s + z0, s + z1, k);
  d(-h, h, 0, 0.1, -l, l, K.ZWART);
  d(-h + 0.03, h - 0.03, 0.1, 0.92, -l + 0.02, l - 0.02, K.WIT);
  d(-h, h, 0.92, 0.98, -l, l, K.ROOD);
  d(-h + 0.05, h - 0.05, 0.98, 1.42, -l + 0.02, l - 0.02, K.ZWART);
  d(-h, h, 1.42, hoog - y, -l, l, K.WIT);
  d(-h - 0.01, h + 0.01, 1.5, 1.53, -l - 0.01, l + 0.01, K.ROOD);
  // zijkanten met de slangen
  for (const q of [-1, 1]) {
    d(-h + 0.04, h - 0.04, 0.3, 1.42, q * l - 0.05 * q - 0.05, q * l - 0.05 * q + 0.05, K.WIT);
    for (const [i, k] of [K.GROEN, K.ZWART, K.BLAUW].entries()) {
      const z = s + (i - 1) * 0.27,
        x = a + q * (h - 0.02);
      // vulpistool in zijn houder
      v.blok([x + q * 0.05, y + 1.08, z], [0.035, 0, 0], [0, 0.1, 0], [0, 0, 0.028], k);
      v.blok([x + q * 0.05, y + 1.2, z], [0.05 * q, 0.03, 0], [-0.006, 0.02 * q, 0], [0, 0, 0.02], K.STAAL);
      const L = [];
      for (let j = 0; j <= 9; j++) {
        const e = j / 9;
        L.push([
          x + q * (0.06 + 0.1 * Math.sin(e * Math.PI)),
          y + 1.0 - 0.72 * Math.sin(e * Math.PI) + 0.36 * e,
          z + 0.05 * e,
        ]);
      }
      slang(v, L, 0.014, K.ZWART);
    }
  }
}
/** de luifel met palen en lampen; ook te zien door het raam van de winkel, zie tankbeeld.js */
export function luifel(v) {
  const { luifel: y, rand } = HOOG;
  LUIFEL.forEach(([a0, a1, s0, s1], i) => {
    v.doos(a0 + 0.05, a1 - 0.05, y + 0.06, y + rand - 0.12, s0 + 0.05, i ? s1 - 0.05 : s1, K.LUIFEL);
  });
  // een witte rand rondom, met een smalle rode lijn
  const [[a0, a1, s0, s1], [, b1, , s2]] = LUIFEL;
  for (const [x0, x1, z0, z1] of [
    [a0, a1, s0, s0 + 0.06],
    [a1 - 0.06, a1, s0, s1],
    [b1, a1, s1 - 0.06, s1],
    [b1 - 0.06, b1, s1, s2],
    [a0, b1, s2 - 0.06, s2],
    [a0, a0 + 0.06, s0, s2],
  ])
    v.doos(x0, x1, y, y + rand, z0, z1, K.RAND);
  for (const [a, s] of PALEN) {
    v.doos(a - 0.14, a + 0.14, BAK, y + 0.1, s - 0.14, s + 0.14, K.WIT);
    v.doos(a - 0.15, a + 0.15, BAK, BAK + 0.9, s - 0.15, s + 0.15, K.ROOD);
  }
  for (const a of [-5.6, -1.6, 1.8, 5.6])
    for (const s of [-15.6, -11.8, -8]) v.doos(a - 0.3, a + 0.3, y + 0.03, y + 0.07, s - 0.3, s + 0.3, K.LAMP);
  for (const a of [-5.4, -1.5]) v.doos(a - 0.3, a + 0.3, y + 0.03, y + 0.07, -2.3, -1.7, K.LAMP);
}
export function eilanden(v) {
  for (const a of [3.9, -3.6]) {
    v.doos(a - EILAND.half, a + EILAND.half, -0.1, BAK, -17.5, -6, K.BETON);
    // een bak met papier en een emmer om je ruiten te wassen
    v.doos(a - 0.16, a + 0.16, BAK, BAK + 1.05, -12.1, -11.7, K.BLAUW);
    v.doos(a - 0.1, a + 0.1, BAK + 1.05, BAK + 1.3, -12.0, -11.8, K.WIT);
    v.rol([a, BAK + 0.45, -11.35], 1, 0.2, 0.45, K.STAAL, 18);
    v.rol([a, BAK + 0.91, -11.35], 1, 0.21, 0.02, K.ZWART, 18);
  }
  for (const [a, s] of POMPEN.slice(4)) v.doos(a - 0.5, a + 0.5, -0.1, BAK, s - 1.3, s + 1.3, K.BETON);
  for (const p of POMPEN) pomp(v, p);
}
function bouw() {
  const v = new Vorm();
  luifel(v);
  eilanden(v);
  // de winkel: glas in zwarte kozijnen, met een deur
  const [[r0, r1], [q0, q1]] = RAMEN,
    d0 = INGANG - 0.55,
    d1 = INGANG + 0.55;
  gebouw(v, WINKEL, HOOG.winkel, K.GEVEL, {
    0: [
      [r0, r1, 0.25, 2.55],
      [d0, d1, 0, 2.55],
      [q0, q1, 0.25, 2.55],
    ],
  });
  for (const [a, b, y0] of [
    [r0, r1, 0.25],
    [d0, d1, 0.03],
    [q0, q1, 0.25],
  ]) {
    v.vlak(
      [
        [-0.07, y0, a],
        [-0.07, y0, b],
        [-0.07, 2.55, b],
        [-0.07, 2.55, a],
      ],
      [1, 0, 0],
      K.GLAS,
    );
    for (const s of [a, b]) v.doos(-0.1, 0.03, y0, 2.55, s - 0.035, s + 0.035, K.KADER);
    for (const y of [y0 + 0.03, 2.12, 2.52]) v.doos(-0.1, 0.03, y - 0.03, y + 0.03, a, b, K.KADER);
  }
  v.doos(-0.03, 0.05, 0.9, 1.4, d1 - 0.17, d1 - 0.14, K.STAAL);
  v.doos(0, 1.1, -0.1, 0.05, INGANG - 1, INGANG + 1, K.BETON);
  // gasflessen in een hok, hout in een rek en een vuilnisbak voor de gevel
  v.doos(0.04, 0.6, 0.03, 0.08, 5.0, 6.15, K.STAAL);
  for (let i = 0; i < 3; i++) {
    v.rol([0.32, 0.36, 5.2 + i * 0.37], 1, 0.16, 0.28, i === 1 ? K.BLAUW : K.GROEN, 18);
    v.rol([0.32, 0.7, 5.2 + i * 0.37], 1, 0.07, 0.07, K.STAAL, 12);
  }
  for (const s of [5.0, 6.15]) v.doos(0.04, 0.6, 0.05, 1.1, s - 0.02, s + 0.02, K.STAAL);
  for (const y of [0.35, 0.7, 1.08]) v.doos(0.58, 0.6, y, y + 0.03, 5.0, 6.15, K.STAAL);
  v.rol([0.35, 0.45, 1.6], 1, 0.22, 0.45, K.ZWART, 18);
  // airco op het dak
  v.doos(-4.5, -3.5, HOOG.winkel + 0.05, HOOG.winkel + 0.75, 3, 4.1, K.STAAL);
  v.doos(-6.2, -5.5, HOOG.winkel + 0.05, HOOG.winkel + 0.55, 5, 5.9, K.WIT);
  // het wasgebouw, met een roldeur aan de kant van de weg
  gebouw(v, WAS, HOOG.was, K.WAS, { 2: [[1.1, 4.3, 0, 3.0]] });
  {
    const [p, q] = [WAS[2], WAS[3]],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l],
      n = [-d[1], 0, d[0]],
      op = (w, y, diep) => [p[0] + d[0] * w + n[0] * diep, y, p[1] + d[1] * w + n[2] * diep];
    v.vlak([op(1.1, 0, -0.12), op(4.3, 0, -0.12), op(4.3, 3, -0.12), op(1.1, 3, -0.12)], n, K.ROLDEUR);
    for (const w of [1.05, 4.35])
      v.blok(op(w, 1.5, 0), [d[0] * 0.07, 0, d[1] * 0.07], [0, 1.5, 0], [n[0] * 0.14, 0, n[2] * 0.14], K.KADER);
    v.blok(op(2.7, 3.05, 0), [d[0] * 1.72, 0, d[1] * 1.72], [0, 0.07, 0], [n[0] * 0.14, 0, n[2] * 0.14], K.KADER);
  }
  // het prijzenbord
  const [a, s] = ZUIL;
  v.doos(a - 0.9, a + 0.9, -0.1, 0.12, s - 0.35, s + 0.35, K.BETON);
  v.doos(a - 0.7, a + 0.7, 0.1, 4.1, s - 0.12, s + 0.12, K.WIT);
  v.doos(a - 0.72, a + 0.72, 3.98, 4.12, s - 0.14, s + 0.14, K.ROOD);
  return v;
}

const vert =
  KOP +
  `
    in vec3 position,a_n;
    in float a_k;
    in vec2 a_u;
    uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
    out vec3 vP,vN,vL;
    out vec2 vU;
    flat out int vK;
    void main(){
      vec4 w=modelMatrix*vec4(position,1.);
      vP=w.xyz;
      vN=mat3(modelMatrix)*a_n;
      vL=position;
      vU=a_u;
      vK=int(a_k+.5);
      gl_Position=projectionMatrix*(viewMatrix*w);
    }
  `;
const frag = (borden) =>
  KOP +
  LICHT +
  VLAKTE +
  (borden ? '' : RUIT) +
  `
    in vec3 vP,vN,vL;
    in vec2 vU;
    flat in int vK;
    uniform sampler2D uPlaat;
    out vec4 o;
    void main(){
      vec3 N=normalize(vN),V=normalize(uOog-vP),k=vec3(.5),licht=vec3(0.);
      if(dot(N,V)<0.)N=-N;
      float r=texture(tRuis,vP.xz*.21+vP.y*.17).r,q=texture(tRuis,(vP.xz+vP.y)*1.1).r,ao=1.,glans=0.,nacht=uDaglicht.z;
      vec3 L=vL;
      ${
        borden
          ? `vec3 b=texture(uPlaat,vU).rgb;
      k=b*b*.8;
      licht=b*b*(.05+.85*nacht);`
          : `
      float langs=abs(vN.x)>.5*length(vN)?L.z:L.x;
      if(vK==${K.GEVEL}||vK==${K.WAS}){
        // platen met smalle naden, onderaan een donkere plint
        k=vK==${K.GEVEL}?vec3(.60,.59,.55):vec3(.36,.37,.37);
        float w=(vK==${K.WAS}?(L.x+L.z)*.7071:langs)/1.25,fw=fwidth(w)+.002;
        k*=.9+.14*r;
        k*=1.-.45*smoothstep(fw+.006,.0,abs(fract(w)-.5)*-1.+.5)*min(1.,.02/fw);
        k=mix(k,vec3(.10,.10,.105),step(L.y,.28));
        k*=mix(.72,1.,smoothstep(0.,1.1,L.y+r*.5));
      } else if(vK==${K.DAK})k=vec3(.055,.056,.06)*(.7+.6*r);
      else if(vK==${K.KADER}){k=vec3(.035,.037,.04);glans=.05;}
      else if(vK==${K.LUIFEL}){
        // witte platen aan de onderkant, golfplaat bovenop
        if(dot(vN,vec3(0.,1.,0.))<-.5){
          vec2 g=abs(fract(vec2(L.x/1.0,L.z/1.0))-.5);
          k=vec3(.62)*(1.-.25*smoothstep(.485,.498,max(g.x,g.y)));
          licht=vec3(1.,.93,.80)*.30*nacht;ao=.8;
        } else k=vec3(.50,.49,.44)*(.75+.35*r)*(.9+.1*sin(L.x*21.));
      } else if(vK==${K.RAND}){
        float y=L.y-${f(HOOG.luifel)};
        k=vec3(.72,.72,.70)*(.92+.1*r);
        k=mix(k,vec3(.50,.035,.03),step(abs(y-.12),.07));
        licht=k*.55*nacht;
      } else if(vK==${K.STAAL}){k=vec3(.36,.37,.38)*(.75+.4*q);glans=.12;}
      else if(vK==${K.WIT}){k=vec3(.70,.70,.68)*(.9+.14*r);glans=.04;}
      else if(vK==${K.ROOD}){k=vec3(.48,.035,.03)*(.9+.15*r);glans=.05;}
      else if(vK==${K.BETON}){k=vec3(.36,.35,.32)*(.72+.35*r+.15*q);}
      else if(vK==${K.ZWART}){k=vec3(.022);glans=.04;}
      else if(vK==${K.ROLDEUR}){k=vec3(.52,.54,.55)*(.72+.28*abs(sin(L.y*16.)));glans=.05;}
      else if(vK==${K.LAMP}){k=vec3(.8);licht=vec3(4.2,3.9,3.3)*(.10+.9*nacht);}
      else if(vK==${K.GROEN})k=vec3(.03,.22,.08);
      else if(vK==${K.BLAUW})k=vec3(.03,.13,.34);
      else if(vK==${K.GEEL})k=vec3(.62,.38,.04);`
      }
      vec4 l1,l2;
      plek(vP,l1,l2);
      // onder de luifel komt er minder hemel bij
      bool onder=L.y<${f(HOOG.luifel)}&&(${LUIFEL.map(([a, b, c, d]) => `(L.x>${f(a)}&&L.x<${f(b)}&&L.z>${f(c)}&&L.z<${f(d)})`).join('||')});
      if(onder){ao*=.62;licht+=k*vec3(1.05,.95,.78)*(.35+.65*max(N.y,0.)+.2*abs(N.x))*nacht*.55;}
      vec3 dag=omgevingp(N,l1,l2);
      ${
        borden
          ? ''
          : `if(vK==${K.GLAS}){
        float ds=max(.1,distance(vP,uOog));
        vec3 W=vec3(-V.x,-V.y,-V.z),as=normalize(vN),z=vec3(-as.z,0.,as.x);
        // de winkel achter het glas begint bij de noordmuur
        vec3 blik=vec3(dot(W,z),W.y,max(-dot(W,as),.03));
        vec3 kamer=winkel(0,vec2(L.z,L.y),blik,6.26,3.,.0015,ds,dag*PI1,false);
        vec3 R=reflect(-V,N);
        float fr=.05+.95*pow(1.-max(dot(N,V),0.),5.);
        vec3 c=mix(kamer,lin(lucht(vec3(R.x,max(R.y,.04),R.z),3.))*(R.y<0.?.35:1.),fr);
        o=vec4(klaar(c,vP),1.);
        return;
      }`
      }
      vec3 c=k*(EZ*max(dot(N,uZon),0.)*zonlicht(vP,N)+dag*ao+kunstlicht(vP,N))*PI1+licht;
      if(glans>0.)c+=omgevingp(reflect(-V,N),l1,l2)*glans*PI1;
      o=vec4(klaar(c,vP),1.);
    }
  `;

/** de borden als losse vlakken met een stuk van de plaat erop */
function borden() {
  const P = [],
    N = [],
    U = [],
    I = [],
    /** m = midden, d = richting naar rechts [a, s], b en h = halve maten, [x, y, w, h] in de plaat van 1024 */
    zet = (m, d, b, h, [x, y, w, e]) => {
      const o = P.length / 3,
        n = [-d[1], 0, d[0]];
      for (const [i, j] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        P.push(m[0] + d[0] * b * i, m[1] + h * j, m[2] + d[1] * b * i);
        N.push(...n);
        U.push((x + ((i + 1) / 2) * w) / 1024, 1 - (y + ((1 - j) / 2) * e) / 1024);
      }
      I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    },
    { luifel: y, rand } = HOOG,
    oost = [0, -1],
    west = [0, 1];
  // op de luifel, aan de weg en aan de korte kant
  zet([7.14, y + rand / 2 + 0.1, -11.8], oost, 2.6, 0.22, VAK.naam);
  zet([-0.2, y + rand / 2 + 0.1, -18.44], [-1, 0], 2.6, 0.22, VAK.naam);
  zet([0.06, 2.92, INGANG], oost, 1.5, 0.16, VAK.winkel);
  {
    const [p, q] = [WAS[2], WAS[3]],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    zet([p[0] + d[0] * 2.7 - d[1] * 0.03, 3.34, p[1] + d[1] * 2.7 + d[0] * 0.03], d, 1.3, 0.17, VAK.was);
  }
  const [a, s] = ZUIL;
  // dwars op de weg: wie aan komt rijden ziet de prijzen
  zet([a, 2.45, s + 0.145], [1, 0], 0.64, 1.45, VAK.prijs);
  zet([a, 2.45, s - 0.145], [-1, 0], 0.64, 1.45, VAK.prijs);
  POMPEN.forEach(([a, s], i) => {
    for (const q of [-1, 1]) {
      const d = q > 0 ? oost : west,
        x = a + q * (POMP.half + 0.004);
      zet([a + q * (POMP.half - 0.045), BAK + 1.3, s], d, 0.4, 0.1, VAK.teller);
      zet([x, BAK + 1.6, s], d, 0.07, 0.065, [i * 100, 700, 100, 92]);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('a_n', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('a_u', new T.Float32BufferAttribute(U, 2));
  g.setAttribute('a_k', new T.Float32BufferAttribute(new Float32Array(P.length / 3), 1));
  g.setIndex(I);
  return g;
}
const VAK = {
  naam: [0, 0, 1024, 86],
  winkel: [0, 100, 960, 102],
  was: [0, 220, 800, 104],
  prijs: [624, 340, 300, 680],
  teller: [0, 560, 480, 120],
};
function plaat() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const x = c.getContext('2d'),
    vlak = ([a, b, w, h], k) => {
      x.fillStyle = k;
      x.fillRect(a, b, w, h);
    },
    zet = (s, a, b, m, k, uitlijn = 'center', breed = 900) => {
      x.fillStyle = k;
      x.textAlign = uitlijn;
      x.font = `900 ${m}px Verdana, sans-serif`;
      x.fillText(s, a, b, breed);
    };
  vlak(VAK.naam, '#e9e9e4');
  zet(t('Tankstation').toUpperCase(), 512, 74, 86, '#a5201b', 'center', 1000);
  vlak(VAK.winkel, '#23282b');
  zet(t('Winkel en koffie'), 480, 174, 66, '#ffffff');
  vlak(VAK.was, '#1d4f86');
  zet(t('Wasstraat'), 400, 298, 72, '#ffffff');
  {
    const [a, b, w, h] = VAK.prijs;
    vlak(VAK.prijs, '#15191b');
    vlak([a, b, w, 96], '#a5201b');
    zet(t('Tanken'), a + w / 2, b + 66, 52, '#ffffff', 'center', w - 20);
    [
      ['Euro 95', '1,99'],
      ['Diesel', '1,79'],
      [t('Gas'), '0,89'],
    ].forEach(([naam, prijs], i) => {
      const y = b + 150 + i * 176;
      zet(naam, a + w / 2, y + 10, 42, '#e8e8e2');
      zet(prijs, a + w / 2, y + 106, 92, '#ffd24a');
    });
    void h;
  }
  {
    const [a, b, w, h] = VAK.teller;
    vlak(VAK.teller, '#9fb39a');
    zet('€ 0,00', a + w - 20, b + 54, 50, '#16211a', 'right');
    zet('0,00 L', a + w - 20, b + h - 12, 44, '#16211a', 'right');
  }
  for (let i = 0; i < 6; i++) {
    vlak([i * 100, 700, 100, 92], '#a5201b');
    zet(String(i + 1), i * 100 + 50, 774, 82, '#ffffff');
  }
  const p = new T.CanvasTexture(c);
  p.anisotropy = 4;
  return p;
}

export class Tankbuiten {
  constructor(M) {
    const { c, d, x, z } = HOEK,
      U = { ...M.U, uPlaat: { value: plaat() } },
      maak = (b) =>
        new T.RawShaderMaterial({
          glslVersion: T.GLSL3,
          side: T.DoubleSide,
          uniforms: U,
          vertexShader: vert,
          fragmentShader: frag(b),
        }),
      diep = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        side: T.DoubleSide,
        vertexShader:
          KOP +
          `in vec3 position;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;void main(){gl_Position=projectionMatrix*(viewMatrix*(modelMatrix*vec4(position,1.)));}`,
        fragmentShader: KOP + `out vec4 o;void main(){o=vec4(1.);}`,
      }),
      g = bouw().klaar();
    g.boundingSphere = new T.Sphere(new T.Vector3(2, 2, -2), 32);
    const b = borden();
    b.boundingSphere = g.boundingSphere;
    this.driehoeken = g.index.count / 3;
    this.delen = [
      [g, maak(false), M.sc],
      [b, maak(true), M.sc],
      [g, diep, M.sch],
    ].map(([g, m, waar]) => {
      const q = new T.Mesh(g, m);
      q.matrixAutoUpdate = false;
      q.matrix.set(c, 0, -d, x, 0, 1, 0, 0.02, d, 0, c, z, 0, 0, 0, 1);
      q.matrixWorld.copy(q.matrix);
      waar.add(q);
      return q;
    });
    M.schp = null; // de vaste schaduwkaart opnieuw
    this.M = M;
    M.leven.push(this);
  }
  /** 's avonds schijnen de lampen van de luifel op de grond */
  licht(lijst) {
    this.aan = true;
    for (const [a, s] of [
      [5.5, -15],
      [5.5, -8],
      [-5.5, -11.5],
      [0.2, -11.5],
      [-2, -2],
    ]) {
      const [x, z] = uit(a, s);
      lijst.push({ x, z, y: HOOG.luifel });
    }
  }
  bij(oog) {
    const zien = Math.hypot(oog.x - HOEK.x, oog.z - HOEK.z, oog.y) < VER;
    for (const q of this.delen) q.visible = zien;
    if (!this.aan && this.M.D?.lampen) this.licht(this.M.D.lampen);
  }
  raak(x, z, h) {
    return raak(x, z, h) ? this : null;
  }
}
