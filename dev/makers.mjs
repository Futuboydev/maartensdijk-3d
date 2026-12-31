// Telt per GitHub-account hoeveel pull requests zijn samengevoegd, en zet dat in public/data/makers.json voor het startscherm. Draait
// bij het publiceren van de site, dus na elke samenvoeging. De browser van een bezoeker praat nooit zelf met GitHub en ziet geen
// token. Lukt het niet, dan gaat de site gewoon online zonder ranglijst.
//   node dev/makers.mjs            GITHUB_REPOSITORY=eigenaar/naam voor een fork, GITHUB_TOKEN mag maar hoeft niet
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const HOEVEEL = 10, // zoveel namen gaan er mee
  PER = 100,
  HOOGSTENS = 60; // bladzijden

/** alle samengevoegde pull requests, gelezen per bladzijde; haal = fetch */
export async function gevoegd(repo, { haal = fetch, token } = {}) {
  const uit = [];
  for (let blad = 1; blad <= HOOGSTENS; blad++) {
    const r = await haal(`https://api.github.com/repos/${repo}/pulls?state=closed&per_page=${PER}&page=${blad}`, {
      headers: { accept: 'application/vnd.github+json', ...(token && { authorization: `Bearer ${token}` }) },
      signal: AbortSignal.timeout(20000),
    });
    if (!r.ok) throw new Error(`GitHub zegt ${r.status}`);
    const L = await r.json();
    uit.push(...L.filter((p) => p.merged_at));
    if (L.length < PER) return uit;
  }
  // een halve telling is geen ranglijst
  throw new Error('meer pull requests dan verwacht');
}
/** de meeste eerst; bots en verwijderde accounts tellen niet mee */
export function ranglijst(pulls, op = new Date()) {
  const n = new Map();
  for (const { user } of pulls)
    if (user?.type === 'User' && user.login !== 'ghost') n.set(user.login, (n.get(user.login) || 0) + 1);
  return {
    op: op.toISOString(),
    makers: [...n]
      .map(([naam, aantal]) => ({ naam, aantal }))
      .sort((a, b) => b.aantal - a.aantal || a.naam.localeCompare(b.naam))
      .slice(0, HOEVEEL),
  };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const repo = process.env.GITHUB_REPOSITORY || 'futuboydev/maartensdijk-3d';
  try {
    const R = ranglijst(await gevoegd(repo, { token: process.env.GITHUB_TOKEN }));
    await writeFile(new URL('../public/data/makers.json', import.meta.url), JSON.stringify(R));
    console.log('Ranglijst: ' + R.makers.map((m) => `${m.naam} ${m.aantal}`).join(', '));
  } catch (e) {
    console.warn('Geen ranglijst: ' + e.message);
  }
}
