// Hooi en stro: het beeld van de halmen en de kleur in de shader. Voor de ronde balen en voor wat er in de grote stal ligt.

/** twee texturen uit balen.webp: halmen van opzij (herhaalt zich) en de platte kant van een ronde baal; een keer ophalen */
export function hooi(M) {
  return (M.hooi ||= (async () => {
    const beeld = await M.L.beeld('balen.webp', M.klein),
      h = beeld.height,
      o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' },
      [zij, plat] = await Promise.all([
        createImageBitmap(beeld, 0, 0, h * 2, h, o),
        createImageBitmap(beeld, h * 2, 0, h, h, o),
      ]),
      an = Math.min(8, M.ad || 4);
    return { zij: M.tex(zij, { srgb: 1, an }), plat: M.tex(plat, { srgb: 1, rand: 1, an }) };
  })());
}

export const HALM = `
  // reliëf uit de helderheid l van de halmen
  vec3 halmbult(vec3 N,vec3 p,float l,float d){
    vec3 dx=dFdx(p),dy=dFdy(p),r1=cross(dy,N),r2=cross(N,dx);
    float h=sqrt(l)*.034*smoothstep(40.,12.,d),det=dot(dx,r1);
    return normalize(abs(det)*N-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)*.8);
  }
  // stro is geler en lichter dan hooi; elk stuk is iets anders. Vlekken: aan de ene kant verweerd
  vec3 halmkleur(vec3 a,float l,vec3 p,float stro,float eigen){
    a=mix(a*vec3(1.08,1.04,.92),l*vec3(2.05,1.42,.50)+a*vec3(.20,.16,.06),stro)*(.90+.20*eigen);
    a*=mix(vec3(1.),vec3(.93,1.02,.90),eigen*(1.-stro));
    return a*(.86+.28*texture(tRuis,p.xz*.11+p.y*.17).g);
  }
  // licht op halmen: het strijkt ook langs de rand, en ze glanzen tegen het licht in. zl = zon, ao = hoe vrij het ligt
  vec3 halmlicht(vec3 a,vec3 p,vec3 N,vec3 vlak,vec3 V,float zl,float ao){
    vec4 l1,l2;
    plek(p,l1,l2);
    vec3 E=EZ*max((dot(N,uZon)+.18)/1.18,0.)*zl+omgevingp(N,l1,l2)*ao,H=normalize(V+uZon);
    return a*E*PI1+a*EZ*zl*(pow(max(dot(N,H),0.),14.)*.10+pow(max(dot(-V,uZon),0.),5.)*pow(1.-max(dot(vlak,V),0.),2.)*.35);
  }
`;
