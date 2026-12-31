// De vrachtwagen en de motorfiets: de modellen kloppen met waar ze rijden en botsen, ze rijden elk op hun eigen manier, en
// wie van de motor stapt, zit er niet meer op.
//   node test/wegmodellen.mjs             rekenen en instappen als bezoeker, MOB=1 als telefoon
//   BEELD=0 node test/wegmodellen.mjs     alleen rekenen
//   node test/wegmodellen.mjs beeld       met plaatjes in werk/weg_*.jpg
import path from "path";
import assert from "node:assert/strict";
import { dorp } from "./dorp.mjs";
import { browser, luister, server, WERK } from "./gereedschap.mjs";
import { maakToestel } from "../src/rit.js";
import { laadWagen } from "../src/eigenwagens.js";
import { bemand, heeftModel, wegmodel } from "../src/wegmodellen.js";

const { MOB, BEELD } = process.env,
  DT = 1 / 60,
  M = dorp();
Object.assign(M, {
  vast: () => false,
  hinder: () => null,
  bodem: () => 1,
  ophoging: () => 0,
  schans: () => 0,
});
const v = await maakToestel(M, "auto", 0),
  meet = {};
assert.ok(
  heeftModel("auto") && !heeftModel("vrachtwagen"),
  "de vrachtwagen wordt pas geladen als je hem kiest",
);
for (const soort of ["auto", "motorfiets", "vrachtwagen"]) {
  await laadWagen(M, soort);
  v.wisselAuto(soort);
  if (soort !== "auto") {
    // het blik past binnen waar hij mee botst; spiegels en handen mogen uitsteken
    const { model } = v,
      p = model.delen.romp.getAttribute("a_p"),
      lang = [1e9, -1e9];
    let laag = 1e9;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i) * 0.00025;
      lang[0] = Math.min(lang[0], z);
      lang[1] = Math.max(lang[1], z);
      laag = Math.min(laag, p.getY(i) * 0.00025);
    }
    assert.ok(
      lang[0] > -v.voet[1] - 0.06 && lang[1] < v.voet[1] + 0.06,
      `${soort}: ${lang} is langer dan hij botst`,
    );
    assert.ok(
      laag > 0.1,
      `${soort}: iets steekt door de weg, ${laag.toFixed(2)}`,
    );
    assert.ok(
      Math.abs(model.assen[0][0] - model.assen[1][0] - v.wat.basis) < 0.03,
      "de assen kloppen niet",
    );
    const driehoeken = Object.entries(model.delen).reduce(
      (s, [n, g]) => s + (g.index.count / 3) * (n === "wiel" ? 2 : 1),
      0,
    );
    assert.ok(driehoeken < 60000, `${soort}: ${driehoeken} driehoeken`);
    assert.equal(wegmodel(soort), model);
  }
  v.neerzetten(0, 0, 0);
  v.motor = true;
  Object.assign(v.in, { gas: 1, rem: 0, stuur: 0, hand: 0, turbo: 0 });
  let t = 0;
  for (; t < 60 && v.v < 50 / 3.6; t += DT) v.tik(DT);
  for (let i = 0; i < 60 * 40; i++) v.tik(DT);
  const top = v.v * 3.6,
    toeren = v.toeren;
  // remmen vanaf 50
  v.v = 50 / 3.6;
  const z = v.z;
  Object.assign(v.in, { gas: 0, rem: 1 });
  for (let i = 0; i < 1200 && v.v > 0.2; i++) v.tik(DT);
  meet[soort] = { naar50: t, top, rem: z - v.z, toeren };
  // hij valt niet om van een bocht
  v.neerzetten(0, 0, 0);
  Object.assign(v.in, { gas: 0.5, rem: 0, stuur: 1 });
  for (let i = 0; i < 300; i++) v.tik(DT);
  assert.ok(Math.abs(v.kast.rotation.z) < 0.5 && Number.isFinite(v.x), soort);
  if (soort === "motorfiets") {
    assert.ok(v.rijder.visible);
    bemand(v, false);
    assert.equal(v.rijder.visible, false);
    // het voorwiel hangt aan het balhoofd en staat op de weg
    v.neerzetten(0, 0, 0);
    v.stuur = 0;
    v.kast.rotation.set(0, 0, 0);
    v.kast.position.set(0, 0, 0);
    v.wielen[0].n.rotation.y = 0;
    v.g.updateMatrixWorld(true);
    const e = v.wielen[0].w.matrixWorld.elements;
    assert.ok(
      Math.abs(e[14] + 0.76) < 0.01 && Math.abs(e[13] - 0.32) < 0.01,
      `voorwiel op ${e[13]}, ${e[14]}`,
    );
  } else assert.equal(v.rijder || null, null);
}
console.table(meet);
assert.ok(
  meet.motorfiets.naar50 < meet.vrachtwagen.naar50 / 2,
  "de motor is niet vlotter dan de vrachtwagen",
);
assert.ok(
  meet.vrachtwagen.naar50 > 4 && meet.vrachtwagen.naar50 < 9,
  "de vrachtwagen trekt raar op",
);
assert.ok(
  meet.vrachtwagen.top > 85 && meet.vrachtwagen.top < 100,
  "de vrachtwagen rijdt niet zoals het hoort",
);
assert.ok(
  meet.vrachtwagen.rem > meet.auto.rem * 1.2,
  "de vrachtwagen remt even hard als de auto",
);
assert.ok(
  meet.vrachtwagen.toeren < 2700,
  "een diesel draait geen " + meet.vrachtwagen.toeren,
);
console.log("het rekenwerk klopt");
if (BEELD === "0") process.exit();

const s = await server(),
  b = await browser(),
  p = await (
    await b.newContext(
      MOB
        ? {
            viewport: { width: 844, height: 390 },
            isMobile: true,
            hasTouch: true,
          }
        : { viewport: { width: 1200, height: 675 } },
    )
  ).newPage(),
  fouten = [],
  beelden = process.argv.includes("beeld"),
  beeld = (n) => p.evaluate((n) => __frame(n), n);
p.on("pageerror", (e) => fouten.push(e.message));
luister(p);
await p.addInitScript(() => {
  let rij = [],
    t = 0;
  window.requestAnimationFrame = (f) => rij.push(f);
  window.__frame = (n = 1) => {
    for (let i = 0; i < n; i++) {
      t += 33;
      const l = rij;
      rij = [];
      for (const f of l) f(performance.now() + t);
      window.__md?.M.R.getContext().finish();
    }
  };
  try {
    localStorage.setItem("md_kw", '"midden"');
    localStorage.setItem("md_geluid", "false");
  } catch {}
});
// van buiten: [vooruit, rechts, hoogte, kijkrichting vanaf het voertuig, omhoog, beeldhoek]
const foto = async (naam, plek) => {
  if (!beelden) return;
  const bewaar = {
    path: path.join(WERK, `weg_${MOB ? "mob_" : ""}${naam}.jpg`),
    quality: 90,
    type: "jpeg",
    timeout: 120000,
  };
  await beeld(8);
  if (!plek) return p.screenshot(bewaar);
  await p.evaluate(([v, r, oog, draai, op, hoek = 45]) => {
    const { M, R } = __md,
      w = R.v || R.vloot.auto,
      k = w.kijk,
      x = w.x - Math.sin(k) * v + Math.cos(k) * r,
      z = w.z - Math.cos(k) * v - Math.sin(k) * r;
    document.querySelector("#hud")?.setAttribute("hidden", "");
    for (let i = 0; i < 14; i++)
      M.teken(x, oog, z, k + draai, op, 0.03, { fov: hoek });
    M.R.getContext().finish();
  }, plek);
  await p.locator("canvas").first().screenshot(bewaar);
};
await p.goto(`${s.url}?modus=sandbox`);
await p.waitForFunction(
  () => window.__md?.M.compleet && __md.R.vloot.auto,
  null,
  { timeout: 90000, polling: 100 },
);
await p.evaluate(() => document.querySelector("#b_auto").click());
await p.waitForFunction(() => __md.R.v?.soort === "auto", null, {
  timeout: 60000,
  polling: 100,
});
await beeld(2);
const PLEKKEN = {
  motorfiets: {
    links: [0.15, -3.1, 1.05, -Math.PI / 2, -0.09],
    voor: [2.3, 1.5, 1.15, 2.55, -0.14],
    rechts: [-0.1, 2.0, 0.75, Math.PI / 2, -0.09],
    achter: [-2.3, 1.2, 1.35, 0.48, -0.2],
  },
  vrachtwagen: {
    links: [0.2, -8.5, 1.8, -Math.PI / 2, -0.02],
    voor: [6.6, 4.2, 1.8, 2.55, -0.03],
    neus: [5.2, 0.9, 1.6, 2.95, 0.0],
    achter: [-7, 3.6, 1.9, 0.5, -0.03],
    wiel: [-1.2, -2.6, 0.8, -1.35, -0.12],
  },
};
for (const soort of ["motorfiets", "vrachtwagen"]) {
  await p.evaluate((n) => document.querySelector("#k_" + n).click(), soort);
  await p.waitForFunction(
    (n) => __md.R.v?.variant === n && !__md.R.wacht,
    soort,
    { timeout: 60000, polling: 100 },
  );
  await beeld(3);
  for (const [n, plek] of Object.entries(PLEKKEN[soort]))
    await foto(`${soort}_${n}`, plek);
  // elke camera, ook van binnen
  for (const c of beelden ? ["achter", "stuur", "kap", "wiel"] : ["stuur"]) {
    await p.evaluate((c) => __md.R.camera(c), c);
    const helm = await p.evaluate(() => __md.R.v.helm?.visible);
    if (soort === "motorfiets")
      assert.equal(
        helm,
        c !== "stuur",
        "de helm hoort alleen van buiten in beeld, camera " + c,
      );
    await foto(`${soort}_cam_${c}`);
    await beeld(2);
  }
  // rijden in een bocht
  await p.evaluate(() => {
    const { v } = __md.R;
    v.v = 11;
    for (let i = 0; i < 12; i++) {
      Object.assign(v.in, { gas: 0.4, stuur: 1, rem: 0, hand: 0, tempo: null });
      v.tik(1 / 60);
    }
  });
  if (beelden) {
    const st = [7, 0.4, 1.3, Math.PI - 0.05, -0.05, 40];
    await p.evaluate(([v, r, oog, draai, op, hoek]) => {
      const { M, R } = __md,
        w = R.v,
        k = w.kijk;
      for (let i = 0; i < 14; i++)
        M.teken(
          w.x - Math.sin(k) * v + Math.cos(k) * r,
          oog,
          w.z - Math.cos(k) * v - Math.sin(k) * r,
          k + draai,
          op,
          0.03,
          {
            fov: hoek,
          },
        );
      M.R.getContext().finish();
    }, st);
    await p
      .locator("canvas")
      .first()
      .screenshot({
        path: path.join(WERK, `weg_${soort}_bocht.jpg`),
        quality: 90,
        type: "jpeg",
        timeout: 120000,
      });
  }
  await p.evaluate(() => {
    const { v } = __md.R;
    v.v = v.vz = v.draai = 0;
    for (const k in v.in) v.in[k] = 0;
  });
}
await p.evaluate(() => document.querySelector("#k_motorfiets").click());
await p.waitForFunction(() => __md.R.v?.variant === "motorfiets", null, {
  timeout: 60000,
  polling: 100,
});
await beeld(2);
await p.evaluate(() => ((__md.R.v.v = 0), __md.R.stapUit()));
await beeld(2);
assert.equal(
  await p.evaluate(() => __md.R.vloot.auto.rijder.visible),
  false,
  "er zit nog iemand op de motor",
);
await foto("motorfiets_leeg", [0.4, -2.4, 1.2, -Math.PI / 2, -0.16]);
assert.deepEqual(fouten, []);
await b.close();
s.stop();
console.log("goed");
