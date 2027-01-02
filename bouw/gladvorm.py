"""Gladde plaat uit een formule: de richting komt uit de vorm zelf, dus geen bobbels in de weerspiegeling."""

import numpy as np
from trekker import licht


def vlies(M, deel, f, nu, nv, mat, uit, spiegel=True, u=(0, 1), v=(0, 1), ao=None, **k):
    """f(u, v) -> (x, y, z) op een raster; uit = een punt aan de binnenkant, of een functie V -> richting naar buiten.
    naad, mat2 en vlak (functies van V) gaan door naar Model.bij"""
    a = np.linspace(*u, nu + 1) if len(u) == 2 else np.asarray(u, float)
    b = np.linspace(*v, nv + 1) if len(v) == 2 else np.asarray(v, float)
    A, B = (q.ravel() for q in np.meshgrid(a, b, indexing="ij"))
    op = lambda p, q: np.stack(np.broadcast_arrays(*f(p, q)), 1).astype(float)
    V, e = op(A, B), 1e-3
    lo, hi = np.clip(A - e, a.min(), a.max()), np.clip(A + e, a.min(), a.max())
    du = op(hi, B) - op(lo, B)
    lo, hi = np.clip(B - e, b.min(), b.max()), np.clip(B + e, b.min(), b.max())
    dv = op(A, hi) - op(A, lo)
    N = np.cross(du, dv)
    l = np.linalg.norm(N, axis=1, keepdims=True)
    N = N / np.maximum(l, 1e-12)
    n, m = len(a), len(b)
    i = (np.arange(n - 1)[:, None] * m + np.arange(m - 1)).ravel()
    T = np.vstack([np.stack([i, i + m, i + m + 1], 1), np.stack([i, i + m + 1, i + 1], 1)])
    kant = uit(V) if callable(uit) else V - np.asarray(uit, float)
    if (N * kant * (l > 1e-9)).sum() < 0:
        N, T = -N, T[:, ::-1]
    # een punt waar een rij samenvalt krijgt de richting van zijn buren
    for j in np.flatnonzero(l[:, 0] < 1e-9):
        b_ = np.linalg.norm(V - V[j], axis=1)
        q = (b_ < np.partition(b_, min(3 * m, len(V) - 1))[min(3 * m, len(V) - 1)]) & (l[:, 0] > 1e-9)
        if q.any():
            N[j] = N[q].mean(0) / max(np.linalg.norm(N[q].mean(0)), 1e-9)
    w = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    T = T[np.linalg.norm(w, axis=1) > 1e-10]
    e = {s: (q(V) if callable(q) else q) for s, q in k.items()}
    (M.spiegel if spiegel else M.bij)(deel, V, T, N, mat, ao=licht(V, N) if ao is None else ao, **e)
