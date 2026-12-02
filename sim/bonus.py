"""Bonus valuation: is "Deposit $100, get 10 bonus spins on Neon 7s" worth it for the operator?

Simulates a cohort of players from their first deposit over 90 days, once with the bonus and once
without, and tracks GGR and NGR every day. Each session is played spin by spin with players.play.

    python3 sim/bonus.py              # 100,000 players, writes results/bonus.json for the website

Every assumption is in A below and is shown on the website. Accounting:
    GGR = bets - wins (all bets placed from the player's balance; bonus spins are not bets)
    NGR = GGR - bonus cost (what the bonus spins paid out, credited to the player)
which equals deposits - withdrawals - money still in accounts (checked at the end).
"""
import json
import time
from pathlib import Path

import numpy as np

import players
import slot

INF = float("inf")
A = dict(
    players=100_000,  # depositors who take the bonus
    days=90,
    lift=0.20,  # the bonus brings 20% more first deposits than no bonus
    bonus_spins=10,
    bonus_spin_value=1.0,
    rollover=2,  # wager 2 x (rollover_base + bonus winnings) before bonus winnings can be withdrawn
    rollover_base=100,  # static: the $100 qualifying deposit, whatever the player deposits
    types=[dict(name="casual", share=0.8, deposit=100.0, bet=1.0),
           dict(name="high value", share=0.2, deposit=500.0, bet=5.0)],
    hunters=0.10,  # take the bonus, play only until the rollover is done (or broke), withdraw, leave
    win_goal=dict(multiple=[1.5, 2, 3, 5, INF], share=[0.25, 0.35, 0.20, 0.10, 0.10]),  # x their deposit
    session_spins=(300, 1000),  # uniform, per session
    sessions_per_week=(1, 3),  # starting rate, uniform per player
    play_rate_growth=0.05,  # the rate grows 5% for every session played (habit), up to once a day
    bonus_play_boost=1.5,  # bonus players start at 1.5x their normal rate: they're incentivized to play
    redeposit_first=0.40,  # chance of depositing again after going broke or cashing out
    redeposit_decay=0.7,  # each later redeposit is this much less likely
)


def cohort(n, bonus, seed):
    """Play n players for A['days'] days. Returns daily totals and per-player results."""
    rng = np.random.default_rng(seed)
    D = A["days"]
    hunter = (rng.random(n) < A["hunters"]) if bonus else np.zeros(n, bool)
    high = (rng.random(n) < A["types"][1]["share"]) & ~hunter  # hunters are casual players
    dep = np.where(high, A["types"][1]["deposit"], A["types"][0]["deposit"])
    bet = np.where(high, A["types"][1]["bet"], A["types"][0]["bet"])
    g = A["win_goal"]
    goal = rng.choice(g["multiple"], n, p=g["share"]) * dep  # cash out when the balance reaches this
    rate0 = rng.integers(A["sessions_per_week"][0], A["sessions_per_week"][1] + 1, n) * (A["bonus_play_boost"] if bonus else 1)
    sessions = np.zeros(n)  # sessions played so far

    balance = dep.copy()  # first deposit, day 1
    active = np.ones(n, bool)
    needs_deposit = np.zeros(n, bool)  # broke or cashed out, will deposit again at their next session
    redeposits = np.zeros(n, np.int64)
    tot = {k: np.zeros(n) for k in ["deposited", "withdrawn", "wagered", "won", "spins"]}
    tot["deposited"] += dep
    day = {k: np.zeros(D) for k in ["bets", "wins", "deposits", "withdrawals", "bonus_cost", "active"]}
    day["deposits"][0] = dep.sum()

    W = np.zeros(n)  # bonus spin winnings
    left_to_wager = np.zeros(n)
    if bonus:
        spins = slot.paid_spins(rng, n * A["bonus_spins"])[0].reshape(n, -1)
        W = spins.sum(1) * A["bonus_spin_value"]
        balance += W
        day["bonus_cost"][0] = W.sum()
        left_to_wager = A["rollover"] * (A["rollover_base"] + W)

    def leave_or_return(i):
        """After going broke or cashing out: deposit again at the next session, or leave for good."""
        p = A["redeposit_first"] * A["redeposit_decay"] ** redeposits[i]
        back = rng.random(i.size) < p
        needs_deposit[i[back]] = True
        redeposits[i[back]] += 1
        active[i[~back]] = False

    for d in range(D):
        p_session = np.minimum(rate0 * (1 + A["play_rate_growth"] * sessions), 7) / 7
        today = np.flatnonzero(active & ((d == 0) | (rng.random(n) < p_session)))
        sessions[today] += 1
        if today.size == 0:
            continue
        nd = today[needs_deposit[today]]
        balance[nd] += dep[nd]
        tot["deposited"][nd] += dep[nd]
        day["deposits"][d] += dep[nd].sum()
        needs_deposit[nd] = False

        in_rollover = left_to_wager[today] > 0
        session = rng.integers(A["session_spins"][0], A["session_spins"][1] + 1, today.size)
        # Hunters play until the rollover is done; nobody cashes out while a rollover is running.
        # shortcut: the goal comes back only at the next session, and a 5x multiplier prize won near
        # the end of a session is lost (players.play starts each session fresh); both are small.
        max_spins = np.where(hunter[today], np.ceil(left_to_wager[today] / bet[today]), session)
        cash_out = np.where(in_rollover, INF, goal[today])
        r = players.play(today.size, balance[today], bet[today], max_spins.astype(np.int64), cash_out,
                         seed=int(rng.integers(2**62)))

        balance[today] = r["balance"]
        for k in ["wagered", "won", "spins"]:
            tot[k][today] += r[k]
        day["bets"][d] += r["wagered"].sum()
        day["wins"][d] += r["won"].sum()
        left_to_wager[today] = np.maximum(left_to_wager[today] - r["wagered"], 0)

        cashed = today[(r["outcome"] == "cashed out") | hunter[today]]  # hunters always withdraw and leave
        day["withdrawals"][d] += balance[cashed].sum()
        tot["withdrawn"][cashed] += balance[cashed]
        balance[cashed] = 0
        active[today[hunter[today]]] = False
        done = today[active[today] & (balance[today] < bet[today])]  # broke, or just cashed out
        leave_or_return(done)
        day["active"][d] = active.sum()

    day["ggr"] = day["bets"] - day["wins"]
    day["ngr"] = day["ggr"] - day["bonus_cost"]
    # NGR is the operator's real money result: deposits - withdrawals - money still in accounts.
    assert np.isclose(day["ngr"].sum(), day["deposits"].sum() - day["withdrawals"].sum() - balance.sum())
    return dict(day=day, player=dict(tot, sessions=sessions, W=W, hunter=hunter, high=high, redeposits=redeposits,
                                     balance=balance, active=active, completed=bonus & (left_to_wager <= 0)))


def rollover_options(n=100_000, seed=5):
    """How often the rollover gets completed: with only the bonus winnings, or with the $100 too."""
    rng = np.random.default_rng(seed)
    W = slot.paid_spins(rng, n * A["bonus_spins"])[0].reshape(n, -1).sum(1) * A["bonus_spin_value"]
    out = dict(winnings=dict(average=W.mean(), median=float(np.median(W)), p90=float(np.percentile(W, 90)),
                             p99=float(np.percentile(W, 99)), win_anything=float((W > 0).mean())), options=[])
    for x in [1, 2, 3, 5]:
        need = np.ceil(x * (A["rollover_base"] + W)).astype(np.int64)  # $1 bets
        only = players.play(n, W, 1.0, need, seed=x)
        real = players.play(n, A["rollover_base"] + W, 1.0, need, seed=100 + x)
        out["options"].append(dict(multiple=x, to_wager=float((x * (A["rollover_base"] + W)).mean()),
                                   winnings_only=float((only["spins"] >= need)[W > 0].mean()),
                                   with_deposit=float((real["spins"] >= need).mean())))
    return out


def summary(c, n):
    d, p = c["day"], c["player"]
    return dict(players=n, ggr=d["ggr"].sum(), ngr=d["ngr"].sum(), bonus_cost=d["bonus_cost"].sum(),
                deposits=d["deposits"].sum(), withdrawals=d["withdrawals"].sum(),
                ngr_per_player=d["ngr"].sum() / n, active_at_end=float(p["active"].mean()),
                redeposited=float((p["redeposits"] > 0).mean()), spins_per_player=float(p["spins"].mean()),
                sessions_per_player=float(p["sessions"].mean()))


if __name__ == "__main__":
    t = time.time()
    n_bonus = A["players"]
    n_none = round(n_bonus / (1 + A["lift"]))
    with_bonus = cohort(n_bonus, True, seed=1)
    without = cohort(n_none, False, seed=2)
    p = with_bonus["player"]

    # Q1: if the bonus spins win, how much more do players play? (regular players only)
    reg = ~p["hunter"]
    buckets = [(0, 5), (5, 20), (20, 75), (75, INF)]
    by_win = [dict(range=[lo, hi if hi < INF else None], share=float(((p["W"] >= lo) & (p["W"] < hi) & reg).sum() / reg.sum()),
                   spins=float(p["spins"][m].mean()), deposits=float(p["deposited"][m].mean()),
                   ngr=float((p["deposited"] - p["withdrawn"] - p["balance"])[m].mean()))
              for lo, hi in buckets for m in [(p["W"] >= lo) & (p["W"] < hi) & reg]]
    hunters = p["hunter"]
    out = dict(
        assumptions={k: v for k, v in A.items() if k != "win_goal"} | dict(
            win_goal=dict(multiple=[m if m < INF else None for m in A["win_goal"]["multiple"]],
                          share=A["win_goal"]["share"])),
        rollover=rollover_options(),
        with_bonus=summary(with_bonus, n_bonus), without_bonus=summary(without, n_none),
        completed_rollover=float(p["completed"][reg].mean()),
        hunters=dict(share=float(hunters.mean()), completed=float(p["completed"][hunters].mean()),
                     ngr=float((p["deposited"] - p["withdrawn"] - p["balance"])[hunters].mean())),
        by_bonus_win=by_win,
        daily={name: {k: np.round(np.cumsum(c["day"][k]), 2).tolist() for k in ["ggr", "ngr"]}
               | dict(active=c["day"]["active"].astype(int).tolist())
               for name, c in [("with_bonus", with_bonus), ("without_bonus", without)]},
    )
    out["seconds"] = round(time.time() - t, 1)
    path = Path(__file__).parent / "results" / "bonus.json"
    path.write_text(json.dumps(out, indent=1, default=float) + "\n")

    w, o = out["with_bonus"], out["without_bonus"]
    print(f"{out['seconds']}s")
    for name, s in [("with bonus", w), ("without", o)]:
        print(f"{name:>11}: {s['players']:,} players  GGR ${s['ggr']:,.0f}  NGR ${s['ngr']:,.0f}"
              f"  (${s['ngr_per_player']:.2f}/player)  bonus cost ${s['bonus_cost']:,.0f}  active at day 90 {s['active_at_end']:.0%}")
    print(f"bonus adds ${w['ngr'] - o['ngr']:,.0f} NGR; break-even lift {o['ngr_per_player'] / w['ngr_per_player'] - 1:+.1%}")
    print(f"rollover completed by {out['completed_rollover']:.0%} of regular players; hunters: {out['hunters']}")
    for b in by_win:
        print("  bonus win", b)
    print("saved", path)
