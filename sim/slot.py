"""Neon 7s for simulation: the same game as the website, vectorized with NumPy.

One call spins the reels for many players at once. The game definition (reel strips, paytable,
paylines, bonus rules) is read from game.json, which `npm run slot:export` writes from the
website's TypeScript engine, so both always play the same game.

How it's fast:
  * A payline shows 5 symbols. With 11 symbols there are only 11^5 = 161,051 possible lines,
    so every one is scored once up front into a lookup table (LINE_PAY).
  * For each reel and stop we precompute that reel's contribution to the lookup key of all
    20 lines. A spin is then 5 array lookups, a sum, and one lookup into LINE_PAY.
"""
import json
from pathlib import Path

import numpy as np

GAME = json.loads((Path(__file__).parent / "game.json").read_text())
SYMBOLS = GAME["symbols"]
CODE = {s: i for i, s in enumerate(SYMBOLS)}
WILD, SCATTER, CHEST = CODE["WILD"], CODE["SCATTER"], CODE["CHEST"]
LINES = GAME["lines"]
PAYLINES = np.array(GAME["paylines"])  # (20 lines, 5 reels): row shown on each reel
SCATTER_REELS = GAME["bonus"]["scatterReels"]
FREE_SPINS = GAME["bonus"]["spins"]
MULTIPLIER = GAME["bonus"]["multiplier"]
MAX_WIN = GAME["max_win"]  # in total bets, per paid spin including its bonus
PICK = GAME["pick"]  # chests on PICK["reels"] start a pick game: open 1 of 3 hidden prizes
CASH, SPINS, BOOST = range(3)  # prize codes, in the order of PICK["prizes"]
assert PICK["prizes"] == ["cash", "spins", "multiplier"]
N = len(SYMBOLS)
PLACE = N ** np.arange(4, -1, -1)  # reel 1 is the most significant digit of a line's key

# ---- the rules, written once ------------------------------------------------------------------
# Pay per line in total bets (line bets / 20), indexed by [first symbol, symbols in a row].
PAY = np.zeros((N, 6))
for s, pays in GAME["paytable"].items():
    PAY[CODE[s], 3:] = np.array(pays) / LINES


def score_lines(lines):
    """Pay (in total bets) of lines given as an array (..., 5) of symbol codes.
    Wins count from reel 1; a wild stands in for any symbol except the scatter."""
    first = lines[..., :1]
    match = (lines == first) | (lines == WILD)
    count = np.where(match.all(-1), 5, match.argmin(-1))  # length of the run from the left
    return PAY[first[..., 0], count]


LINE_PAY = score_lines(np.indices((N,) * 5).reshape(5, -1).T)  # every possible line, by key


class Reels:
    """Lookup tables for one set of reel strips (base game or free spins)."""

    def __init__(self, strips):
        codes = np.array([[CODE[s] for s in strip] for strip in strips])  # (5, L)
        self.length = codes.shape[1]
        stops = np.arange(self.length)
        # window[r, stop, row]: symbol shown in each row when reel r lands on `stop`
        window = codes[:, (stops[:, None] + np.arange(3)) % self.length]
        # key[r][stop, line]: reel r's digit of each line's key
        self.key = [(window[r][:, PAYLINES[:, r]] * PLACE[r]).astype(np.int32) for r in range(5)]
        self.scatter = (window == SCATTER).any(-1)  # (5, L): a scatter is visible
        self.chest = (window == CHEST).any(-1)

    def spin(self, rng, n):
        """Spin n times. Returns line pay in total bets (n,), whether free spins triggered and
        whether the pick game triggered."""
        stops = rng.integers(0, self.length, size=(n, 5))
        key = self.key[0][stops[:, 0]]
        for r in range(1, 5):
            key = key + self.key[r][stops[:, r]]
        triggered = np.logical_and.reduce([self.scatter[r][stops[:, r]] for r in SCATTER_REELS])
        pick = np.logical_and.reduce([self.chest[r][stops[:, r]] for r in PICK["reels"]])
        return LINE_PAY[key].sum(1), triggered, pick


BASE = Reels(GAME["base_strips"])
FREE = Reels(GAME["bonus_strips"])


def paid_spins(rng, n):
    """Play n paid spins, each including its free spins and pick game. Returns the win of each
    spin in total bets (capped at MAX_WIN), whether free spins triggered, how many free spins it
    had, and which pick prize it won (-1: no pick game).

    The multiplier prize is paid here as the extra (m - 1) x line wins of the next spins. On
    average and in distribution that's the money the player gets in the real game, where those
    spins are multiplied as they're played (players.py does it that way)."""
    win, triggered, pick = BASE.spin(rng, n)
    prize = np.where(pick, rng.integers(0, 3, n), -1)
    win += PICK["cash"] * (prize == CASH)
    boost = np.flatnonzero(prize == BOOST)
    if boost.size:
        extra = BASE.spin(rng, boost.size * PICK["multiplierSpins"])[0]
        win[boost] += (PICK["multiplier"] - 1) * extra.reshape(boost.size, -1).sum(1)

    free = np.zeros(n, dtype=np.int64)
    left_all = FREE_SPINS * (triggered.astype(np.int64) + (prize == SPINS))
    idx = np.flatnonzero(left_all)  # spins whose free spins are still running
    left = left_all[idx]
    while idx.size:
        pay, retrig, _ = FREE.spin(rng, idx.size)
        win[idx] += pay * MULTIPLIER
        free[idx] += 1
        left = left - 1 + FREE_SPINS * retrig
        keep = (left > 0) & (win[idx] < MAX_WIN)
        idx, left = idx[keep], left[keep]
    return np.minimum(win, MAX_WIN), triggered, free, prize


def exact_line_rtp(reels):
    """Exact expected line pay per spin (in total bets) from the lookup table: each line sees one
    independent uniform stop per reel, so P(line key) is a product of symbol frequencies."""
    freq = [np.bincount(reels.key[r][:, 0] // PLACE[r], minlength=N) / reels.length for r in range(5)]
    p = np.einsum("a,b,c,d,e->abcde", *freq).ravel()
    return LINES * (p * LINE_PAY).sum()
