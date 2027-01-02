// De schutter bepaalt het eerste contact. Alleen de eigenaar verwerkt de schade
// aan zijn voertuig of zijn speler. Robots horen bij de maker van de kamer.
import { PLEK, SOORTEN } from './samen.js';
import { t } from './taal.js';

// Doelnummers vanaf nul zijn spelers. -1 is terrein, -2 plaatselijk verkeer
// of een wandelaar en -3 een pand. Alleen de spelregels bepalen de schade.
const SCHADE = { kanon: 8, puls: 25, raket: 100 };
const plek = (b) => [b?.x, b?.y, b?.z].every((n) => Number.isFinite(n) && Math.abs(n) < 50000);
const ver = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// Alleen een losstaand pand mag als geheel instorten. Zoek vanaf de treffer
// het aaneengesloten dak. Bij een rij huizen of een groot blok blijft het bij
// plaatselijke schade, ook als het dak van de buurman even hoog ligt.
export function losPand(M, x, z) {
  const stapel = [[0, 0]],
    gezien = new Set(),
    dak = new Set();
  let links = 0,
    rechts = 0,
    voor = 0,
    achter = 0;
  while (stapel.length) {
    const [i, j] = stapel.pop(),
      k = i + 64 * j;
    if (gezien.has(k)) continue;
    gezien.add(k);
    if (M.dakhoogte(x + i, z + j) < 2.4) continue;
    dak.add(k);
    links = Math.min(links, i);
    rechts = Math.max(rechts, i);
    voor = Math.min(voor, j);
    achter = Math.max(achter, j);
    if (rechts - links > 18 || achter - voor > 18 || dak.size > 200) return null;
    stapel.push([i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]);
  }
  if (dak.size < 9) return null;
  for (let i = links - 1; i <= rechts + 1; i++)
    for (let j = voor - 1; j <= achter + 1; j++)
      if (!dak.has(i + 64 * j) && M.dakhoogte(x + i, z + j) > 1.5) return null;
  return [x + links - 1, z + voor - 1, x + rechts + 1, z + achter + 1];
}
function begrenzing(b) {
  const a = b.puin;
  if (!Array.isArray(a) || a.length !== 4 || !a.every(Number.isFinite)) return null;
  const [x, z, r, h] = a;
  return x < b.x && b.x < r && z < b.z && b.z < h && r - x <= 20.01 && h - z <= 20.01 ? [x, z, r, h] : null;
}
export function keurTreffer(b) {
  if (
    !plek(b) ||
    !Number.isSafeInteger(b.n) ||
    b.n < 1 ||
    !Number.isInteger(b.id) ||
    b.id < -3 ||
    b.id >= PLEK ||
    !['puls', 'kanon', 'raket'].includes(b.wapen)
  )
    return null;
  const { n, id, x, y, z, wapen } = b;
  return { n, id, x, y, z, wapen, ...(id === -3 && wapen === 'raket' && { puin: begrenzing(b) }) };
}

const maten = {
  loop: [0.65, 0.65, 1.8],
  fiets: [1.8, 0.7, 1.8],
  trekker: [4.3, 2.2, 2.7],
  heli: [9, 2.2, 3],
  f35: [15.6, 9, 2.5],
  chinook: [15.5, 3.8, 5.7],
  hakselaar: [7, 3.5, 4],
  parachute: [0.7, 0.7, 2],
  auto: [4.5, 1.95, 1.4],
};
function doel(p, soort, id, maat) {
  const [l, b, h] = maat || maten[soort] || maten.auto;
  return { x: p.x, y: (p.y || 0) + h / 2, z: p.z, rx: b / 2, ry: h / 2, rz: l / 2, kijk: p.kijk || 0, id };
}
export class Treffers {
  constructor(op) {
    Object.assign(this, op);
    this.hp = 100;
    this.wacht = 0;
    this.nr = 0;
    this.gezien = new Map();
    this.herstel = new Map();
    this.herhaal = [];
    const oud = this.bewaar.lees('inslagen', []);
    this.lijst = Array.isArray(oud)
      ? oud
          .filter((q) => plek(q) && [0.8, 1.8, 4].includes(q.r))
          .slice(-32)
          .map((q) => ({ ...q, puin: q.r === 4 ? begrenzing(q) : null }))
      : [];
    if (this.lijst.length) this.toon();
  }
  // Beide gebouwtypen gebruiken de roetlaag van de brandweer. Beperk het werk
  // voor de videokaart tot de zes dichtstbijzijnde inslagen.
  toon() {
    const U = this.M.U;
    if (!U?.uTreffer) return;
    const oog = U.uOog.value;
    this.vanaf = { x: oog.x, y: oog.y, z: oog.z };
    const dichtbij = this.lijst
      .filter((q) => ver(q, oog) < 450)
      .sort((a, b) => ver(a, oog) - ver(b, oog))
      .slice(0, 6);
    U.uTrefferN.value = dichtbij.length;
    dichtbij.forEach(({ x, y, z, r, puin }, i) => {
      U.uTreffer.value[i].set(x, y, z, r);
      U.uPuin.value[i].set(...(puin || [0, 0, 0, 0]));
    });
  }
  onthoud(lijst) {
    if (!Array.isArray(lijst)) return;
    for (const q of lijst.slice(-32)) {
      if (!plek(q) || ![0.8, 1.8, 4].includes(q.r)) continue;
      const { x, y, z, r } = q;
      this.lijst = this.lijst.filter((p) => p.r > r || ver(p, q) > 0.6);
      if (!this.lijst.some((p) => ver(p, q) < 0.6))
        this.lijst.push({ x, y, z, r, puin: r === 4 ? begrenzing(q) : null });
    }
    this.lijst = this.lijst.slice(-32);
    this.toon();
    this.bewaar.zet('inslagen', this.lijst);
  }
  puls(W) {
    const v = this.R.v;
    if (this.wacht > 0 || v?.soort !== 'chinook' || v.staat) return false;
    this.wacht = 1;
    const n = v.pos.clone().set(0, -0.18, -1).normalize().applyQuaternion(v.q);
    W.kogels.push({
      x: v.pos.x,
      y: v.pos.y + 1,
      z: v.pos.z,
      vx: n.x * 210,
      vy: n.y * 210,
      vz: n.z * 210,
      t: 0,
      puls: true,
    });
    return true;
  }
  doelen() {
    const lijst = [],
      sm = this.spel(),
      V = this.leven();
    if (sm?.aan)
      for (const [id, g] of sm.gasten.G) {
        if (g.soort !== 'weg' && plek(g)) lijst.push(doel(g, g.soort, id, g.v?.maten));
      }
    if (V?.aan) {
      for (const g of V.mensen?.G || [])
        if (!g.weg) for (const p of g.L) lijst.push({ ...doel(p, 'loop', -2), pop: p, groep: g });
      for (const a of V.verkeer?.L || [])
        if (V.verkeer.aan !== false && Number.isFinite(a.x))
          lijst.push({
            ...doel({ x: a.x, y: a.auto?.g?.position.y, z: a.z, kijk: a.kijk }, a.fiets ? 'fiets' : 'auto', -2, a.maat),
            vx: a.vx,
            vz: a.vz,
            wagen: a,
          });
    }
    return lijst;
  }
  tik(dt) {
    if (this.vanaf && ver(this.vanaf, this.M.U.uOog.value) > 25) this.toon();
    this.wacht = Math.max(0, this.wacht - dt);
    for (const [p, duur] of this.herstel) {
      if (duur > dt) this.herstel.set(p, duur - dt);
      else {
        this.herstel.delete(p);
        p.hp = 100;
        if (p === this) this.melding(t('Je kunt weer verder.'), 2000);
      }
    }
    const sm = this.spel();
    if (!sm?.aan) {
      this.gezien.clear();
      this.herhaal.length = 0;
      return;
    }
    for (const id of this.gezien.keys()) if (!sm.gasten.G.has(id)) this.gezien.delete(id);
    for (const item of this.herhaal) if ((item.t -= dt) <= 0) sm.lijn.stuurTreffer(item.b);
    if (this.herhaal.length) this.herhaal = this.herhaal.filter((item) => item.t > 0);
  }
  raak(q) {
    const { x, y, z, doelwit: d } = q;
    if (q.los || !plek(q)) return;
    const b = { x, y, z, n: ++this.nr, wapen: q.puls ? 'puls' : q.raket ? 'raket' : 'kanon', id: d?.id ?? -1 };
    // Wie te voet is heeft de hoogtekaart mogelijk nog niet ingeladen.
    // Geef ook dan door dat het om een pand ging.
    if (!d && y >= 0) {
      const dak = this.M.dakhoogte(x, z);
      if (dak > 1.5 && y <= dak + 0.5) {
        b.id = -3;
        if (q.raket) b.puin = losPand(this.M, x, z);
      }
    }
    if (d?.id === -2) {
      const p = d.wagen || d.pop;
      p.hp = Math.max(0, (p.hp ?? 100) - SCHADE[b.wapen]);
      if (d.groep) {
        d.groep.stil = p.hp ? 1 : 5;
        if (!p.hp) this.herstel.set(p, 5);
      } else if (!p.hp) {
        p.herstel = 8;
        if (p.auto?.g) p.auto.g.scale.y = 0.45;
      }
    } else this.verwerk(b);
    const sm = this.spel();
    if (sm?.aan && sm.metMensen !== false) {
      sm.lijn.stuurTreffer(b);
      this.herhaal.push({ b, t: 0.12 });
    }
  }
  hoor(id, bericht) {
    const b = keurTreffer(bericht),
      sm = this.spel();
    if (!sm?.aan || !b || id === sm.id || b.id === id) return;
    const soort = SOORTEN[sm.lijn.laatste.get(id)?.[0]];
    if (b.wapen === 'puls' ? soort !== 'chinook' || !sm.saldi.get(id)?.puls : soort !== 'f35') return;
    // Stuur elke inslag tweemaal over de onbetrouwbare lijn. Bewaar ook het
    // volgnummer van laat binnengekomen treffers, zonder oude opnieuw te tellen.
    let rij = this.gezien.get(id);
    if (!rij) this.gezien.set(id, (rij = { top: 0, nrs: new Set() }));
    if (rij.nrs.has(b.n) || b.n <= rij.top - 128) return;
    rij.top = Math.max(rij.top, b.n);
    rij.nrs.add(b.n);
    for (const n of rij.nrs) if (n <= rij.top - 128) rij.nrs.delete(n);
    this.verwerk(b);
    this.beeld({ ...b, raket: b.wapen === 'raket', puls: b.wapen === 'puls', doelwit: b.id >= 0 || b.id === -2 });
  }
  verwerk(b) {
    if (b.id === -3) {
      const dak = this.M.dakhoogte(b.x, b.z);
      if (b.y >= 0 && b.y <= 120 && (!dak || b.y <= dak + 0.5)) {
        const { x, y, z } = b,
          r = b.wapen === 'raket' ? 4 : b.wapen === 'puls' ? 1.8 : 0.8;
        this.onthoud([{ x, y, z, r, puin: b.puin }]);
      }
      return;
    }
    const sm = this.spel();
    if (!sm?.aan || b.id < 0) return;
    const n = SCHADE[b.wapen];
    if (b.id === sm.id) {
      if (!this.vrij() || sm.lees().weg) return;
      const v = this.R.v,
        p = v?.pos || v || this.S;
      if (ver(b, { x: p.x, y: p.y ?? p.h ?? 0, z: p.z }) > (v?.lucht ? 50 : v ? 14 : 4)) return;
      if (v && v.soort !== 'parachute') {
        const s = this.schade()?.S;
        if (s?.aan && !v.total) s.erbij(v, n / 100, 0);
        return;
      }
      if (!this.hp) return;
      this.hp = Math.max(0, this.hp - n);
      if (!this.hp) this.herstel.set(this, 5);
      this.melding(
        this.hp ? t('Geraakt! Nog {0} levenspunten.', this.hp) : t('Geraakt! Je herstelt over 5 seconden.'),
        2500,
      );
    } else if (sm.id === 0) {
      const r = this.robots()?.R.find((q) => q.id === b.id);
      if (!r || ver(r, b) > 12 || r.hp === 0) return;
      r.hp = Math.max(0, (r.hp ?? 100) - n);
      if (!r.hp) {
        r.begin(r.sta(5));
        this.herstel.set(r, 5);
      }
    }
  }
}
