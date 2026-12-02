# Neon 7s simulator

A fast Python version of the [Neon 7s slot](../src/slot/game/engine.ts) from my portfolio, built to
simulate a lot of spins and a lot of players at once. It plays the whole game: 20 lines, wilds,
free spins with retriggers, and the pick game (open 1 of 3 chests: cash, free spins, or 5× line
wins on the next 10 spins).

The website game is written in TypeScript. Instead of copying its rules by hand, `npm run slot:export`
writes the built reel strips, paytable, paylines and bonus rules to [`game.json`](game.json), and the
simulator reads that file. The tests check that both versions give exactly the same maths.

## Results: 1 billion spins

```
$ python3 sim/run_rtp.py --spins 1e9
1,000,000,000 spins in 86.3s on 8 cores (11.6M spins/s)
simulated RTP 95.9943%  ± 0.0321% (95%)   exact 95.9998%   z = -0.33
sigma 5.173  hit rate 34.98%  bonus 1 in 197.5  pick game 1 in 296.5  max wins 125
```

The exact RTP comes from the formulas on the maths page. The simulation lands 0.33 standard errors away
from it, well within normal random noise. Full output: [`results/rtp_1e09_seed1.json`](results/rtp_1e09_seed1.json).

## How it's fast

* **Every possible line is scored once.** A payline shows 5 symbols out of 11 possible, so there are
  only 11⁵ = 161,051 different lines. They're all scored up front into a lookup table.
* **A spin is 5 lookups.** For each reel and stop, I precompute that reel's part of the lookup key
  for all 20 lines. Scoring a spin is then: add 5 rows together, look up the pay.
* **Many spins at once.** NumPy spins tens of thousands of games in one call. Bonus rounds run
  together too: all games that triggered play their free spins side by side until each one ends.
* **The multiplier prize, for RTP runs.** In the game, the pick game's multiplier makes your next
  10 paid spins pay 5×. `run_rtp.py` pays that extra (4 × the line wins of 10 more spins) on the
  spin that won it: same money on average and in distribution, without carrying state between
  spins. `players.py` plays it the real way, spin by spin, and a test checks both agree.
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
| In the pick game they open a chest at random | always |

```
$ python3 sim/players.py --players 100000 --deposit 100 --bet 1 --max-spins 1000 --cash-out-at 200
100,000 players
        busted:  59.7%  avg spins   439.0  avg balance left     0.53
    cashed out:  30.8%  avg spins   331.5  avg balance left   237.56
  session over:   9.5%  avg spins  1000.0  avg balance left    80.48
final balance: 10th pct 0.20 · median 0.85 · 90th pct 234.75
spins played: 45,922,778 · free spins: 233,267 · pick games: 154,943 · biggest win 1000× bet
operator GGR 1,882,371.00 = 18.82 per player = 4.10% of wagers (game edge 4.00%)
```

Even though the game only keeps 4% of each bet, most players who keep playing lose their whole
deposit: they bet their 100 again and again, and 4% of every bet adds up.

## Bonus valuation

[`bonus.py`](bonus.py) asks whether "Deposit $100, get 10 free spins" is worth it for the operator.
It follows 100,000 players from their first deposit for 90 days, once with the bonus and once
without (20% fewer depositors), and tracks GGR and NGR every day. Every session is played spin by
spin with `players.play`. All the assumptions (player types, a play rate that grows with every session and starts higher
with the bonus, win goals, redeposits, bonus hunters, the 2× (deposit + winnings) rollover) are at the top of the file. The write-up is on the website.

```
$ python3 sim/bonus.py
 with bonus: 100,000 players  GGR $8,785,584  NGR $7,828,273  ($78.28/player)  bonus cost $957,311
    without: 83,333 players  GGR $7,121,304  NGR $7,121,304  ($85.46/player)  bonus cost $0
bonus adds $706,969 NGR; break-even lift +9.2%
```

## Run it

Needs Python 3.10+ and NumPy.

```
python3 sim/test_sim.py                # checks the simulator against the website's exact maths
python3 sim/run_rtp.py --spins 1e8     # RTP check, any number of spins
python3 sim/players.py --help          # player sessions
python3 sim/bonus.py                   # bonus valuation, ~2 minutes
npm run slot:export                    # after changing the game, refresh game.json
```
