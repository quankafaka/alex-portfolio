"""Checks that the simulator plays the same game as the website. Run: python3 sim/test_sim.py"""
import numpy as np

import players
import slot

EXACT = slot.GAME["exact"]  # computed by the website's TypeScript engine


def line(*symbols):
    return slot.score_lines(np.array([[slot.CODE[s] for s in symbols]]))[0] * slot.LINES  # in line bets


def test_rules():
    assert line("SEVEN", "SEVEN", "SEVEN", "BAR", "SEVEN") == 100  # 3 from the left; reel 5 doesn't count
    assert line("BAR", "SEVEN", "SEVEN", "SEVEN", "SEVEN") == 0  # must start on reel 1
    assert line("SEVEN", "WILD", "SEVEN", "WILD", "SEVEN") == 1700  # wilds complete the line
    assert line("CHERRY", "WILD", "SCATTER", "CHERRY", "CHERRY") == 0  # scatter breaks the line


def test_exact_maths_matches_website():
    assert abs(slot.exact_line_rtp(slot.BASE) - EXACT["base"]) < 1e-12
    assert abs(slot.exact_line_rtp(slot.FREE) * slot.MULTIPLIER - EXACT["perFreeSpin"]) < 1e-12
    trigger = np.prod([slot.BASE.scatter[r].mean() for r in slot.SCATTER_REELS])
    assert abs(trigger - EXACT["trigger"]) < 1e-15


def test_simulated_rtp_matches_exact():
    win, trig, free = slot.paid_spins(np.random.default_rng(7), 3_000_000)
    se = win.std() / len(win) ** 0.5
    assert abs(win.mean() - EXACT["total"]) < 4 * se, (win.mean(), EXACT["total"], se)
    assert win.max() <= slot.MAX_WIN
    assert (free[~trig] == 0).all() and (free[trig] >= slot.FREE_SPINS).all()


def test_players_money_adds_up():
    r = players.play(20_000, deposit=50, bet=np.where(np.arange(20_000) % 2, 1.0, 0.5),
                     max_spins=300, cash_out_at=120, seed=3)
    assert np.allclose(r["deposit"] - r["balance"], r["wagered"] - r["won"])  # GGR two ways
    assert (r["spins"] <= 300).all()
    busted = r["outcome"] == "busted"
    assert (r["balance"][busted] < r["bet"][busted]).all()
    assert (r["balance"][r["outcome"] == "cashed out"] >= 120).all()
    assert (r["balance"] >= 0).all()


if __name__ == "__main__":
    for name, f in list(globals().items()):
        if name.startswith("test_"):
            f()
            print("ok", name)
