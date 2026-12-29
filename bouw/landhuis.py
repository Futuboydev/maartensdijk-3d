"""De landhuizen Eyckenstein en Rustenhoven, met het koetshuis.

python bouw/landhuis.py            maakt public/data/landhuis.bin en landhuis.json, een minuut werk

De vormen staan in eyckenstein.py en rustenhoven.py, het gereedschap in bouwstenen.py. De lanen, heggen en bomen eromheen staan in
landgoed.py. src/landhuis.js laadt de blokken; de eenvoudige versies van deze panden slaat buiten.py over.
"""

import eyckenstein
import rustenhoven
from bouwstenen import BK, schrijf
from paden import SITE

if __name__ == "__main__":
    eyckenstein.bouw(0)
    rustenhoven.bouw(1)
    rustenhoven.koetshuis(2)
    schrijf("landhuis", SITE)
