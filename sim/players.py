"""Simulate many players playing Neon 7s at the same time, each with their own bankroll.

Every loop step is one spin for every player who is still playing: players in a bonus round
play a free spin, everyone else who still wants to play pays for a normal spin. NumPy does
all players' spins in one call, so 100,000 players cost about the same per step as one.

The player behaviour is deliberately simple for now, and every assumption is a parameter:
  * deposit      what each player starts with
  * bet          their bet per spin (fixed for the whole session)
  * max_spins    they stop after this many paid spins (session length)
  * cash_out_at  they stop as soon as their balance reaches this (None: never)
  * a player also stops when their balance is below one bet (busted)
A bonus round, once triggered, is always played to the end. In the pick game the player opens
one of 3 chests at random; the multiplier prize applies to their next paid spins, like in the game.

    python3 sim/players.py --players 100000 --deposit 100 --bet 1 --max-spins 1000 --cash-out-at 200
"""
import argparse
import time

import numpy as np

import slot


def play(players, deposit=100.0, bet=1.0, max_spins=1000, cash_out_at=None, seed=1):
    """Play every player's session to the end. Returns per-player arrays (one entry per player).
    deposit and bet can be a number (same for everyone) or an array (one per player)."""
    rng = np.random.default_rng(seed)
    deposit = np.broadcast_to(np.asarray(deposit, float), (players,)).copy()
    bet = np.broadcast_to(np.asarray(bet, float), (players,)).copy()
    goal = np.inf if cash_out_at is None else cash_out_at

    balance = deposit.copy()
    spins = np.zeros(players, dtype=np.int64)  # paid spins played
    bonuses = np.zeros(players, dtype=np.int64)
    wagered = np.zeros(players)
    won = np.zeros(players)
    biggest = np.zeros(players)  # biggest single paid spin incl. its bonus, in bets
    free_left = np.zeros(players, dtype=np.int64)  # free spins still to play
    round_win = np.zeros(players)  # win so far on the current paid spin, in bets (for the cap)
    boosted = np.zeros(players, dtype=np.int64)  # paid spins left with multiplied line wins
    picks = np.zeros(players, dtype=np.int64)

    while True:
        in_bonus = free_left > 0
        wants = ~in_bonus & (balance >= bet) & (spins < max_spins) & (balance < goal)
        if not (in_bonus.any() or wants.any()):
            break

        i = np.flatnonzero(in_bonus)  # free spin, paid for by the spin that triggered it
        if i.size:
            pay, retrig, _ = slot.FREE.spin(rng, i.size)
            new = np.minimum(round_win[i] + pay * slot.MULTIPLIER, slot.MAX_WIN)
            prize = (new - round_win[i]) * bet[i]
            balance[i] += prize
            won[i] += prize
            round_win[i] = new
            free_left[i] += slot.FREE_SPINS * retrig - 1
            free_left[i[new >= slot.MAX_WIN]] = 0  # max win reached: the round ends

        j = np.flatnonzero(wants)  # normal paid spin
        if j.size:
            pay, trig, pick = slot.BASE.spin(rng, j.size)
            pay = pay * np.where(boosted[j] > 0, slot.PICK["multiplier"], 1)
            boosted[j] = np.maximum(boosted[j] - 1, 0)
            prize = np.where(pick, rng.integers(0, 3, j.size), -1)
            pay = np.minimum(pay + slot.PICK["cash"] * (prize == slot.CASH), slot.MAX_WIN)
            boosted[j] += slot.PICK["multiplierSpins"] * (prize == slot.BOOST)
            balance[j] += (pay - 1) * bet[j]
            wagered[j] += bet[j]
            won[j] += pay * bet[j]
            spins[j] += 1
            round_win[j] = pay
            free_left[j] = slot.FREE_SPINS * (trig.astype(np.int64) + (prize == slot.SPINS))
            bonuses[j] += trig
            picks[j] += pick

        np.maximum(biggest, round_win, out=biggest)

    outcome = np.where(balance >= goal, "cashed out", np.where(balance < bet, "busted", "session over"))
    return dict(deposit=deposit, bet=bet, balance=balance, spins=spins, bonuses=bonuses, picks=picks,
                wagered=wagered, won=won, biggest=biggest, outcome=outcome)


def summary(r):
    n = len(r["balance"])
    ggr = r["wagered"].sum() - r["won"].sum()  # gross gaming revenue: bets minus wins
    lines = [f"{n:,} players"]
    for o in ["busted", "cashed out", "session over"]:
        m = r["outcome"] == o
        if m.any():
            lines.append(f"  {o:>12}: {m.mean():6.1%}  avg spins {r['spins'][m].mean():7.1f}"
                         f"  avg balance left {r['balance'][m].mean():8.2f}")
    q = np.percentile(r["balance"], [10, 50, 90])
    lines += [
        f"final balance: 10th pct {q[0]:.2f} · median {q[1]:.2f} · 90th pct {q[2]:.2f}",
        f"spins played: {r['spins'].sum():,} · free spins: {r['bonuses'].sum():,} · pick games: {r['picks'].sum():,} · biggest win {r['biggest'].max():.0f}× bet",
        f"operator GGR {ggr:,.2f} = {ggr / n:.2f} per player = {ggr / r['wagered'].sum():.2%} of wagers (game edge 4.00%)",
    ]
    return "\n".join(lines)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--players", type=int, default=100_000)
    ap.add_argument("--deposit", type=float, default=100)
    ap.add_argument("--bet", type=float, default=1)
    ap.add_argument("--max-spins", type=int, default=1000)
    ap.add_argument("--cash-out-at", type=float, default=None)
    ap.add_argument("--seed", type=int, default=1)
    a = ap.parse_args()
    t = time.time()
    r = play(a.players, a.deposit, a.bet, a.max_spins, a.cash_out_at, a.seed)
    print(summary(r))
    print(f"({r['spins'].sum() / (time.time() - t) / 1e6:.1f}M paid spins/s)")
