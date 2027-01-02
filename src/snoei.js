// Rekent niet uit waar onzichtbare dingen staan. Drie van de vier onderdelen in de wereld zijn op enig moment verborgen: toestellen
// die je niet gebruikt, mensen die er niet zijn, stukken dorp die te ver weg zijn. Three.js rekent die anders elk beeld door.
import { Object3D } from 'three';

const gewoon = Object3D.prototype.updateMatrixWorld;

function bij(o, moet) {
  // een onderdeel met een eigen manier houdt die
  if (o.updateMatrixWorld !== gewoon) return o.updateMatrixWorld(moet);
  stap(o, moet);
}
function stap(o, moet) {
  if (o.matrixAutoUpdate) o.updateMatrix();
  if (o.matrixWorldNeedsUpdate || moet) {
    if (o.matrixWorldAutoUpdate) {
      if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
      else o.matrixWorld.copy(o.matrix);
    }
    o.matrixWorldNeedsUpdate = false;
    moet = true;
  }
  const kinderen = o.children;
  for (let i = 0; i < kinderen.length; i++) {
    const k = kinderen[i];
    if (k.visible) bij(k, moet);
    // verschoof er iets terwijl hij weg was, dan klopt hij weer zodra je hem ziet
    else if (moet) k.matrixWorldNeedsUpdate = true;
  }
}
/** voortaan slaat deze wereld bij het tekenen over wat verborgen is */
export function snoei(wereld) {
  wereld.updateMatrixWorld = (moet) => stap(wereld, moet);
}
/** toch alles, voor wie wil weten waar iets verborgens staat */
export const alles = (wereld) => gewoon.call(wereld, true);
