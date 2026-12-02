"""Checks that the simulator plays the same game as the website. Run: python3 sim/test_sim.py"""
import numpy as np

import bonus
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
    assert line("CHERRY", "CHERRY", "CHEST", "CHERRY", "CHERRY") == 0  # so does a chest


def test_exact_maths_matches_website():
    assert abs(slot.exact_line_rtp(slot.BASE) - EXACT["base"]) < 1e-12
    assert abs(slot.exact_line_rtp(slot.FREE) * slot.MULTIPLIER - EXACT["perFreeSpin"]) < 1e-12
    trigger = np.prod([slot.BASE.scatter[r].mean() for r in slot.SCATTER_REELS])
    assert abs(trigger - EXACT["trigger"]) < 1e-15
    pick = np.prod([slot.BASE.chest[r].mean() for r in slot.PICK["reels"]])
    assert abs(pick - EXACT["pickTrigger"]) < 1e-15


def test_simulated_rtp_matches_exact():
    win, trig, free, prize = slot.paid_spins(np.random.default_rng(7), 3_000_000)
    se = win.std() / len(win) ** 0.5
    assert abs(win.mean() - EXACT["total"]) < 4 * se, (win.mean(), EXACT["total"], se)
    assert win.max() <= slot.MAX_WIN
    got_spins = trig | (prize == slot.SPINS)
    assert (free[~got_spins] == 0).all() and (free[got_spins] >= slot.FREE_SPINS).all()
    picked = prize[prize >= 0]
    assert abs(len(picked) / len(win) - EXACT["pickTrigger"]) < 4 * (EXACT["pickTrigger"] / len(win)) ** 0.5
    assert np.allclose(np.bincount(picked) / len(picked), 1 / 3, atol=0.02)  # each prize equally likely


def test_players_money_adds_up():
    r = players.play(20_000, deposit=50, bet=np.where(np.arange(20_000) % 2, 1.0, 0.5),
                     max_spins=300, cash_out_at=120, seed=3)
    assert np.allclose(r["deposit"] - r["balance"], r["wagered"] - r["won"])  # GGR two ways
    assert (r["spins"] <= 300).all()
    busted = r["outcome"] == "busted"
    assert (r["balance"][busted] < r["bet"][busted]).all()
    assert (r["balance"][r["outcome"] == "cashed out"] >= 120).all()
    assert (r["balance"] >= 0).all()


def test_players_hold_matches_game_edge():
    # Players only stop on spin count, so every spin is a fair draw of the game: the operator
    # should keep 1 - RTP of wagers, including multiplier prizes played out spin by spin.
    r = players.play(50_000, deposit=1e9, bet=1.0, max_spins=400, seed=11)
    hold = 1 - r["won"].sum() / r["wagered"].sum()
    se = 5.3 / r["wagered"].sum() ** 0.5
    assert abs(hold - (1 - EXACT["total"])) < 4 * se, (hold, 1 - EXACT["total"], se)



def test_bonus_cohort_money_adds_up():
    # cohort() asserts NGR == deposits - withdrawals - balances; check the bonus side too.
    c = bonus.cohort(400, True, seed=4)
    p, d = c["player"], c["day"]
    assert np.isclose(d["bonus_cost"].sum(), p["W"].sum())
    left = ~p["active"]
    assert (p["balance"][left] < 5).all()  # players who left have less than one bet (max $5) in their account
    assert (p["balance"][p["hunter"]] == 0).all() and not p["active"][p["hunter"]].any()


if __name__ == "__main__":
    for name, f in list(globals().items()):
        if name.startswith("test_"):
            f()
            print("ok", name)
