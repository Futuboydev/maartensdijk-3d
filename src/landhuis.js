// De landhuizen Eyckenstein en Rustenhoven met het koetshuis. Gemaakt in bouw/landhuis.py, getekend met het materiaal van het
// dorp. Ze horen bij het land buiten het dorp en worden daarmee geladen.
export async function landhuizen(M) {
  const { delen } = await M.L.json('landhuis.json');
  for (const b of await M.L.bin('landhuis.bin', delen)) M.blok(b);
}
