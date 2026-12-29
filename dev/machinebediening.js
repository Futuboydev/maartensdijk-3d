import { proefstanden, proefwaarden } from './machineproef.js';

export function machinebediening(vak, bank, animatie) {
  let model;
  function toon(item) {
    model = item?.model;
    vak.replaceChildren();
    vak.hidden = !proefstanden(model).length;
    if (vak.hidden) return;
    const kop = document.createElement('h2');
    kop.textContent = 'Onderdelen testen';
    vak.append(kop);
    const knoppen = [];
    const verversers = [];
    function verzend() {
      const waarden = Object.fromEntries(knoppen.map((k) => [k.name, Number(k.value)]));
      animatie.setAttribute('aria-pressed', 'false');
      bank.handmatig(waarden);
    }
    for (const [sleutel, naam, min, max, begin, eenheid] of proefstanden(model)) {
      const label = document.createElement('label');
      label.textContent = naam + ' ';
      const waarde = document.createElement('span');
      waarde.setAttribute('aria-hidden', 'true');
      label.append(waarde);
      const k = document.createElement('input');
      Object.assign(k, { type: 'range', name: sleutel, min, max, step: 1, value: begin });
      k.setAttribute('aria-label', naam);
      const ververs = () => {
        waarde.textContent = k.value + eenheid;
        k.setAttribute('aria-valuetext', waarde.textContent);
      };
      k.oninput = () => {
        ververs();
        verzend();
      };
      ververs();
      label.append(k);
      vak.append(label);
      knoppen.push(k);
      verversers.push(ververs);
    }
    const rust = document.createElement('button');
    rust.type = 'button';
    rust.textContent = 'Beginstand onderdelen';
    rust.onclick = () => {
      const waarden = proefwaarden(model);
      for (const k of knoppen) k.value = waarden[k.name];
      for (const ververs of verversers) ververs();
      verzend();
    };
    vak.append(rust);
  }
  return { toon };
}
