"""Measure Neon 7s' RTP by brute force: play N paid spins on every CPU core and compare the
result with the exact RTP from the formulas.

    python3 sim/run_rtp.py                 # 1 billion spins
    python3 sim/run_rtp.py --spins 1e7     # 10 million

Each worker gets its own independent random stream (NumPy SeedSequence.spawn), so the run is
reproducible from --seed and no two workers ever share random numbers.
"""
import argparse
import json
import os
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

import slot

CHUNK = 32_768  # spins per vectorized call: small enough to stay in CPU cache
BUCKETS = [0, 1e-9, 1, 5, 20, 100, 1000]  # win sizes in bets: none, <1, 1-5, 5-20, 20-100, 100-1000, max


def work(args):
    seed, spins = args
    rng = np.random.default_rng(seed)
    s = dict(spins=0, total=0.0, total_sq=0.0, hits=0, triggers=0, picks=0, free_spins=0, capped=0, biggest=0.0)
    hist = np.zeros(len(BUCKETS), dtype=np.int64)
    while s["spins"] < spins:
        n = min(CHUNK, spins - s["spins"])
        win, trig, free, prize = slot.paid_spins(rng, n)
        s["spins"] += n
        s["total"] += win.sum()
        s["total_sq"] += (win * win).sum()
        s["hits"] += int((win > 0).sum())
        s["triggers"] += int(trig.sum())
        s["picks"] += int((prize >= 0).sum())
        s["free_spins"] += int(free.sum())
        s["capped"] += int((win >= slot.MAX_WIN).sum())
        s["biggest"] = max(s["biggest"], float(win.max()))
        hist += np.bincount(np.searchsorted(BUCKETS, win, side="right") - 1, minlength=len(BUCKETS))
    s["hist"] = hist
    return s


def run(spins, seed=1, workers=os.cpu_count()):
    per = [spins // workers + (i < spins % workers) for i in range(workers)]
    seeds = np.random.SeedSequence(seed).spawn(workers)
    with ProcessPoolExecutor(workers) as pool:
        parts = list(pool.map(work, zip(seeds, per)))
    t = {k: sum(p[k] for p in parts) for k in parts[0] if k != "biggest"}
    t["biggest"] = max(p["biggest"] for p in parts)
    n = t["spins"]
    rtp = t["total"] / n
    sigma = (t["total_sq"] / n - rtp * rtp) ** 0.5
    labels = ["no win", "under 1x", "1-5x", "5-20x", "20-100x", "100-1000x", "max 1000x"]
    return dict(
        spins=n, seed=seed, rtp=rtp, sigma=sigma, standard_error=sigma / n ** 0.5,
        hit_rate=t["hits"] / n, trigger_rate=t["triggers"] / n, pick_rate=t["picks"] / n,
        free_spins_per_paid_spin=t["free_spins"] / n,
        capped=t["capped"], biggest=t["biggest"],
        win_sizes={l: int(c) for l, c in zip(labels, t["hist"])},
    )


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--spins", type=float, default=1e9)
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--workers", type=int, default=os.cpu_count())
    a = ap.parse_args()

    start = time.time()
    r = run(int(a.spins), a.seed, a.workers)
    r["seconds"] = round(time.time() - start, 1)
    exact = slot.GAME["exact"]["total"]
    z = (r["rtp"] - exact) / r["standard_error"]
    r["exact_rtp"], r["z_vs_exact"] = exact, z

    print(f"{r['spins']:,} spins in {r['seconds']}s on {a.workers} cores ({r['spins'] / r['seconds'] / 1e6:.1f}M spins/s)")
    print(f"simulated RTP {r['rtp']:.4%}  ± {1.96 * r['standard_error']:.4%} (95%)   exact {exact:.4%}   z = {z:+.2f}")
    print(f"sigma {r['sigma']:.3f}  hit rate {r['hit_rate']:.2%}  bonus 1 in {1 / r['trigger_rate']:.1f}"
          f"  pick game 1 in {1 / r['pick_rate']:.1f}  max wins {r['capped']:,}")
    for k, v in r["win_sizes"].items():
        print(f"  {k:>10}: {v / r['spins']:.6%}")

    out = Path(__file__).parent / "results" / f"rtp_{r['spins']:.0e}_seed{a.seed}.json".replace("+", "")
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(r, indent=2) + "\n")
    print("saved", out.relative_to(Path.cwd()) if out.is_relative_to(Path.cwd()) else out)
    if abs(z) > 4:
        raise SystemExit("FAIL: simulation is more than 4 standard errors from the exact RTP")
