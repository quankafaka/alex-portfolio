import { useState } from 'react'
import { TOY, RTP, HIT, SIGMA, TOP_RTP, sigmaWithTop, simulate, pOperatorDown } from './toy'
import SlotGame from './game/SlotGame'
import { SymbolArt } from './game/symbols'
import './game/slot-game.css'
import { BASE_COUNTS, BASE_STRIPS, BONUS, BONUS_COUNTS, LINES, MAX_WIN, PAYTABLE, PICK, PRIZES, SYMBOLS, exactRtp, lineBreakdown } from './game/engine'
import type { Sym } from './game/engine'
import PY from '../../sim/results/rtp_1e09_seed1.json'

const SIM_CODE = 'https://github.com/quankafaka/alex-portfolio/tree/main/sim'
const SIM = { spins: PY.spins, rtp: PY.rtp, sigma: PY.sigma, hitRate: PY.hit_rate, triggerRate: PY.trigger_rate, pickRate: PY.pick_rate, capped: PY.capped, seconds: PY.seconds }

const EX = exactRtp()
const LINE_ROWS = lineBreakdown(BASE_COUNTS)

// The 7 worked through by hand: chance of 7-or-wild on each reel of the base game.
const S7 = BASE_COUNTS.map((c) => ((c.SEVEN ?? 0) + (c.WILD ?? 0)) / Object.values(c).reduce((a, b) => a + (b ?? 0), 0))
const SUB = ['₁', '₂', '₃', '₄', '₅']
const [a, b, c, d, e] = S7
const S7_ROWS = [
  ['Exactly 3', `${a} × ${b} × ${c} × (1 − ${d})`],
  ['Exactly 4', `${a} × ${b} × ${c} × ${d} × (1 − ${e})`],
  ['All 5', `${a} × ${b} × ${c} × ${d} × ${e}`],
]
const NAME: Record<Sym, string> = {
  SEVEN: 'Seven', BAR: 'Bar', BELL: 'Bell', MELON: 'Melon', GRAPE: 'Grapes',
  CHERRY: 'Cherry', LEMON: 'Lemon', ORANGE: 'Orange', WILD: 'Wild', SCATTER: 'Scatter', CHEST: 'Chest',
}
const TRIGGER_PARTS = BONUS.scatterReels.map((i) => `(3 × ${BASE_COUNTS[i].SCATTER} ÷ 40)`).join(' × ')
const PICK_PARTS = PICK.reels.map((i) => `(3 × ${BASE_COUNTS[i].CHEST} ÷ 40)`).join(' × ')
const PRIZE_ROWS: Record<(typeof PRIZES)[number], [string, string]> = {
  cash: [`${PICK.cash}× the bet`, 'paid straight away'],
  spins: [`${BONUS.spins} free spins at ${BONUS.multiplier}×`, 'the same round as 3 scatters'],
  multiplier: [`${PICK.multiplier}× line wins on the next ${PICK.multiplierSpins} spins`,
    `${PICK.multiplierSpins} × (${PICK.multiplier} − 1) × ${EX.base.toFixed(3)} extra`],
}
const LINE_ML = `<math display="block"><mtable columnalign="left"><mtr><mtd><mi>P</mi><mo>(</mo><mtext>exactly 3</mtext><mo>)</mo><mo>=</mo><msub><mi>p</mi><mn>1</mn></msub><msub><mi>p</mi><mn>2</mn></msub><msub><mi>p</mi><mn>3</mn></msub><mo>(</mo><mn>1</mn><mo>−</mo><msub><mi>p</mi><mn>4</mn></msub><mo>)</mo></mtd></mtr><mtr><mtd><mi>P</mi><mo>(</mo><mtext>exactly 4</mtext><mo>)</mo><mo>=</mo><msub><mi>p</mi><mn>1</mn></msub><msub><mi>p</mi><mn>2</mn></msub><msub><mi>p</mi><mn>3</mn></msub><msub><mi>p</mi><mn>4</mn></msub><mo>(</mo><mn>1</mn><mo>−</mo><msub><mi>p</mi><mn>5</mn></msub><mo>)</mo></mtd></mtr><mtr><mtd><mi>P</mi><mo>(</mo><mtext>all 5</mtext><mo>)</mo><mo>=</mo><msub><mi>p</mi><mn>1</mn></msub><msub><mi>p</mi><mn>2</mn></msub><msub><mi>p</mi><mn>3</mn></msub><msub><mi>p</mi><mn>4</mn></msub><msub><mi>p</mi><mn>5</mn></msub></mtd></mtr></mtable></math>`

// React 18's types have no MathML tags; these strings are our own static markup.
const M = ({ ml }: { ml: string }) => <div className="formula" dangerouslySetInnerHTML={{ __html: ml }} />

const RTP_ML = `<math display="block"><mtext>RTP</mtext><mo>=</mo><mfrac><mrow><mi mathvariant="double-struck">E</mi><mo>[</mo><mi>W</mi><mo>]</mo></mrow><mi>B</mi></mfrac><mo>=</mo><mfrac><mn>1</mn><mi>B</mi></mfrac><munder><mo>∑</mo><mrow><mi>o</mi><mo>∈</mo><mi>Ω</mi></mrow></munder><mi>p</mi><mo>(</mo><mi>o</mi><mo>)</mo><mo>·</mo><mi>w</mi><mo>(</mo><mi>o</mi><mo>)</mo></math>`
const LLN_ML = `<math display="block"><mfrac><mrow><msubsup><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></msubsup><msub><mi>W</mi><mi>i</mi></msub></mrow><mrow><mi>n</mi><mi>B</mi></mrow></mfrac><mover><mo>⟶</mo><mtext>a.s.</mtext></mover><mtext>RTP</mtext><mspace width="0.6em"/><mtext>as</mtext><mspace width="0.6em"/><mi>n</mi><mo>→</mo><mi>∞</mi></math>`
const CLT_ML = `<math display="block"><msub><mover><mtext>RTP</mtext><mo>^</mo></mover><mi>n</mi></msub><mo>≈</mo><mtext>RTP</mtext><mo>±</mo><mn>1.96</mn><mfrac><mi>σ</mi><msqrt><mi>n</mi></msqrt></mfrac></math>`

const OP_ML = `<math display="block"><mi>P</mi><mo>(</mo><mtext>operator is down after&#160;</mtext><mi>N</mi><mtext>&#160;spins</mtext><mo>)</mo><mo>≈</mo><mi mathvariant="normal">Φ</mi><mrow><mo>(</mo><mo>−</mo><mfrac><mrow><mo>(</mo><mn>1</mn><mo>−</mo><mtext>RTP</mtext><mo>)</mo><msqrt><mi>N</mi></msqrt></mrow><mi>σ</mi></mfrac><mo>)</mo></mrow></math>`
const N_ML = `<math display="block"><mi>N</mi><mo>≥</mo><msup><mrow><mo>(</mo><mfrac><mrow><mn>1.96</mn><mi>σ</mi></mrow><mrow><mn>1</mn><mo>−</mo><mtext>RTP</mtext></mrow></mfrac><mo>)</mo></mrow><mn>2</mn></msup><mo>=</mo><msup><mrow><mo>(</mo><mn>49</mn><mi>σ</mi><mo>)</mo></mrow><mn>2</mn></msup><mspace width="0.6em"/><mtext>at 96% RTP</mtext></math>`
const VAR_ML = `<math display="block"><mtext>RTP share</mtext><mo>=</mo><mi>p</mi><mi>w</mi><mspace width="2em"/><mtext>share of&#160;</mtext><mi mathvariant="double-struck">E</mi><mo>[</mo><msup><mi>W</mi><mn>2</mn></msup><mo>]</mo><mo>=</mo><mi>p</mi><msup><mi>w</mi><mn>2</mn></msup><mo>=</mo><mo>(</mo><mi>p</mi><mi>w</mi><mo>)</mo><mo>·</mo><mi>w</mi></math>`

const BONUS_ML = `<math display="block"><mi mathvariant="double-struck">E</mi><mo>[</mo><mtext>bonus win</mtext><mo>]</mo><mo>=</mo><mi>n</mi><mo>·</mo><mi>m</mi><mo>·</mo><msub><mi>μ</mi><mtext>bonus</mtext></msub></math>`
const RETRIG_ML = `<math display="block"><mi mathvariant="double-struck">E</mi><mo>[</mo><mi>S</mi><mo>]</mo><mo>=</mo><mi>n</mi><mo>+</mo><mi>n</mi><mi>r</mi><mo>·</mo><mi mathvariant="double-struck">E</mi><mo>[</mo><mi>S</mi><mo>]</mo><mspace width="1em"/><mo>⇒</mo><mspace width="1em"/><mi mathvariant="double-struck">E</mi><mo>[</mo><mi>S</mi><mo>]</mo><mo>=</mo><mfrac><mi>n</mi><mrow><mn>1</mn><mo>−</mo><mi>n</mi><mi>r</mi></mrow></mfrac></math>`
const SIGMA_SIM_ML = `<math display="block"><msup><mover><mi>σ</mi><mo>^</mo></mover><mn>2</mn></msup><mo>=</mo><mfrac><mn>1</mn><mi>n</mi></mfrac><munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></munderover><msubsup><mi>W</mi><mi>i</mi><mn>2</mn></msubsup><mo>−</mo><msup><mover><mtext>RTP</mtext><mo>^</mo></mover><mn>2</mn></msup></math>`
const PICK_ML = `<math display="block"><mi mathvariant="double-struck">E</mi><mo>[</mo><mtext>pick win</mtext><mo>]</mo><mo>=</mo><mtext>number of picks</mtext><mo>×</mo><mfrac><mtext>sum of the prizes</mtext><mtext>number of prizes</mtext></mfrac></math>`
const TOTAL_ML = `<math display="block"><mtext>RTP</mtext><mo>=</mo><msub><mtext>RTP</mtext><mtext>base</mtext></msub><mo>+</mo><mi>P</mi><mo>(</mo><mtext>trigger</mtext><mo>)</mo><mo>·</mo><mi mathvariant="double-struck">E</mi><mo>[</mo><mtext>bonus win</mtext><mo>]</mo></math>`

// Bonus example: 10 free spins, 3× multiplier, 1.5 bets average per free spin, triggers 1 in 150.
const FS = { n: 10, m: 3, mu: 1.5, oneIn: 150 }
const BONUS_EV = FS.n * FS.m * FS.mu
const BONUS_RTP = BONUS_EV / FS.oneIn
const RETRIG_SPINS = FS.n / (1 - FS.n / FS.oneIn) // retrigger chance per free spin = trigger chance

// Static screens for section 4: a spin that starts each bonus, with the trigger symbols lit.
const SCATTER_SPIN: Sym[][] = [
  ['CHERRY', 'SCATTER', 'LEMON'], ['BELL', 'GRAPE', 'WILD'], ['SCATTER', 'ORANGE', 'MELON'],
  ['LEMON', 'BAR', 'CHERRY'], ['GRAPE', 'CHERRY', 'SCATTER'],
]
const CHEST_SPIN: Sym[][] = [
  ['ORANGE', 'BELL', 'CHERRY'], ['CHEST', 'LEMON', 'GRAPE'], ['MELON', 'CHEST', 'BAR'],
  ['CHERRY', 'GRAPE', 'CHEST'], ['LEMON', 'SEVEN', 'ORANGE'],
]
function ReelPreview({ grid, lit, caption }: { grid: Sym[][]; lit: Sym; caption: string }) {
  return (
    <figure className="reel-preview">
      <div className="slot preview">
        <div className="reels">
          {grid.map((col, r) => (
            <div key={r} className="reel">
              {col.map((s, i) => <div key={i} className={`cell${s === lit ? ' lit' : ''}`}><SymbolArt s={s} /></div>)}
            </div>
          ))}
        </div>
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  )
}

const VOLS = [
  { label: 'Low', sigma: 5 },
  { label: 'Medium', sigma: 15 },
  { label: 'High', sigma: 30 },
]
const sigmaMax = (n: number) => ((1 - RTP) * Math.sqrt(n)) / 1.96
const SIGMA_MAX_ML = `<math display="block"><msub><mi>σ</mi><mtext>max</mtext></msub><mo>=</mo><mfrac><mrow><mo>(</mo><mn>1</mn><mo>−</mo><mtext>RTP</mtext><mo>)</mo><msqrt><mi>N</mi></msqrt></mrow><mn>1.96</mn></mfrac></math>`

function OperatorRisk() {
  const W = 800, H = 220, LO = 3, HI = 8, YMAX = 0.5 // N from 1,000 to 100M spins
  const x = (lg: number) => ((lg - LO) / (HI - LO)) * W
  const y = (p: number) => H - (p / YMAX) * H
  const line = (sigma: number) => {
    const pts: string[] = []
    for (let lg = LO; lg <= HI + 1e-9; lg += 0.05) pts.push(`${x(lg).toFixed(1)},${y(pOperatorDown(10 ** lg, sigma)).toFixed(1)}`)
    return 'M' + pts.join('L')
  }
  const safeAt = (sigma: number) => ((1.96 * sigma) / (1 - RTP)) ** 2
  const short = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n / 1e3)}K`)
  const at = (lg: number) => `${((lg - LO) / (HI - LO)) * 100}%`
  return (
    <figure className="sim">
      <h4 className="chart-title">Chance the operator is down, by spins played</h4>
      <div className="y-title">Probability operator is down</div>
      <div className="chart-plot with-y">
        {[0, 0.1, 0.2, 0.3, 0.4, 0.5].map((p) => (
          <span key={p} className="y-tick" style={{ top: `${(y(p) / H) * 100}%` }}>{p * 100}%</span>
        ))}
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img"
          aria-label="Chance the operator is behind, against spins played, for low, medium and high volatility">
          {[0.1, 0.2, 0.3, 0.4, 0.5].map((p) => <line key={p} x1="0" x2={W} y1={y(p)} y2={y(p)} className="grid" />)}
          <line x1="0" x2={W} y1={y(0.025)} y2={y(0.025)} className="target" />
          {VOLS.map((v, i) => <path key={v.label} className={`run run-${i}`} d={line(v.sigma)} />)}
        </svg>
        <span className="target-label op">2.5%</span>
        {VOLS.map((v, i) => {
          const n = safeAt(v.sigma)
          return (
            <span key={v.label} className={`safe-dot run-${i}-bg`} style={{ left: at(Math.log10(n)), top: `${(y(0.025) / H) * 100}%` }}>
              <b>{short(n)}</b>
            </span>
          )
        })}
      </div>
      <div className="sim-axis abs with-y">
        {([[3, '1K spins'], [5, '100K'], [7, '10M'], [8, '100M']] as const).map(([lg, l]) => (
          <span key={l} style={{ left: at(lg) }}>{l}</span>
        ))}
      </div>
      <div className="x-title with-y">Spins played (log scale)</div>
      <figcaption>
        <span><i className="key run-0-bg" /> Low σ = 5 <i className="key run-1-bg" /> Medium σ = 15 <i className="key run-2-bg" /> High σ = 30</span>
      </figcaption>
    </figure>
  )
}

const SPINS = 1_000_000
const PLAYERS = 3
const pct = (x: number, d = 1) => (x * 100).toFixed(d) + '%'

function Convergence() {
  const [runs, setRuns] = useState(() => Array.from({ length: PLAYERS }, () => simulate(SPINS)))
  const W = 800, H = 260, YMAX = 2.5
  const x = (n: number) => (Math.log10(n) / Math.log10(SPINS)) * W
  const y = (r: number) => H - (Math.min(r, YMAX) / YMAX) * H
  return (
    <figure className="sim">
      <h4 className="chart-title">Average return so far, for {PLAYERS} players spinning the toy machine</h4>
      <p className="chart-sub">Early on it jumps around a lot. The more spins, the closer every player gets to 96%.</p>
      <div className="y-title">RTP so far (%)</div>
      <div className="chart-plot with-y">
        {[0, 0.5, 1, 1.5, 2, 2.5].map((r) => (
          <span key={r} className="y-tick" style={{ top: `${(y(r) / H) * 100}%` }}>{r * 100}%</span>
        ))}
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img"
          aria-label={`Running return of ${PLAYERS} simulated players converging to 96% over ${SPINS.toLocaleString()} spins`}>
          {[0.5, 1, 1.5, 2, 2.5].map((r) => <line key={r} x1="0" x2={W} y1={y(r)} y2={y(r)} className="grid" />)}
          <line x1="0" x2={W} y1={y(RTP)} y2={y(RTP)} className="target" />
          {runs.map((r, i) => (
            <path key={i} className={`run run-${i}`} d={'M' + r.map(([n, v]) => `${x(n).toFixed(1)},${y(v).toFixed(1)}`).join('L')} />
          ))}
        </svg>
        <span className="target-label">96%</span>
      </div>
      <div className="sim-axis with-y"><span>1 spin</span><span>100</span><span>10K</span><span>1M spins</span></div>
      <div className="x-title with-y">Spins played (log scale)</div>
      <figcaption>
        <span>{PLAYERS} players, {SPINS.toLocaleString()} spins each (log scale). Every line ends near 96%.</span>
        <button className="button" onClick={() => setRuns(Array.from({ length: PLAYERS }, () => simulate(SPINS)))}>Run again</button>
      </figcaption>
    </figure>
  )
}

export default function SlotPage() {
  return (
    <>
      <nav>
        <a href="/" className="brand">← Alex Lê</a>
      </nav>
      <main className="slot-page">
        <header className="hero">
          <p className="eyebrow">Slot machine · The maths</p>
          <h1>Designing a slot machine that pays 96%</h1>
          <p className="lead">
            A slot machine is basically a list of everything that can happen on a spin, how often each
            one happens, and how much each one pays. Here I go through how I designed mine, step by step.
          </p>
        </header>

        <SlotGame />

        <section>
          <h2>1. Return to player</h2>
          <p>
            The return to player (RTP) is the share of every credit bet that the machine pays back on
            average. It is the expected win per spin, divided by the bet:
          </p>
          <M ml={RTP_ML} />
          <p className="muted">
            Ω is every possible outcome of a spin, <i>p(o)</i> its probability, <i>w(o)</i> what it pays,
            and <i>B</i> the bet. The outcomes must not overlap, and together they must cover every spin.
          </p>

          <h3 className="sub">A worked example</h3>
          <p>A toy three-reel machine with four winning outcomes, on a 1-credit bet:</p>
          <table className="paytable">
            <thead><tr><th>Outcome</th><th>Probability p(o)</th><th>Pays w(o)</th><th>p(o) · w(o)</th></tr></thead>
            <tbody>
              {TOY.map((o) => (
                <tr key={o.outcome}>
                  <td>{o.outcome}</td><td>{o.p.toFixed(3)}</td><td>{o.pay}</td><td>{(o.p * o.pay).toFixed(3)}</td>
                </tr>
              ))}
              <tr><td>No win</td><td>{(1 - HIT).toFixed(3)}</td><td>0</td><td>0.000</td></tr>
            </tbody>
            <tfoot><tr><td colSpan={3}>RTP</td><td>{RTP.toFixed(3)} = {pct(RTP, 0)}</td></tr></tfoot>
          </table>
          <p>
            For every 100 credits played, this machine pays back 96 on average, and the house keeps 4.
            It pays something on {pct(HIT)} of spins, the <em>hit frequency</em>.
          </p>
        </section>

        <section>
          <h2>2. The law of large numbers</h2>
          <p>
            Each spin is independent and identically distributed, so by the strong law of large numbers
            the average return over <i>n</i> spins converges to the RTP:
          </p>
          <M ml={LLN_ML} />
          <p>
            That is what makes 96% a promise the operator can rely on. Any single session can end far
            above or below it, but across millions of spins the machine pays back 96%, every time.
            Below, three players spin the toy machine a million times each:
          </p>
          <Convergence />
        </section>

        <section>
          <h2>3. How fast it gets there</h2>
          <p>
            The law of large numbers tells us the average ends up at 96%. It doesn't tell us how long
            that takes. For that we use the central limit theorem: after <i>n</i> spins, 95% of the time
            the realised RTP lands within
          </p>
          <M ml={CLT_ML} />
          <p>
            σ is the standard deviation of one spin's win. That's the game's <em>volatility</em>. For the
            toy machine σ ≈ {SIGMA.toFixed(2)}:
          </p>
          <table className="paytable">
            <thead><tr><th>Spins</th><th>Realised RTP, 95% of the time</th></tr></thead>
            <tbody>
              {[100, 1_000, 100_000, 10_000_000].map((n) => {
                const half = (1.96 * SIGMA) / Math.sqrt(n)
                return (
                  <tr key={n}>
                    <td>{n.toLocaleString()}</td>
                    <td>{pct(Math.max(0, RTP - half))} – {pct(RTP + half)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p>
            Same 96% either way. What changes is how long it takes to get there, and that depends on σ.
          </p>

          <h3 className="sub">The operator's question: when is the game safe?</h3>
          <p>
            Here's the problem we're solving. As the operator, we know the game keeps 4% of every bet on
            average. But that's only on average. If a few players hit big wins early, the game can lose
            money for a while, even though it's priced right. So the real question is: <strong>how many
            spins does the game need before we can be confident it's making money?</strong>
          </p>
          <p>
            The answer depends on two things: how much the game keeps (4%), and how much the results
            swing around (σ). The bigger the swings, the longer we have to wait.
          </p>
          <p>In maths terms, the chance we're still down after <i>N</i> spins is:</p>
          <M ml={OP_ML} />
          <p>
            Our 4% edge adds up with every spin, while the swings grow more slowly (with √<i>N</i>), so
            the edge always wins in the end. We call the game safe once there's only a 2.5% chance we're
            down. That's the same 1.96 as the 95% band above, just looking at the losing side. It
            happens once:
          </p>
          <M ml={N_ML} />
          <p>Plug in a low, medium and high σ and you get this:</p>
          <OperatorRisk />
          <p>
            Same 96% game, but the high-volatility one needs about 36× more play than the low one
            before it's safe. So as an operator, if we don't expect a lot of people to play this game,
            we shouldn't let volatility get too high. Otherwise a couple of big hits can keep the game
            in the red for months, even though the maths is right.
          </p>

          <h3 className="sub">Picking σ from the play we expect</h3>
          <p>Flip the formula around and we get the highest σ we can afford for the play we expect:</p>
          <M ml={SIGMA_MAX_ML} />
          <table className="paytable">
            <thead><tr><th>Spins we expect</th><th>Highest σ we can afford</th></tr></thead>
            <tbody>
              {[100_000, 1_000_000, 10_000_000, 100_000_000].map((n) => (
                <tr key={n}><td>{n.toLocaleString()}</td><td>{sigmaMax(n).toFixed(1)}</td></tr>
              ))}
            </tbody>
          </table>
          <p>
            So σ isn't something we pick for fun. We size it to how much play the game will get.
          </p>

          <h3 className="sub">What controls σ: rare wins that pay big</h3>
          <p>
            The idea is simple: <strong>an event with a low probability but a big reward is what drives the
            variance.</strong> That's the part of the design we change to move σ.
          </p>
          <p>
            Here's why. An outcome that pays <i>w</i> with probability <i>p</i> adds <i>pw</i> to the RTP,
            but <i>pw²</i> to E[W²], and the variance is E[W²] − RTP²:
          </p>
          <M ml={VAR_ML} />
          <p>
            The RTP grows with <i>w</i>, but the variance grows with <i>w²</i>. So take the toy machine's
            top prize, keep its RTP the same ({(TOP_RTP).toFixed(2)}), and just make it rarer and bigger (the green row is the toy machine as it is):
          </p>
          <table className="paytable">
            <thead><tr><th>Top prize pays</th><th>Chance</th><th>Adds to RTP</th><th>Adds to E[W²]</th><th>σ of the game</th></tr></thead>
            <tbody>
              {[10, 100, 1_000, 10_000].map((w) => (
                <tr key={w} className={w === TOY[0].pay ? 'current' : undefined}>
                  <td>{w.toLocaleString()}×</td>
                  <td>1 in {(w / TOP_RTP).toLocaleString()}</td>
                  <td>{TOP_RTP.toFixed(2)}</td>
                  <td>{(TOP_RTP * w).toLocaleString()}</td>
                  <td>{sigmaWithTop(w).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Every row is still a 96% game. The only thing that changed is how rare and how big the top
            prize is, and σ goes from {sigmaWithTop(10).toFixed(1)} to {sigmaWithTop(10_000).toFixed(1)}.
          </p>
          <p>
            So that's the lever. To bring σ down, make the big wins smaller and more frequent. To push
            it up, make them bigger and rarer. Free spins work the same way, and it's why games have
            a <em>max win cap</em>: it puts a ceiling on how big the rarest wins can get.
          </p>
          <p>
            <strong>For this game:</strong> I'm designing for modest traffic, so a calm-to-medium volatility (σ ≈ {SIM.sigma.toFixed(1)}, see section 5) and a
            max win of 1,000× the bet.
          </p>
        </section>

        <section>
          <h2>4. Bonus rounds</h2>
          <p>
            Some spins land 3 or more of a special symbol, a <em>scatter</em>. It counts anywhere on the
            screen, not just on a line. That sends the player into a bonus round, for example {FS.n} free
            spins. The way I see it, a bonus round is just the same machine with a new set of reel strips.
            Those strips have more high symbols and wilds, so free spins pay more than normal spins.
          </p>
          <ReelPreview grid={SCATTER_SPIN} lit="SCATTER"
            caption={`A scatter on reels 1, 3 and 5, anywhere on screen: ${BONUS.spins} free spins at ${BONUS.multiplier}×.`} />
          <p>
            So how do we fit something this complicated into our simple probability × pays table? We
            treat the whole bonus as one single outcome. We only need two numbers: how often it
            triggers, and how much it pays on average when it does.
          </p>
          <table className="paytable">
            <thead><tr><th>Outcome</th><th>Probability p(o)</th><th>Pays w(o)</th><th>p(o) · w(o)</th></tr></thead>
            <tbody>
              <tr><td>All base game line wins</td><td>…</td><td>…</td><td>{(RTP - BONUS_RTP).toFixed(3)}</td></tr>
              <tr><td>Bonus triggered</td><td>1 in {FS.oneIn}</td><td>{BONUS_EV} on average</td><td>{BONUS_RTP.toFixed(3)}</td></tr>
            </tbody>
            <tfoot><tr><td colSpan={3}>RTP</td><td>{RTP.toFixed(3)} = {pct(RTP, 0)}</td></tr></tfoot>
          </table>
          <p>
            Using the average is fine here. If the bonus pays {BONUS_EV} on average, then over millions of
            spins it's the same as paying exactly {BONUS_EV} every time it triggers. That's the law of large
            numbers from section 2 again. So the RTP is simply the base game plus the bonus:
          </p>
          <M ml={TOTAL_ML} />

          <h3 className="sub">How much the bonus pays on average</h3>
          <p>
            The bonus is its own small machine, so it has its own probability × pays table. On the bonus
            reel strips, an average free spin pays {FS.mu}× the bet. On top of that, every win in the bonus
            is multiplied by <i>m</i>: with {FS.m}×, a win that normally pays 10 pays 30. So for <i>n</i> free
            spins:
          </p>
          <M ml={BONUS_ML} />
          <p>
            {FS.n} free spins × {FS.m} × {FS.mu} = <strong>{BONUS_EV}</strong>. That's the {BONUS_EV} in the table:
            it's still a payout, just an average one. The bonus row then adds 1/{FS.oneIn} × {BONUS_EV}
            {' '}= {BONUS_RTP.toFixed(2)} to the RTP, so the base game only needs to return {pct(RTP - BONUS_RTP, 0)} to
            land on 96% overall.
          </p>

          <h3 className="sub">Retriggers</h3>
          <p>
            Sometimes the scatters land again during the free spins, and the player gets {FS.n} more. So how
            many free spins should we expect in total? Each spin has a small chance <i>r</i> of adding <i>n</i>{" "}
            more, and those extra spins can retrigger too. Written out, the expected number of free
            spins <i>S</i> is:
          </p>
          <M ml={RETRIG_ML} />
          <p>
            With r = 1/{FS.oneIn}, that's {RETRIG_SPINS.toFixed(1)} spins on average instead of {FS.n}, so the bonus pays
            a bit more than {BONUS_EV}. It only works if <i>n × r</i> is below 1. If each spin added one or more
            new spins on average, the bonus would keep going forever.
          </p>

          <h3 className="sub">Pick games</h3>
          <p>
            In a pick game, the player gets a few boxes that all look the same, and each one hides a
            prize. They open one (or more) and win what's inside. Since the prizes get shuffled every
            time, it doesn't matter which box they open: every prize has the same chance.
          </p>
          <ReelPreview grid={CHEST_SPIN} lit="CHEST"
            caption="A chest on reels 2, 3 and 4: pick 1 of 3 hidden prizes." />
          <p>So the average win is just:</p>
          <M ml={PICK_ML} />
          <p>
            For example, pick 1 of 3 boxes hiding 10, 20 and 60 bets: on average that's (10 + 20 + 60) ÷ 3
            = 30 bets. Pick 2 of them and it's 2 × 30 = 60. The prizes don't even have to be cash. A prize
            can be a free spins round, which is worth its own average from above, so it goes into the sum
            like any other number.
          </p>

          <h3 className="sub">Measuring σ: simulation</h3>
          <p>
            The RTP only needs averages, so the formulas give it exactly. σ needs the average of
            the <em>squared</em> win, and that's much harder: the {LINES} lines share the same symbols,
            retriggers make the bonus length random, and the {MAX_WIN.toLocaleString()}× cap cuts off the top. So
            instead of a formula, I measure σ by playing the game a billion times (section 5). The bonus
            is still where most of it comes from: it's the rare-but-big win from section 3.
          </p>
        </section>

        <section>
          <h2>5. The real game: Neon 7s</h2>
          <p>
            Everything above, put together. Neon 7s is a 5-reel, 3-row slot with {LINES} paylines, wilds,
            free spins and a pick game. You can play it at the top of this page. Here's how its 96% is built.
          </p>

          <h3 className="sub">The reel strips</h3>
          <p>
            Each reel is a strip of {BASE_STRIPS[0].length} symbols. This table is really the whole design: how
            many of each symbol sits on each reel. Wilds and chests only go on reels 2 to 4, scatters only on
            reels 1, 3 and 5. The free spins use their own, richer strips, with no chests.
          </p>
          <Strips />

          <h3 className="sub">The exact RTP of the line wins</h3>
          <p>
            Every payline looks at one random stop on each reel, so every line has the same odds. That
            means one line's average pay is the game's RTP from line wins. For a symbol, call <i>p₁</i> to <i>p₅</i> the
            chance that reel shows it, counting a wild as the symbol (reel 1 has no wilds).
            Wins count from the left, so:
          </p>
          <M ml={LINE_ML} />
          <p>
            <strong>Example: the 7 in the base game.</strong> Each reel has {BASE_COUNTS[0].SEVEN} sevens out
            of 40. Reels 2 to 4 also have wilds, and a wild counts as a 7 too:
          </p>
          <table className="paytable">
            <thead><tr><th></th>{BASE_COUNTS.map((_, i) => <th key={i}>Reel {i + 1}</th>)}</tr></thead>
            <tbody>
              <tr><td>7s + wilds</td>{BASE_COUNTS.map((c, i) => <td key={i}>{c.SEVEN}{c.WILD ? ` + ${c.WILD}` : ''}</td>)}</tr>
              <tr><td>Chance</td>{S7.map((q, i) => <td key={i}>p{SUB[i]} = {q}</td>)}</tr>
            </tbody>
          </table>
          <table className="paytable">
            <thead><tr><th>Win</th><th>Probability</th><th></th><th>Pays</th><th>Adds to RTP</th></tr></thead>
            <tbody>
              {S7_ROWS.map(([label, calc], k) => (
                <tr key={k}>
                  <td>{label}</td><td>{calc}</td><td>1 in {Math.round(1 / LINE_ROWS[0].exactly[k]).toLocaleString('en-CA')}</td>
                  <td>{PAYTABLE.SEVEN[k]}</td><td>{pct(LINE_ROWS[0].exactly[k] * PAYTABLE.SEVEN[k], 2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><td colSpan={4}>The 7 adds</td><td>{pct(LINE_ROWS[0].rtp, 2)}</td></tr></tfoot>
          </table>
          <p>
            Two things to watch: the wilds raise the chance on reels 2 to 4, and for "exactly 3" reel 5
            doesn't matter, because the line already stopped at reel 4.
          </p>
          <p>Multiply each by the paytable (in line bets) and add up over the 8 symbols:</p>
          <table className="paytable">
            <thead><tr><th>Symbol</th><th>3 pays</th><th>4 pays</th><th>5 pays</th><th>Adds to RTP</th></tr></thead>
            <tbody>
              {LINE_ROWS.map((r) => (
                <tr key={r.symbol}><td className="symcell"><SymbolArt s={r.symbol} /> {NAME[r.symbol]}</td>{PAYTABLE[r.symbol].map((p, k) => <td key={k}>{p}</td>)}<td>{pct(r.rtp, 2)}</td></tr>
              ))}
            </tbody>
            <tfoot><tr><td colSpan={4}>Base game line wins</td><td>{pct(EX.base, 2)}</td></tr></tfoot>
          </table>

          <h3 className="sub">The free spins</h3>
          <p>
            A scatter shows on a reel with probability 3 × (scatters on the strip) ÷ 40, because there are
            3 rows. The bonus needs all three, so it triggers with
            probability {TRIGGER_PARTS} = <strong>1 in {(1 / EX.trigger).toFixed(1)}</strong>.
          </p>
          <p>
            On the free-spin strips an average spin pays {(EX.perFreeSpin / BONUS.multiplier).toFixed(2)}× the bet,
            so {EX.perFreeSpin.toFixed(2)}× with the {BONUS.multiplier}× multiplier. Retriggers happen 1 in {(1 / EX.retrigger).toFixed(0)} free
            spins, so we expect {EX.expectedSpins.toFixed(2)} spins instead of {BONUS.spins}. That makes the bonus
            pay {EX.bonusAverage.toFixed(1)} bets on average.
          </p>

          <h3 className="sub">The pick game</h3>
          <p>
            A chest on each of reels 2, 3 and 4 starts the pick game. Same idea as the scatters, so it
            triggers with probability {PICK_PARTS} = <strong>1 in {(1 / EX.pickTrigger).toFixed(1)}</strong>.
            The player sees 3 identical chests and opens one. Each prize is worth:
          </p>
          <table className="paytable">
            <thead><tr><th>Prize</th><th>How it's worth that</th><th>Average value (bets)</th></tr></thead>
            <tbody>
              {PRIZES.map((p) => (
                <tr key={p}><td>{PRIZE_ROWS[p][0]}</td><td>{PRIZE_ROWS[p][1]}</td><td>{EX.prizeValue[p].toFixed(2)}</td></tr>
              ))}
            </tbody>
            <tfoot><tr><td colSpan={2}>Average of the three</td><td>{EX.pickAverage.toFixed(2)}</td></tr></tfoot>
          </table>
          <p>
            The multiplier prize is worth the extra it adds: on the next {PICK.multiplierSpins} spins every line win
            pays {PICK.multiplier}× instead of 1×, and an average spin's line wins are {EX.base.toFixed(3)} bets. The player
            still pays for those spins; they just win more on them.
          </p>
          <table className="paytable">
            <thead><tr><th>Outcome</th><th>Probability p(o)</th><th>Pays w(o)</th><th>p(o) · w(o)</th></tr></thead>
            <tbody>
              <tr><td>All base game line wins</td><td>…</td><td>…</td><td>{EX.base.toFixed(4)}</td></tr>
              <tr><td>Free spins triggered</td><td>1 in {(1 / EX.trigger).toFixed(1)}</td><td>{EX.bonusAverage.toFixed(1)} on average</td><td>{EX.bonus.toFixed(4)}</td></tr>
              <tr><td>Pick game triggered</td><td>1 in {(1 / EX.pickTrigger).toFixed(1)}</td><td>{EX.pickAverage.toFixed(1)} on average</td><td>{EX.pick.toFixed(4)}</td></tr>
            </tbody>
            <tfoot><tr><td colSpan={3}>RTP</td><td>{EX.total.toFixed(4)} = {pct(EX.total, 2)}</td></tr></tfoot>
          </table>

          <h3 className="sub">Checking it: {SIM.spins.toLocaleString()} spins</h3>
          <p>
            The exact numbers come from the formulas. To check the game really does what the maths
            says, I played it {SIM.spins.toLocaleString()} times. For that I wrote a fast version of the
            game in Python that plays thousands of spins at once on every CPU core: a billion spins take
            about {Math.round(SIM.seconds)} seconds on my laptop. It reads the reel strips and paytable from this
            game's code, so both always play the same game. <a href={SIM_CODE} target="_blank" rel="noreferrer">The
            simulation code is on GitHub ↗</a>
          </p>
          <p>Each simulated spin works just like a real one:</p>
          <ol className="sim-steps">
            <li>
              Each reel is a strip of {BASE_STRIPS[0].length} symbols. The computer draws a random number from 0
              to {BASE_STRIPS[0].length - 1} for each reel, and that's the spot on the strip where the reel stops.
            </li>
            <li>That spot and the two symbols after it are what the reel shows, so we get the 5 × 3 screen.</li>
            <li>It adds up the wins on the {LINES} lines.</li>
            <li>If a bonus lands, it plays that too, with more random numbers.</li>
          </ol>
          <p>
            Do that a billion times, add up everything won, divide by everything bet, and you get the RTP.
          </p>
          <p>
            For σ, I also add up every win squared along the way. σ is how far a spin's win typically is
            from the average, and it comes straight from those two totals, with <i>W<sub>i</sub></i> the win on
            spin <i>i</i> in bets:
          </p>
          <M ml={SIGMA_SIM_ML} />
          <p>
            In words: the average of the squared wins, minus the average win squared. σ is the square
            root of that. With a billion spins this gives σ = {SIM.sigma.toFixed(2)}. It only needs two running totals, so
            the computer never has to keep a billion wins in memory.
          </p>
          <p>
            To make it fast, the billion spins are split over the 8 cores of my laptop, and each core plays
            its share 32,768 spins at a time using NumPy instead of one by one. The random numbers come from a formula and a
            starting number called a seed, so anyone who runs the code with the same seed gets exactly the
            same billion spins. The game at the top of the page uses the browser's secure random numbers
            instead, so no one can predict a spin.
          </p>
          <table className="paytable">
            <thead><tr><th></th><th>Exact</th><th>Simulated</th></tr></thead>
            <tbody>
              <tr><td>RTP</td><td>{pct(EX.total, 2)}</td><td>{pct(SIM.rtp, 2)}</td></tr>
              <tr><td>Free spins trigger</td><td>1 in {(1 / EX.trigger).toFixed(1)}</td><td>1 in {(1 / SIM.triggerRate).toFixed(1)}</td></tr>
              <tr><td>Pick game trigger</td><td>1 in {(1 / EX.pickTrigger).toFixed(1)}</td><td>1 in {(1 / SIM.pickRate).toFixed(1)}</td></tr>
              <tr><td>Hit frequency (any win)</td><td>–</td><td>{pct(SIM.hitRate)}</td></tr>
              <tr><td>σ per spin (volatility)</td><td>–</td><td>{SIM.sigma.toFixed(2)}</td></tr>
              <tr><td>Times the {MAX_WIN.toLocaleString()}× cap was hit</td><td>–</td><td>{SIM.capped}</td></tr>
            </tbody>
          </table>
          <p>
            With σ = {SIM.sigma.toFixed(1)}, {SIM.spins.toLocaleString()} spins should land within
            ±{pct((3 * SIM.sigma) / Math.sqrt(SIM.spins), 2)} of the exact RTP almost every time, and it does. Hit frequency
            and σ can't be read off the formulas easily, because the 20 lines share the same reels, so
            the simulation is how we measure them.
          </p>
          <p>
            <strong>Volatility:</strong> σ ≈ {SIM.sigma.toFixed(1)} is on the calm side. From section 3, the game is safe
            for the operator after about (49 × {SIM.sigma.toFixed(1)})² ≈ {Math.round((49 * SIM.sigma) ** 2 / 1000)}K spins, which
            fits a game with modest traffic.
          </p>
        </section>

        <section className="next">
          <h2>Next: deposit bonus valuation, GGR and NGR simulation</h2>
          <p>
            Operators give bonuses like "deposit $100, get 10 free spins" to get players in. The bonus
            costs money, so is it worth it? I simulated 100,000 players on Neon 7s for 90 days, with and
            without the bonus, and tracked GGR and NGR to find out.
          </p>
          <a className="button" href="/bonus/">Read the bonus valuation →</a>
        </section>
      </main>
      <footer><a href="/">Back to the portfolio</a></footer>
    </>
  )
}

// Reel strip tables, as symbol counts or as the chance one row of that reel shows the symbol.
function Strips() {
  const [prob, setProb] = useState(false)
  return (
    <>
      <div className="toggle">
        <button className={prob ? '' : 'on'} onClick={() => setProb(false)}>Counts</button>
        <button className={prob ? 'on' : ''} onClick={() => setProb(true)}>Probabilities</button>
      </div>
      {prob && <p className="chart-sub">Chance that one row of the reel shows the symbol: its count ÷ the strip length.</p>}
      <div className="strips">
        {([['Base game', BASE_COUNTS], ['Free spins', BONUS_COUNTS]] as const).map(([title, counts]) => {
          const len = counts.map((c) => Object.values(c).reduce((a, b) => a + (b ?? 0), 0))
          return (
            <table key={title} className="paytable">
              <thead><tr><th>{title}</th>{counts.map((_, i) => <th key={i}>Reel {i + 1}</th>)}</tr></thead>
              <tbody>
                {SYMBOLS.map((s) => (
                  <tr key={s}><td className="symcell"><SymbolArt s={s} /> {NAME[s]}</td>{counts.map((c, i) => (
                    <td key={i}>{!c[s] ? '–' : prob ? pct(c[s]! / len[i], 1) : c[s]}</td>
                  ))}</tr>
                ))}
                <tr><td>Total</td>{len.map((l, i) => <td key={i}>{prob ? '100%' : l}</td>)}</tr>
              </tbody>
            </table>
          )
        })}
      </div>
    </>
  )
}
