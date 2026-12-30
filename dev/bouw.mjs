// Zet de werkplaats naast het spel in public/dev/. Hoort bij npm run build, dus Netlify en GitHub Pages nemen hem vanzelf mee.
import { build } from 'esbuild';
import { bouwopties } from './bouwopties.mjs';

await build({ ...bouwopties, write: true, minify: true, legalComments: 'none' });
console.log('Werkplaats in public/dev/');
