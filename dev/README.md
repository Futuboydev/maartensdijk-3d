# Werkplaats

Voer in de hoofdmap één keer `npm ci` uit. Start daarna met `node dev/start.mjs` en open
[de werkplaats](http://127.0.0.1:8081/dev/). Stop met Ctrl+C. Er wordt niets naar public geschreven.

Online staat de werkplaats naast het spel, onder `dev/`. Je komt er met **Meer → Werkplaats** en gaat terug met **Terug naar het
spel**. `npm run build` zet hem in `public/dev/`, dus Netlify en GitHub Pages nemen hem vanzelf mee, ook als de site in een submap
staat. Gebruik daarom in deze map geen adressen die met een `/` beginnen. `node test/werkplaats.mjs` loopt de hele weg na.

Kies een startplek en klik op een voertuig. Sleep voor de kijkrichting of kies Draaien.
Met het muiswiel zoom je in en uit. Besturen zet de camera achter het voertuig.
Klik op het 3D-beeld om met WASD te bewegen. Op een aanraakscherm sleep je links om te bewegen, rechts om te kijken.
Bij Vrij vliegen, vliegtuigen en helikopters houd je Hoger of Lager vast; in het 3D-beeld gebruik je spatie en Shift.
Met Tab en spatie of Enter bedien je de knoppen.
Een andere startplek kiezen herstart het gekozen voertuig. Bij te weinig ruimte kun je de weilanden proberen.

De keuzelijst gebruikt CAMERA en VORMEN. De parachute heeft een sprong nodig en staat daarom niet los in het menu.
Gebruik bij de maaier, hark, balenpers, maïshakselaar en beide kippers de knop **Animatie** om de bewegende delen te bekijken.
Bij de maïshakselaar en gele kipper kun je onder **Onderdelen testen** ook de uitwerppijp, klep, maïsbek, trommels, bak en
vulling afzonderlijk instellen. Een schuif stopt de automatische animatie; met **Animatie** ga je terug naar de automatische
demonstratie. De schuiven tonen de handmatige doelstand. De vulling is alleen een voorbeeld en wordt niet gelost.
Bij een gekozen voertuig, fiets of werktuig toont **Modelgegevens** hoeveel modeldriehoeken en losse delen nu ingeschakeld zijn.
Klap het overzicht open voor de aantallen per modeldeel, bijvoorbeeld de vier trommels of vier kipperwielen.
De getallen tellen herhaalde onderdelen mee; schaduw, effecten en het dorp tellen niet mee. De voorbeeldvulling telt
alleen mee als die zichtbaar is. Delen buiten de camera tellen wel mee. Dit is geen FPS-meting of telling van de tekenopdrachten.
Deze demonstratie bewerkt het weiland niet. Verplaats de tijdschuif om het dorp met het echte spellicht van ochtend,
middag, avond of nacht te bekijken. De klok staat hierbij stil; de spelvoortgang verandert niet. Voor een lichtere weergave kun je
[de lage stand](http://127.0.0.1:8081/dev/?kwaliteit=laag) openen.

## Verbeterpunten

Kies **Dorpskaart openen**. Blauw geeft je positie aan. Klik op de kaart om boven die plek te vliegen.
Kies een geel nummer of de omschrijving onder de kaart om terug te gaan naar een opgeslagen punt.
Met Escape sluit je de kaart zonder te springen.

Ga naar de plek en beschrijf kort wat beter kan. Kies **Markeer huidige plek**. Klik later op de omschrijving om
met de vrije camera terug te gaan. Vanuit de vrije camera blijft ook de kijkhoek en hoogte bewaard.
Met × verwijder je het punt. De lijst staat alleen in deze browser op dit lokale adres.
Gebruik geen namen, kentekens of huisnummers.
De werkplaats gebruikt geen opgeslagen spelvoortgang.

## Controleren

Installeer zo nodig Chromium met `npx playwright install chromium`.
Voer `node dev/controle.mjs` uit om de werkplaats te bundelen en de drie onderstaande tests te draaien.
De controle stopt bij de eerste fout en schrijft niets naar public.

Met `node dev/tabbladen.mjs` controleer je gelijktijdig opslaan en verwijderen in twee tabbladen.
De opdracht `node dev/test.mjs` test de bediening met vervangers voor motor, rit en fiets.
Met `node dev/modellen.mjs` test je per werktuig 100 animatiestappen met de echte modelbestanden. De proef voor de gele kipper
controleert ook de gevouwen zijwanden van de vier meter hoge bak, de schuine staanders, de gele buitenkant en het staal binnenin, het rode onderstel, de steunpoot en de vier brede banden.
De hakselaarproef meet de echte grote voorbanden, hoge cabine, zeven maïspunten, vier vrijstaande trommels en de aansluiting
van de uitwerppijp op voet en klep. Dit zijn vorm- en materiaalcontroles, geen vergelijking van foto’s.
Start voor de echte 3D-proef eerst de werkplaats en voer in een tweede terminal `node dev/dorp.mjs` uit.
Met `DEV_KWALITEIT=midden node dev/dorp.mjs` doorloop je dezelfde keuzes op stand Normaal. De test meldt per keuze het aantal driehoeken. Op een trage testmachine kan bijvoorbeeld `DEV_WACHT=240000` de wachttijd per browserstap verlengen.
Met `node dev/driehoekmeting.mjs` meet je op dezelfde startplek in Normaal, zomer om 16:00, per voertuig 30 aanloopbeelden en 30 meetbeelden. De proef meldt minimum, mediaan, maximum en het aantal beelden boven 450.000. Bijvoorbeeld `node dev/driehoekmeting.mjs Maïshakselaar "Gele kipper"` voor alleen deze twee. De teller is die van de werkplaats, inclusief de tekenstappen van het dorpsbeeld; het is geen FPS-meting of harde prestatiecheck.
Voer met dezelfde server ook `node dev/oogstbediening.mjs` uit: dit controleert alle oogstschuiven met aanraking,
terugkeren naar beide machines en behoud van een bestaande spelstand op een nagebootste telefoon.
Controleer ook zelf dat de wielen of rotors bewegen, de camera om het model draait en de seizoenen zichtbaar wisselen.
