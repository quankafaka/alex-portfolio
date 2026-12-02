import R from '../../sim/results/bonus.json'

const CODE = 'https://github.com/quankafaka/alex-portfolio/blob/main/sim/bonus.py'
const A = R.assumptions
const W = R.with_bonus
const O = R.without_bonus
const usd = (n: number) => '$' + Math.round(n).toLocaleString('en-US')
const usd2 = (n: number) => '$' + n.toFixed(2)
const pct = (x: number, d = 0) => (x * 100).toFixed(d) + '%'
const M = (n: number) => '$' + (n / 1e6).toFixed(2) + 'M'
const lift = R.with_bonus.ngr - R.without_bonus.ngr
const breakEven = O.ngr_per_player / W.ngr_per_player - 1
const casual = A.types[0]
const high = A.types[1]

// Cumulative GGR and NGR by day, with and without the bonus.
function MoneyChart() {
  const days = R.daily.with_bonus.ngr.length
  const lines = [
    { label: 'GGR, with the bonus', cls: 'run-1', v: R.daily.with_bonus.ggr },
    { label: 'NGR, with the bonus', cls: 'run-0', v: R.daily.with_bonus.ngr },
    { label: 'NGR (= GGR), without the bonus', cls: 'run-2', v: R.daily.without_bonus.ngr },
  ]
  const top = Math.ceil(Math.max(...lines.map((l) => l.v[l.v.length - 1])) / 2e6) * 2e6
  const ticks = Array.from({ length: top / 2e6 + 1 }, (_, i) => i * 2e6)
  const Wd = 800, H = 260
  const x = (d: number) => (d / (days - 1)) * Wd
  const y = (v: number) => H - (v / top) * H
  return (
    <figure className="sim">
      <h4 className="chart-title">Operator revenue so far, over the first {days} days</h4>
      <p className="legend">
        {lines.map((l) => <span key={l.cls}><i className={`${l.cls}-bg`} />{l.label}</span>)}
      </p>
      <div className="y-title">Total so far</div>
      <div className="chart-plot with-y">
        {ticks.map((t) => <span key={t} className="y-tick" style={{ top: `${(y(t) / H) * 100}%` }}>{t / 1e6}M</span>)}
        <svg viewBox={`0 0 ${Wd} ${H}`} preserveAspectRatio="none" role="img"
          aria-label={`Cumulative GGR and NGR over ${days} days: NGR ends at ${M(W.ngr)} with the bonus and ${M(O.ngr)} without`}>
          {ticks.slice(1).map((t) => <line key={t} x1="0" x2={Wd} y1={y(t)} y2={y(t)} className="grid" />)}
          {lines.map((l) => (
            <path key={l.cls} className={`run ${l.cls}`} d={'M' + l.v.map((v, d) => `${x(d).toFixed(1)},${y(v).toFixed(1)}`).join('L')} />
          ))}
        </svg>
      </div>
      <div className="sim-axis with-y"><span>Day 1</span><span>Day 30</span><span>Day 60</span><span>Day {days}</span></div>
      <div className="x-title with-y">Days since first deposit</div>
    </figure>
  )
}

export default function BonusPage() {
  const ro = R.rollover
  const chosen = ro.options.find((o) => o.multiple === A.rollover)!
  return (
    <>
      <nav>
        <a href="/slot/" className="brand">← Slot machine maths</a>
      </nav>
      <main className="slot-page">
        <header className="hero">
          <p className="eyebrow">Slot machine · Bonus valuation</p>
          <h1>Is a free spins bonus worth it?</h1>
          <p className="lead">
            Operators give bonuses to get players to deposit. A bonus costs money, so the real question
            is whether the players it brings in are worth more than it costs. I simulated{' '}
            {A.players.toLocaleString()} players on my <a href="/slot/">Neon 7s</a> slot for {A.days} days to find out.
          </p>
        </header>

        <section>
          <h2>1. The offer</h2>
          <p>
            <strong>Deposit $100, get {A.bonus_spins} free spins on Neon 7s.</strong> These are normal spins
            at {usd(A.bonus_spin_value)} each that the operator pays for. I'll call them <em>bonus spins</em> so
            they don't get mixed up with the game's own free spins round.
          </p>
          <ul className="sim-steps">
            <li>First deposit only, minimum $100.</li>
            <li>
              Whatever the bonus spins win is bonus money. It becomes real money after the player
              wagers {A.rollover}× (${A.rollover_base} + the bonus winnings). This is the <em>rollover</em>.
            </li>
            <li>
              Real money gets used first, and every bet counts toward the rollover. Max bet $5 while the
              rollover is running.
            </li>
            <li>The deposit can always be withdrawn, but then the bonus winnings are lost.</li>
          </ul>
          <p>
            Each bonus spin returns 96% on average, so the bonus costs about {A.bonus_spins} × $1 × 0.96 = $9.60
            per player. In the simulation the bonus spins paid {usd2(ro.winnings.average)} on average. But most
            players get a lot less: the median is {usd2(ro.winnings.median)}, 1 in 10 get more
            than {usd2(ro.winnings.p90)} and 1 in 100 more than {usd(ro.winnings.p99)}.
          </p>
        </section>

        <section>
          <h2>2. Picking the rollover</h2>
          <p>
            The rollover is there so a player can't take the bonus, cash out the winnings and leave. But
            I don't want it to be hard. The point of the bonus is that people keep playing with their own
            money afterwards, so the bonus doesn't need to be free for the operator. I just want it to be
            unlikely that someone clears the rollover with only the bonus winnings.
          </p>
          <p>
            Basing it on deposit + winnings does that. Someone with only their bonus winnings has to
            wager far more than they have. Someone playing their $100 gets there easily. I simulated{' '}
            {(100000).toLocaleString()} players with $1 bets for each option:
          </p>
          <table className="paytable">
            <thead><tr><th>Rollover</th><th>Average to wager</th><th>Cleared with only the winnings</th><th>Cleared with the $100</th></tr></thead>
            <tbody>
              {ro.options.map((o) => (
                <tr key={o.multiple} className={o.multiple === A.rollover ? 'current' : undefined}>
                  <td>{o.multiple}× (deposit + winnings)</td><td>{usd(o.to_wager)}</td>
                  <td>{pct(o.winnings_only, 1)}</td><td>{pct(o.with_deposit, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            I went with <strong>{A.rollover}×</strong>: only {pct(chosen.winnings_only, 1)} of players clear it with the
            winnings alone, and {pct(chosen.with_deposit, 1)} of players clear it with their $100. Going higher
            starts blocking real players too. The rollover is the same for everyone, based on the $100,
            even for players who deposit more.
          </p>
        </section>

        <section>
          <h2>3. The assumptions</h2>
          <p>
            The game maths is exact, but how players behave isn't. These are the assumptions, and the
            results depend on them:
          </p>
          <table className="paytable">
            <thead><tr><th>Assumption</th><th>Value</th></tr></thead>
            <tbody>
              <tr><td>Players</td><td>{A.players.toLocaleString()} with the bonus, followed for {A.days} days from their first deposit</td></tr>
              <tr><td>Player types</td><td>{pct(casual.share)} {casual.name}: {usd(casual.deposit)} deposits, {usd(casual.bet)} bets · {pct(high.share)} {high.name}: {usd(high.deposit)} deposits, {usd(high.bet)} bets</td></tr>
              <tr><td>Bonus hunters</td><td>{pct(A.hunters)} play only until the rollover is done, withdraw everything and leave</td></tr>
              <tr><td>How often they play</td><td>They start at {A.sessions_per_week[0]} to {A.sessions_per_week[1]} sessions a week, {A.session_spins[0]} to {A.session_spins[1]} spins each</td></tr>
              <tr><td>Playing becomes a habit</td><td>Their rate goes up {pct(A.play_rate_growth)} for every session they play (after 10 sessions they play {(1 + 10 * A.play_rate_growth).toFixed(1)}× as often), up to once a day</td></tr>
              <tr><td>The bonus gets them going</td><td>Bonus players start at {A.bonus_play_boost}× their normal rate, since they're incentivized to play</td></tr>
              <tr><td>When they cash out</td><td>When their balance reaches a goal (below). Never during a rollover.</td></tr>
              <tr><td>Depositing again</td><td>After going broke or cashing out: {pct(A.redeposit_first)} chance, then ×{A.redeposit_decay} each time ({pct(A.redeposit_first)}, {pct(A.redeposit_first * A.redeposit_decay)}, {pct(A.redeposit_first * A.redeposit_decay ** 2)}…). Otherwise they leave.</td></tr>
              <tr><td>Effect of the bonus</td><td>It brings in {pct(A.lift)} more first deposits than no bonus</td></tr>
            </tbody>
          </table>
          <table className="paytable">
            <thead><tr><th>Cashes out when the balance reaches</th><th>Share of players</th></tr></thead>
            <tbody>
              {A.win_goal.multiple.map((m, i) => (
                <tr key={i}><td>{m === null ? 'Never (plays until broke or the session ends)' : `${m}× their deposit`}</td><td>{pct(A.win_goal.share[i])}</td></tr>
              ))}
            </tbody>
          </table>
          <p>
            <strong>GGR</strong> (gross gaming revenue) is everything bet minus everything won. Bonus spins
            don't count as bets. <strong>NGR</strong> (net gaming revenue) is GGR minus the bonus cost, the money
            the bonus spins paid out. NGR is what the operator actually keeps: it's always equal to deposits
            minus withdrawals minus money still sitting in accounts, and the code checks that.
          </p>
        </section>

        <section>
          <h2>4. Results</h2>
          <p>
            I ran it twice: {W.players.toLocaleString()} players with the bonus, and {O.players.toLocaleString()} without it
            ({pct(A.lift)} fewer, since without the bonus fewer people deposit).
          </p>
          <MoneyChart />
          <table className="paytable">
            <thead><tr><th></th><th>With the bonus</th><th>Without</th></tr></thead>
            <tbody>
              <tr><td>Players</td><td>{W.players.toLocaleString()}</td><td>{O.players.toLocaleString()}</td></tr>
              <tr><td>Deposits</td><td>{M(W.deposits)}</td><td>{M(O.deposits)}</td></tr>
              <tr><td>Withdrawals</td><td>{M(W.withdrawals)}</td><td>{M(O.withdrawals)}</td></tr>
              <tr><td>GGR</td><td>{M(W.ggr)}</td><td>{M(O.ggr)}</td></tr>
              <tr><td>Bonus cost</td><td>{M(W.bonus_cost)}</td><td>–</td></tr>
              <tr><td>Deposited again at least once</td><td>{pct(W.redeposited)}</td><td>{pct(O.redeposited)}</td></tr>
              <tr><td>Still playing on day {A.days}</td><td>{pct(W.active_at_end, 1)}</td><td>{pct(O.active_at_end, 1)}</td></tr>
              <tr><td>NGR per player</td><td>{usd2(W.ngr_per_player)}</td><td>{usd2(O.ngr_per_player)}</td></tr>
            </tbody>
            <tfoot><tr><td>NGR</td><td>{M(W.ngr)}</td><td>{M(O.ngr)}</td></tr></tfoot>
          </table>
          <p>
            Most of the money comes in early. A $100 deposit at $1 a spin doesn't last long against a 4%
            edge and normal swings, so by day 30 most players have gone broke or cashed out and not come
            back. Almost everything after that comes from the few who keep redepositing.
          </p>

          <h3 className="sub">If they win on the bonus spins, do they play more?</h3>
          <p>
            Yes. The winnings just add to their balance, and more balance means more spins before going
            broke. But the operator doesn't make more from them, because the lucky ones also cash out more:
          </p>
          <table className="paytable">
            <thead><tr><th>Bonus spins won</th><th>Share of players</th><th>Spins played in {A.days} days</th><th>Deposited</th><th>NGR per player</th></tr></thead>
            <tbody>
              {R.by_bonus_win.map((b) => (
                <tr key={b.range[0]}>
                  <td>{b.range[1] === null ? `${usd(b.range[0]!)} or more` : `${usd(b.range[0]!)} to ${usd(b.range[1])}`}</td>
                  <td>{pct(b.share, 1)}</td><td>{Math.round(b.spins).toLocaleString()}</td><td>{usd(b.deposits)}</td><td>{usd2(b.ngr)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 className="sub">What about bonus hunters?</h3>
          <p>
            The {pct(R.hunters.share)} who play only to clear the rollover clear it {pct(R.hunters.completed)} of the time,
            and the operator makes {usd2(R.hunters.ngr)} per hunter on average. That's the rollover doing its job: to
            unlock about $9.60 of bonus, they have to wager about {usd(chosen.to_wager)}, and the 4% edge on that takes
            back about {usd(chosen.to_wager * 0.04)}. So hunters cost the operator roughly nothing.
          </p>
        </section>

        <section>
          <h2>5. So is it worth it?</h2>
          <p>
            Per player, the bonus reduces NGR by about {usd(O.ngr_per_player - W.ngr_per_player)}: NGR per player is {usd2(W.ngr_per_player)} with the bonus
            against {usd2(O.ngr_per_player)} without. But it brings in more players, and with {pct(A.lift)} more
            depositors the operator ends up with <strong>{usd(lift)} more NGR</strong> ({pct(lift / O.ngr, 1)}).
          </p>
          <p>
            Part of the bonus cost comes back on its own: bonus players start out playing more often, and
            since playing more makes them play even more, they get through their deposits and redeposit
            sooner. That's why NGR per player only drops by about {usd(O.ngr_per_player - W.ngr_per_player)}, even though the bonus
            costs about {usd(W.bonus_cost / W.players)} per player.
          </p>
          <p>
            The number that really matters is the <strong>break-even lift</strong>: the bonus pays for itself if it
            brings in at least <strong>{pct(breakEven, 1)}</strong> more depositors. If it brings in fewer, it's
            cheaper to not offer it. That's the number I'd want to measure with a real test before rolling
            out a bonus like this.
          </p>
          <p>
            <a href={CODE} target="_blank" rel="noreferrer">The simulation code is on GitHub ↗</a> It plays every
            session spin by spin on the same Neon 7s game, and every assumption above is one line in it.
          </p>
        </section>
      </main>
      <footer><a href="/slot/">Back to the slot machine maths</a> · <a href="/">Portfolio</a></footer>
    </>
  )
}
