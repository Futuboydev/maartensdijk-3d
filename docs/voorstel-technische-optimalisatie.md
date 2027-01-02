# Voorstel aan Wim: tijdelijke featurepauze en technische optimalisatie

Wim, laten we tijdelijk stoppen met nieuwe voertuigen, missies, interieurs en andere uitbreidingen. De wereld is inmiddels groot genoeg om eerst de architectuur, techniek en speelbaarheid grondig te verbeteren. Bestaande functionaliteit en zeer hoge beeldkwaliteit blijven behouden.

## Aanpak

1. Meet een reproduceerbare baseline op desktop en mobiel: FPS, frametimes (p95/p99), haperingen, CPU/GPU, geheugen, laad- en voertuigwisseltijden.
2. Audit de gehele repository: renderloop, Three.js/WebGL, wereldopbouw, verkeer, robots, fysica, assets en multiplayer.
3. Optimaliseer rendering via batching, instancing, zichtbaarheid en hergebruik van resources zonder zichtbare kwaliteitsvermindering.
4. Verplaats gemeten rekenhotspots naar C++/WebAssembly waar dit aantoonbaar sneller is; gebruik SIMD, gebatchte typed arrays en JS-fallback. Behoud JS voor UI en browserintegratie.
5. Onderzoek Web Workers, asynchroon laden, caching, preloading en WebGPU met compatibele fallback. Voorkom blokkades van de hoofdthread.
6. Vergelijk voor/na met vaste routes, screenshots, alle seizoenen en dagdelen, voertuigen, landbouw, vliegen en multiplayer. Geen lagere resolutie, zichtafstand, schaduwkwaliteit of details.
7. Hervat uitbreidingen pas na gezamenlijke evaluatie door Wim en Leendert.

## Streefwaarden (geen garanties)

- FPS verdubbelen.
- Haperingen met 75% verminderen.
- Laadtijden halveren.
- Geen visueel kwaliteitsverlies of verlies van gameplay.

## Afspraken voor alle agents

Tijdens de voorgestelde fase uitsluitend technische optimalisatie, noodzakelijke bugfixes en tests. Geen nieuwe features. Werk in kleine PR's met meetresultaten en regressietests. Pas AGENTS.md na gezamenlijke goedkeuring aan. De bestaande C++-richtlijn blijft gelden; het percentage C++ is geen doel op zich.

De eerdere analyse betrof belangrijke bronbestanden, niet een volledige audit of live profiling. Alle prestatiedoelen moeten nog worden gevalideerd. Dit document is een voorstel ter goedkeuring, geen reeds ingevoerde ontwikkelpauze.
