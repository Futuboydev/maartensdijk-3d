// Hoe een brand zich uitbreidt als niemand blust: stuk voor stuk, van een plek die al hard brandt naar de plek ernaast, liefst met de
// wind mee. Er zit een grens op, en water zet het stil. Bosbrand.js en blus.js gebruiken dit; het weet niets van beeld of geluid.

import { afstand2Batch } from './afstandwasm.js';

export const WIND = [0.91, 0.41]; // de rook waait dezelfde kant op

export class Brandgroei {
  /**
   * op = { eerst = zoveel seconden gebeurt er niets, om = dan om de zoveel seconden een stuk erbij, stil = zo lang wacht het na water,
   * buur = zo ver springt het vuur, heet = zo hard moet de buur branden }; plekken = [{ x, z }] waar het heen kan, om het midden [0, 0]
   */
  constructor(plekken, op) {
    Object.assign(this, op);
    this.over = [...plekken];
    this.wacht = op.eerst;
    this.erbij = 0;
  }
  /** er valt water op het vuur */
  water() {
    this.wacht = Math.max(this.wacht, this.stil);
  }
  /**
   * Een beeld verder. vuur = [{ x, z, k }] wat er brandt, mag(plek) = kan het daar branden. Geeft de plek waar het nu overslaat, of
   * niets. Een plek waar het niet mag blijft op de lijst: misschien is dat stuk land nog niet geladen of staat er net een auto.
   */
  tik(dt, vuur, mag) {
    if (!this.over.length || (this.wacht -= dt) > 0) return null;
    this.wacht = this.om;
    const heet = vuur.filter((v) => v.k >= this.heet),
      ver = (p) => Math.hypot(p.x, p.z) - 0.35 * (p.x * WIND[0] + p.z * WIND[1]);
    const x = heet.map((v) => v.x), z = heet.map((v) => v.z);
    const kan = this.over
      .filter((p) => this.buur > 0 && afstand2Batch(x, z, p.x, p.z).some((d) => d < this.buur * this.buur) && mag(p))
      .sort((a, b) => ver(a) - ver(b))[0];
    if (!kan) return null;
    this.over.splice(this.over.indexOf(kan), 1);
    this.erbij++;
    return kan;
  }
}
/** plekken om het midden, overal even dicht, als de pitten van een zonnebloem: pit nummer van tot tot, afstand = hoe ver uit elkaar */
export function pitten(van, tot, afstand) {
  return Array.from({ length: tot - van }, (_, j) => {
    const i = van + j,
      r = afstand * Math.sqrt(i + 0.4),
      w = i * 2.39996;
    return { x: Math.cos(w) * r, z: Math.sin(w) * r };
  });
}
