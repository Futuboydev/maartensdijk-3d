// Meet de echte modelgeometrie, niet alleen de opgegeven maten of het aantal driehoeken.
import assert from 'node:assert/strict';
import { stofNr } from '../src/voertuig.js';

function punten(deel, stof) {
  const pos = deel.getAttribute('a_p'),
    mat = deel.getAttribute('a_m');
  return Array.from({ length: pos.count }, (_, i) => i)
    .filter((i) => stof === undefined || mat.getX(i) === stof)
    .map((i) => [pos.getX(i), pos.getY(i), pos.getZ(i)].map((v) => v * 0.00025));
}

function grens(ps, as) {
  assert.ok(ps.length > 0, 'modeldeel zonder hoekpunten');
  const rij = ps.map((p) => p[as]);
  return [Math.min(...rij), Math.max(...rij)];
}

function maat(ps, as) {
  const [min, max] = grens(ps, as);
  return max - min;
}

// x is dwars, y omhoog en -z vooruit in het ingeladen voertuigmodel.
export function controleerHakselvorm(model) {
  const d = model.delen,
    rubber = stofNr('rubber'),
    voor = punten(d.voorwiel, rubber),
    achter = punten(d.achterwiel, rubber);
  for (const [naam, band, breed] of [
    ['voor', voor, 0.6],
    ['achter', achter, 0.4],
  ]) {
    const straal = model.wielen[naam][2];
    assert.ok(maat(band, 0) >= breed, naam + 'wiel: band te smal');
    for (const as of [1, 2]) {
      const [min, max] = grens(band, as);
      assert.ok(Math.abs(min + straal) < 0.05 && Math.abs(max - straal) < 0.05, naam + 'wiel: onjuiste straal');
    }
  }
  assert.ok(maat(voor, 1) > maat(achter, 1) + 0.4, 'grote voorwielen');
  assert.ok(model.wielen.voor[0] - model.wielen.achter[0] > 2.5, 'afstand tussen de twee assen');

  const glas = punten(d.glas),
    [onder, boven] = grens(glas, 1);
  assert.ok(onder < 2 && boven > 3.3 && boven - onder > 1.4, 'hoge cabine met ramen');
  assert.ok(maat(glas, 0) > 1.5 && maat(glas, 2) > 1.8, 'cabine heeft brede voor- en zijruiten');
  assert.ok(grens(punten(d.hakselaar), 1)[1] > boven + 0.1, 'cabinedak ontbreekt');

  const bek = punten(d.bek);
  assert.ok(Math.abs(maat(bek, 0) - model.breed) < 0.25, 'maïsbek heeft niet de opgegeven breedte');
  assert.ok(model.breed >= 4.4 && model.breed <= 4.7, 'zesrijige maïsbek');
  // Zes rijen tussen zeven uitstekende punten: controleer de werkelijke uiteinden.
  for (let i = 0; i < 7; i++) {
    const x = ((i - 3) * (model.breed - 0.24)) / 6;
    assert.ok(
      bek.some((p) => Math.abs(p[0] - x) < 0.17 && p[1] < -0.5 && p[2] < -1.65),
      'maïspunt ' + (i + 1),
    );
  }
  const trommel = punten(d.trommel),
    diameter = maat(trommel, 0),
    plaatsen = model.trommels.map((p) => p[1]).sort((a, b) => a - b);
  assert.equal(plaatsen.length, 4, 'vier trommels');
  assert.ok(diameter > 0.8 && maat(trommel, 1) > 0.7, 'trommel met messen');
  for (let i = 0; i < plaatsen.length; i++) {
    assert.ok(Math.abs(plaatsen[i]) + diameter / 2 < maat(bek, 0) / 2, 'trommel buiten de maïsbek');
    if (i) assert.ok(plaatsen[i] - plaatsen[i - 1] > diameter, 'trommels raken elkaar');
  }

  const pijp = punten(d.pijp),
    [eind, hoogte] = model.eind;
  assert.ok(
    pijp.some((p) => Math.hypot(p[0], p[1], p[2]) < 0.2),
    'pijp sluit niet aan op haar voet',
  );
  assert.ok(
    pijp.some((p) => Math.hypot(p[0], p[1] - hoogte, p[2] + eind) < 0.25),
    'uitwerpopening sluit niet aan op de klep',
  );
  assert.ok(maat(pijp, 2) > 4 && model.voet[1] + hoogte > 4.4, 'lange hoge uitwerppijp');
  const klep = punten(d.uitwerpklep);
  assert.ok(maat(klep, 2) > 0.3 && maat(klep, 0) > 0.25, 'uitwerpklep ontbreekt');
}
