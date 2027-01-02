// De Kerkdijk en de Dr. Welfferweg in Westbroek: wat daar anders is dan langs andere polderwegen. De maten zijn nagemeten op de
// open luchtfoto van PDOK: een onderbroken streep aan beide kanten, en rechte sloten met hout langs de kant.

/** [x, z] langs het midden van de weg, van west naar oost */
export const WEG = [
  [-5626, -180],
  [-5413, -52],
  [-5224, 60],
  [-4896, 240],
  [-4631, 398],
  [-4266, 650],
  [-4095, 764],
  [-4034, 809],
  [-4019, 837],
  [-3907, 891],
  [-3841, 937],
  [-3679, 949],
  [-3419, 995],
  [-2707, 1116],
];
/** zo ver van het midden hoort het nog bij de straat */
export const BREED = 17;
/** de strepen: lengte, gat, halve breedte, en hoe ver uit het midden; vanaf KLINKERS liggen er stenen en houden ze op */
export const STREEP = [1, 1, 0.05, 1.6],
  KLINKERS = -4262;

/** hoe ver (x, z) van het midden van de weg ligt, in meters */
export function vanaf(x, z) {
  let d = Infinity;
  for (let i = 1; i < WEG.length; i++) {
    const [ax, az] = WEG[i - 1],
      [bx, bz] = [WEG[i][0] - ax, WEG[i][1] - az],
      f = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
    d = Math.min(d, Math.hypot(x - ax - f * bx, z - az - f * bz));
  }
  return d;
}

/** kerkdijk(x): 1 langs deze weg, 0 ergens anders; r krijgt de richting van de weg */
export const KERKDIJK = `
  const vec2 KDW[${WEG.length}]=vec2[${WEG.length}](${WEG.map(([x, z]) => `vec2(${x}.,${z}.)`)});
  float kerkdijk(vec2 x,out vec2 r){
    r=vec2(1.,0.);
    if(x.x<-5650.||x.x>-2690.||x.y<-210.||x.y>1140.)return 0.;
    float d=1e4;
    for(int i=1;i<${WEG.length};i++){
      vec2 a=KDW[i-1],b=KDW[i]-a,q=x-a;
      float l=distance(q,clamp(dot(q,b)/dot(b,b),0.,1.)*b);
      if(l<d){d=l;r=normalize(b);}
    }
    return smoothstep(${BREED}.,${BREED - 2}.,d);
  }
`;
