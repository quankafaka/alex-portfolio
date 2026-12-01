# Neon 7s simulator

A fast Python version of the [Neon 7s slot](../src/slot/game/engine.ts) from my portfolio, built to
simulate a lot of spins and a lot of players at once.

The website game is written in TypeScript. Instead of copying its rules by hand, `npm run slot:export`
writes the built reel strips, paytable, paylines and bonus rules to [`game.json`](game.json), and the
simulator reads that file. The tests check that both versions give exactly the same maths.

## Results: 1 billion spins

```
$ python3 sim/run_rtp.py --spins 1e9
1,000,000,000 spins in 82.0s on 8 cores (12.2M spins/s)
simulated RTP 96.0093%  ± 0.0324% (95%)   exact 96.0030%   z = +0.38
sigma 5.224  hit rate 36.64%  bonus 1 in 131.7  free spins per bonus 10.35  max wins 175
```

The exact RTP comes from the formulas on the maths page. The simulation lands 0.38 standard errors away
from it, well within normal random noise. Full output: [`results/rtp_1e09_seed1.json`](results/rtp_1e09_seed1.json).

## How it's fast

* **Every possible line is scored once.** A payline shows 5 symbols out of 10 possible, so there are
  only 10⁵ = 100,000 different lines. They're all scored up front into a lookup table.
* **A spin is 5 lookups.** For each reel and stop, I precompute that reel's part of the lookup key
  for all 20 lines. Scoring a spin is then: add 5 rows together, look up the pay.
* **Many spins at once.** NumPy spins tens of thousands of games in one call. Bonus rounds run
  together too: all games that triggered play their free spins side by side until each one ends.
* **Every core.** `run_rtp.py` splits the spins over all CPU cores, each with its own independent
  random stream (`numpy.random.SeedSequence.spawn`), so a run is reproducible from its seed.
* **Small batches.** 32,768 spins per call keeps the arrays in the CPU cache. With batches of a
  million, memory became the bottleneck and 8 cores were no faster than one.

## Players

[`players.py`](players.py) plays many players' sessions at once, each with their own balance. Every
step is one spin for each player still playing: players in a bonus play a free spin, everyone
else pays for a normal spin.

The player assumptions are simple for now, and each one is a parameter:

| Assumption | Parameter |
|---|---|
| What each player deposits | `--deposit` |
| Their bet per spin, fixed for the session | `--bet` |
| They stop after this many paid spins | `--max-spins` |
| They stop as soon as their balance reaches this | `--cash-out-at` |
| They stop when their balance is below one bet | always |
| A bonus round is always played to the end | always |

```
$ python3 sim/players.py --players 100000 --deposit 100 --bet 1 --max-spins 1000 --cash-out-at 200
100,000 players
        busted:  59.8%  avg spins   448.2  avg balance left     0.53
    cashed out:  30.3%  avg spins   328.2  avg balance left   242.84
  session over:   9.9%  avg spins  1000.0  avg balance left    78.69
final balance: 10th pct 0.20 · median 0.85 · 90th pct 240.31
spins played: 46,662,995 · bonuses: 355,088 · biggest win 1000× bet
operator GGR 1,841,176.20 = 18.41 per player = 3.95% of wagers (game edge 4.00%)
```

Even though the game only keeps 4% of each bet, most players who keep playing lose their whole
deposit: they bet their 100 again and again, and 4% of every bet adds up.

## Run it

Needs Python 3.10+ and NumPy.

```
python3 sim/test_sim.py                # checks the simulator against the website's exact maths
python3 sim/run_rtp.py --spins 1e8     # RTP check, any number of spins
python3 sim/players.py --help          # player sessions
npm run slot:export                    # after changing the game, refresh game.json
```
