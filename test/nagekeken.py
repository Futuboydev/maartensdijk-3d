"""Controleer de gebouwen uit bouw/nagekeken.py en bouw/anders.py, ook in de gebouwde hoogte- en botsingskaart."""

import gzip
import json
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

import cv2
from shapely.geometry import Polygon, box

WORTEL = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(WORTEL / "bouw"))
import anders
import nagekeken

DATA = WORTEL / "public" / "data"


def voet(rij):
    """de plattegrond van een aangevuld gebouw in vierkante meters"""
    return sum(Polygon(list(zip(r[::3], r[1::3]))).area for r, in rij[5]) / 10000


class Nagekeken(unittest.TestCase):
    def test_vlakken(self):
        alles = nagekeken.aanvulling([], anders.GESLOOPT)
        self.assertEqual(
            len({r[0] for r in alles}), len(alles), "twee gebouwen met dezelfde naam krijgen hetzelfde dak"
        )
        self.assertGreater(len(alles), 25)
        for r in alles:
            self.assertAlmostEqual(voet(r), r[4], delta=0.03 * r[4] + 0.2, msg=r[0])

    def test_niet_dubbel(self):
        """staat er al iets, dan komt er niets bij; op een slooplek wel"""
        silo = SimpleNamespace(fp=box(5, 110, 18, 124))
        self.assertFalse(any("kegel-0" in r[0] for r in nagekeken.aanvulling([silo], ())))
        oud = SimpleNamespace(fp=box(-1225, 222, -1220, 228))
        self.assertFalse(any("zadel-0" in r[0] for r in nagekeken.aanvulling([oud], ())))
        self.assertTrue(any("zadel-0" in r[0] for r in nagekeken.aanvulling([oud], anders.GESLOOPT)))

    def test_gebouwd(self):
        dorp = json.loads((DATA / "dorp.json").read_text())
        west, _, _, noord = dorp["rand"]
        x0, y0, breedte, _, stap = dorp["h"]
        bots = gzip.decompress((DATA / "bots.bin").read_bytes())
        dak = cv2.imread(str(DATA / "dak.webp"), cv2.IMREAD_GRAYSCALE)

        def vast(x, y):
            i, j = int((x - x0) / stap), int((y - y0) / stap)
            return bool(bots[j * ((int(breedte) + 7) // 8) + i // 8] & (1 << (i % 8)))

        hoog = lambda x, y: dak[int(noord - y - 1), int(x - west)] / 4
        # silo, hooiberg, schuur, huis, witte aanbouw en een grote aanbouw
        for x, y, laag, top in [
            (12, 117, 4, 5.5),
            (-1337, -15, 4.5, 6.5),
            (-1226, 226, 3, 5),
            (-265, 34, 5.5, 8.5),
            (-472, -766, 2.4, 3.5),
            (-459, -853, 2.4, 3.6),
        ]:
            self.assertTrue(vast(x, y), (x, y))
            self.assertTrue(laag <= hoog(x, y) <= top, (x, y, hoog(x, y)))
        # gesloopt: je loopt er zo overheen
        for x, y in [(-581, -609), (-556, -114), (-616, -418), (-1281, -6)]:
            self.assertFalse(vast(x, y), (x, y))
            self.assertLess(hoog(x, y), 1, (x, y))


if __name__ == "__main__":
    unittest.main()
