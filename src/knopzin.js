// Wat je moet indrukken, in een zin. Op een telefoon staat de naam op de knop zelf, dus dan hoort hier dezelfde naam.
import { t } from './taal.js';

/** klus = heeft tik en pad(), naam = wat er op de knop staat, toetsen = [op het toetsenbord, op de controller] */
export function knopzin({ tik, pad }, naam, [toets, knop] = ['E', 'RB']) {
  return tik ? t('Tik op {0}.', t(naam)) : t('{0}: druk op {1}.', t(naam), pad?.() ? knop : toets);
}

/** de naam onder het plaatje op een ronde knop; alleen schrijven als er iets verandert */
export function opKnop(knop, naam) {
  const el = knop.querySelector('small'),
    tekst = naam ? t(naam) : '';
  if (el && el.textContent !== tekst) el.textContent = tekst;
}
