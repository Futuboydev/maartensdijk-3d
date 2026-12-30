"""Wat voor gebouw iets is in Westbroek, Groenekan en Hollandsche Rading, en de gebouwen met een eigen vorm."""

NAAM = {  # soort in TOP10NL -> hoe gevel.py en groot.py het noemen
    "kerk": "kerk",
    "toren": "toren",
    "tank": "tank",
    "kas, warenhuis": "kas, warenhuis",
    "bunker": "bunker",
    "fort": "fort",
    "manege": "stal",
    "school": "zaal",
    "brandweerkazerne": "brandweer",  # met een eigen gevel, zie uitruk() in kernbouw.py
    "gemaal": "schuur",
    "transformatorstation": "schuur",
    "pompstation": "hal",
    "sporthal": "zaal",
    "zwembad": "zaal",
    "crematorium": "zaal",
    "schoorsteen": "schuur",
    "windmolen: korenmolen": "molen",
    "windmolen: watermolen": "molen",
}


def soort(p, top):
    """huis, schuur, stal of iets bijzonders. Een adres is niet bekend, dus het gaat op vorm, bouwjaar en plek"""
    for n, gs in top.items():
        if n in NAAM and any(g.intersection(p.fp).area > 0.4 * p.opp for g in gs):
            return NAAM[n]
    if p.opp <= 46 and not (p.opp >= 28 and p.h > 6.3) or p.h < 3.6 and p.opp < 75:
        return "schuur"
    steil = max((sum(q) for q in [_steil(p)]), default=0)
    if p.opp > 420:
        return "stal" if p.h < 13 else "flat"
    if p.opp > 230:
        # een lange boerderij is ook groot, maar oud of met een steile kap
        return "huis" if p.jaar < 1945 and p.h > 5.5 or steil > 0.5 and p.h > 6.5 and p.fd < 45 else "stal"
    if p.fd > 55 and p.opp > 75 and p.jaar > 1945 and p.h < 7.5:
        return "stal"
    if p.opp > 140 and p.jaar >= 1950 and p.h < 5:
        return "stal"
    return "huis"


def _steil(p):
    """welk deel van het dak steiler is dan 35 graden"""
    import numpy as np

    a = [0.0, 0.0]
    for f in p.F:
        o = f[0]
        n = np.cross(o - o.mean(0), np.roll(o - o.mean(0), -1, 0)).sum(0)
        l = np.linalg.norm(n) or 1
        a[0 if n[2] / l < 0.82 else 1] += abs(n[2]) / 2
    return [a[0] / max(sum(a), 0.1)]


def eigen(p):
    """dit gebouw heeft een eigen functie en krijgt geen gewone gevel"""
    return p.s in ("molen", "fort", "bunker", "kerk", "toren", "kas, warenhuis", "tank", "brandweer")
