// Volgorde van de trekkers in het menu én op de lijn bij samen spelen. De eerste twee nummers blijven gelijk.
export const TREKKERS = ['klein', 'groot', 'akkerpro', 'ultra', 'vierwieler'];
export const TREKKERNAMEN = {
  klein: 'De oude trekker',
  groot: 'De grote trekker',
  akkerpro: 'Akkerpro-trekker',
  ultra: 'Ultra-trekker',
  vierwieler: 'De vierwielgestuurde trekker',
};

// De beloningen zijn afgeleid van de opgeslagen missies, ook voor bestaande spelers.
export function trekkerVrij(vorm, kas) {
  if (!TREKKERS.includes(vorm)) return false;
  if (kas.sandbox || TREKKERS.indexOf(vorm) < 2) return true;
  // voor wie genoeg sterren haalt met loonwerk, zie Progressie.loonwerk
  if (vorm === 'vierwieler') return kas.voltooid('vakman');
  return kas.voltooid('balen') && (vorm === 'akkerpro' || kas.stand.gelekipper >= 1);
}
export function volgendeTrekker(vorm, kas) {
  const vrij = TREKKERS.filter((v) => trekkerVrij(v, kas));
  return vrij[(vrij.indexOf(vorm) + 1) % vrij.length];
}
