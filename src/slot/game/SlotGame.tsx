import { useRef, useState } from 'react'
import { BASE_STRIPS, BONUS, BONUS_STRIPS, MAX_WIN, PAYLINES, PAYTABLE, PAYING, LINES, evaluate, spinGrid } from './engine'
import type { Grid, LineWin, Sym } from './engine'
import { SymbolArt } from './symbols'

// Fair randomness for play (the simulation uses a seeded generator instead).
const rng = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const LOOK: Record<Sym, string> = {
  SEVEN: '7s', BAR: 'BARs', BELL: 'bells', MELON: 'melons', GRAPE: 'grapes',
  CHERRY: 'cherries', LEMON: 'lemons', ORANGE: 'oranges', WILD: 'wilds', SCATTER: 'scatters',
}
const BETS = [1, 2, 5, 10]
const START = 1000

const Cell = ({ s, lit }: { s: Sym; lit: boolean }) => (
  <div className={`cell${lit ? ' lit' : ''}`}><SymbolArt s={s} /></div>
)

export default function SlotGame() {
  const [grid, setGrid] = useState<Grid>(() => spinGrid(BASE_STRIPS, rng))
  const [credits, setCredits] = useState(START)
  const [bet, setBet] = useState(1)
  const [busy, setBusy] = useState(false)
  const [wins, setWins] = useState<LineWin[]>([])
  const [msg, setMsg] = useState('Press SPIN')
  const [free, setFree] = useState<{ left: number; won: number } | null>(null)
  const spinning = useRef<boolean[]>([false, false, false, false, false])

  // Roll each reel through random symbols, stopping left to right on the final grid.
  async function animate(final: Grid, strips: Sym[][]) {
    setWins([])
    spinning.current = [true, true, true, true, true]
    const timer = setInterval(() => {
      setGrid((g) => g.map((col, i) => (spinning.current[i] ? spinGrid([strips[i]], rng)[0] : col)))
    }, 60)
    for (let i = 0; i < 5; i++) {
      await sleep(i === 0 ? 450 : 180)
      spinning.current[i] = false
      setGrid((g) => g.map((col, j) => (j === i ? final[i] : col)))
    }
    clearInterval(timer)
  }

  async function spin() {
    if (busy || credits < bet) return
    setBusy(true)
    setCredits((c) => c - bet)
    setMsg('Good luck…')
    const cap = MAX_WIN * bet

    const final = spinGrid(BASE_STRIPS, rng)
    await animate(final, BASE_STRIPS)
    const base = evaluate(final)
    let total = Math.min(base.pay * bet, cap)
    setWins(base.wins)
    setMsg(total > 0 ? `WIN ${fmt(total)}` : base.triggered ? '' : 'No win')

    if (base.triggered) {
      setMsg(`3 SCATTERS! ${BONUS.spins} FREE SPINS at ${BONUS.multiplier}×!`)
      await sleep(1400)
      let left = BONUS.spins
      while (left > 0 && total < cap) {
        left--
        setFree({ left, won: total })
        const g = spinGrid(BONUS_STRIPS, rng)
        await animate(g, BONUS_STRIPS)
        const r = evaluate(g)
        const w = r.pay * BONUS.multiplier * bet
        total = Math.min(total + w, cap)
        setWins(r.wins)
        if (r.triggered) { left += BONUS.spins; setMsg(`Retrigger! +${BONUS.spins} spins`) }
        else setMsg(w > 0 ? `+${fmt(w)}` : 'No win')
        setFree({ left, won: total })
        await sleep(w > 0 || r.triggered ? 900 : 350)
      }
      setFree(null)
      setMsg(`Bonus total: ${fmt(total)}${total >= cap ? ' (max win)' : ''}`)
    }
    setCredits((c) => c + total)
    setBusy(false)
  }

  const lit = new Set(wins.flatMap((w) => PAYLINES[w.line].slice(0, w.count).map((row, reel) => `${reel}-${row}`)))
  const broke = !busy && credits < bet

  return (
    <div className={`slot${free ? ' bonus' : ''}`}>
      <div className="marquee">{free ? `FREE SPINS · ${free.left} left · ${BONUS.multiplier}×` : 'NEON 7s'}</div>
      <div className="reels" aria-live="polite">
        {grid.map((col, reel) => (
          <div key={reel} className={`reel${spinning.current[reel] ? ' spinning' : ''}`}>
            {col.map((s, row) => <Cell key={row} s={s} lit={lit.has(`${reel}-${row}`)} />)}
          </div>
        ))}
      </div>
      <div className="readout">
        <span>{msg}</span>
        {wins.length > 0 && (
          <span className="lines">
            {wins.map((w) => `Line ${w.line + 1}: ${w.count} ${LOOK[w.symbol]}`).join(' · ')}
          </span>
        )}
      </div>
      <div className="controls">
        <div className="meter"><small>CREDITS</small><b>{fmt(credits)}</b></div>
        <div className="meter">
          <small>BET</small>
          <div className="bets">
            {BETS.map((b) => (
              <button key={b} className={b === bet ? 'on' : ''} disabled={busy} onClick={() => setBet(b)}>{b}</button>
            ))}
          </div>
        </div>
        {broke
          ? <button className="spin" onClick={() => setCredits(START)}>REFILL</button>
          : <button className="spin" disabled={busy} onClick={spin}>{free ? 'BONUS' : 'SPIN'}</button>}
      </div>
      <details className="pays">
        <summary>Paytable (per line, {LINES} lines, bet split evenly)</summary>
        <table>
          <thead><tr><th>Symbol</th><th>3</th><th>4</th><th>5</th></tr></thead>
          <tbody>
            {PAYING.map((s) => (
              <tr key={s}><td><SymbolArt s={s} /></td>{PAYTABLE[s].map((p, i) => <td key={i}>{p}</td>)}</tr>
            ))}
          </tbody>
        </table>
        <p>
          Pays are in line bets (your bet ÷ {LINES}). <SymbolArt s="WILD" /> appears on reels 2–4 and
          stands in for any symbol except the scatter. Three scatters <SymbolArt s="SCATTER" /> on reels 1, 3 and 5 start {BONUS.spins} free spins
          at {BONUS.multiplier}×, which can retrigger. Max win {MAX_WIN.toLocaleString()}× your bet. Play money only.
        </p>
      </details>
    </div>
  )
}

const fmt = (n: number) => n.toLocaleString('en-CA', { maximumFractionDigits: 2 })
