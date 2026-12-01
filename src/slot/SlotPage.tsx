import { useState } from 'react'
import { TOY, RTP, HIT, SIGMA, TOP_RTP, sigmaWithTop, simulate, pOperatorDown } from './toy'

// React 18's types have no MathML tags; these strings are our own static markup.
const M = ({ ml }: { ml: string }) => <div className="formula" dangerouslySetInnerHTML={{ __html: ml }} />

const RTP_ML = `<math display="block"><mtext>RTP</mtext><mo>=</mo><mfrac><mrow><mi mathvariant="double-struck">E</mi><mo>[</mo><mi>W</mi><mo>]</mo></mrow><mi>B</mi></mfrac><mo>=</mo><mfrac><mn>1</mn><mi>B</mi></mfrac><munder><mo>∑</mo><mrow><mi>o</mi><mo>∈</mo><mi>Ω</mi></mrow></munder><mi>p</mi><mo>(</mo><mi>o</mi><mo>)</mo><mo>·</mo><mi>w</mi><mo>(</mo><mi>o</mi><mo>)</mo></math>`
const LLN_ML = `<math display="block"><mfrac><mrow><msubsup><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></msubsup><msub><mi>W</mi><mi>i</mi></msub></mrow><mrow><mi>n</mi><mi>B</mi></mrow></mfrac><mover><mo>⟶</mo><mtext>a.s.</mtext></mover><mtext>RTP</mtext><mspace width="0.6em"/><mtext>as</mtext><mspace width="0.6em"/><mi>n</mi><mo>→</mo><mi>∞</mi></math>`
const CLT_ML = `<math display="block"><msub><mover><mtext>RTP</mtext><mo>^</mo></mover><mi>n</mi></msub><mo>≈</mo><mtext>RTP</mtext><mo>±</mo><mn>1.96</mn><mfrac><mi>σ</mi><msqrt><mi>n</mi></msqrt></mfrac></math>`

const OP_ML = `<math display="block"><mi>P</mi><mo>(</mo><mtext>operator is down after&#160;</mtext><mi>N</mi><mtext>&#160;spins</mtext><mo>)</mo><mo>≈</mo><mi mathvariant="normal">Φ</mi><mrow><mo>(</mo><mo>−</mo><mfrac><mrow><mo>(</mo><mn>1</mn><mo>−</mo><mtext>RTP</mtext><mo>)</mo><msqrt><mi>N</mi></msqrt></mrow><mi>σ</mi></mfrac><mo>)</mo></mrow></math>`
const N_ML = `<math display="block"><mi>N</mi><mo>≥</mo><msup><mrow><mo>(</mo><mfrac><mrow><mn>1.96</mn><mi>σ</mi></mrow><mrow><mn>1</mn><mo>−</mo><mtext>RTP</mtext></mrow></mfrac><mo>)</mo></mrow><mn>2</mn></msup><mo>=</mo><msup><mrow><mo>(</mo><mn>49</mn><mi>σ</mi><mo>)</mo></mrow><mn>2</mn></msup><mspace width="0.6em"/><mtext>at 96% RTP</mtext></math>`
const VAR_ML = `<math display="block"><mtext>RTP share</mtext><mo>=</mo><mi>p</mi><mi>w</mi><mspace width="2em"/><mtext>share of&#160;</mtext><mi mathvariant="double-struck">E</mi><mo>[</mo><msup><mi>W</mi><mn>2</mn></msup><mo>]</mo><mo>=</mo><mi>p</mi><msup><mi>w</mi><mn>2</mn></msup><mo>=</mo><mo>(</mo><mi>p</mi><mi>w</mi><mo>)</mo><mo>·</mo><mi>w</mi></math>`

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
  return (
    <figure className="sim">
      <div className="chart-plot">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img"
          aria-label="Chance the operator is behind, against spins played, for low, medium and high volatility">
          <line x1="0" x2={W} y1={y(0.025)} y2={y(0.025)} className="target" />
          {VOLS.map((v, i) => <path key={v.label} className={`run run-${i}`} d={line(v.sigma)} />)}
        </svg>
        <div className="chart-axis"><span>50%</span><span>0%</span></div>
      </div>
      <div className="sim-axis"><span>1K spins</span><span>100K</span><span>10M</span><span>100M</span></div>
      <figcaption>
        <span><i className="key run-0-bg" /> Low σ = 5 <i className="key run-1-bg" /> Medium σ = 15 <i className="key run-2-bg" /> High σ = 30</span>
        <span>Dashed: 2.5%</span>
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
      <div className="chart-plot">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img"
          aria-label={`Running return of ${PLAYERS} simulated players converging to 96% over ${SPINS.toLocaleString()} spins`}>
          <line x1="0" x2={W} y1={y(RTP)} y2={y(RTP)} className="target" />
          {runs.map((r, i) => (
            <path key={i} className={`run run-${i}`} d={'M' + r.map(([n, v]) => `${x(n).toFixed(1)},${y(v).toFixed(1)}`).join('L')} />
          ))}
        </svg>
        <span className="target-label">96%</span>
      </div>
      <div className="sim-axis"><span>1 spin</span><span>100</span><span>10K</span><span>1M spins</span></div>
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
            A bonus round is just one more outcome: its payout is the expected total win of the bonus.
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

          <h3 className="sub">What this means for the operator</h3>
          <p>
            On the operator's side, we keep 4% of everything bet on average, but we can still be down
            after <i>N</i> spins:
          </p>
          <M ml={OP_ML} />
          <p>
            The edge grows with <i>N</i> but the noise only grows with √<i>N</i>, so we always get there
            in the end. To be 97.5% sure we're ahead, we need
          </p>
          <M ml={N_ML} />
          <p>
            So as an operator, if we don't expect a lot of people to play this game, we shouldn't let
            volatility get too high. Otherwise a couple of big hits can keep the game in the red for
            months, even though the maths is right.
          </p>
          <OperatorRisk />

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
            <strong>For this game:</strong> I'm designing for modest traffic, so medium volatility and a
            max win of 1,000× the bet.
          </p>
        </section>

        <section className="next">
          <h2>Coming next</h2>
          <p className="muted">
            The real game: a retro-styled 5-reel slot with wilds and free spins, its reel strips and
            paytable, an exact RTP from enumerating every reel stop, and a simulation of millions of
            spins to check it.
          </p>
        </section>
      </main>
      <footer><a href="/">Back to the portfolio</a></footer>
    </>
  )
}
