"""De grond rond Eyckenstein en Rustenhoven: oprijlanen, gras, heggen en bomen, met de hand van de open luchtfoto van PDOK.

buiten.py en wegsoort.py nemen dit mee. De landhuizen zelf staan in landhuis.py.
"""

import numpy as np
from shapely.geometry import Point, Polygon

# het midden van de panden die landhuis.py maakt: buiten.py tekent daar geen eenvoudig huis
EIGEN = [(908.77, 231.33), (737.75, 229.92), (711.27, 233.76)]


def eigen_pand(F):
    """is dit pand (dakvlakken uit 3D BAG, in cm) er een van landhuis.py"""
    for f in F:
        r = np.reshape(f[0], (-1, 3))[:, :2] / 100
        if len(r) > 2 and any(Polygon(r).buffer(0.3).contains(Point(e)) for e in EIGEN):
            return True
    return False
