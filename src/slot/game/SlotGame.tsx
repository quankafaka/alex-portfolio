import { useRef, useState } from 'react'
import { BASE_STRIPS, BONUS, BONUS_STRIPS, MAX_WIN, PAYLINES, PAYTABLE, PAYING, LINES, PICK, PRIZES, evaluate, spinGrid } from './engine'
import type { Grid, LineWin, Prize, Sym } from './engine'
import { SymbolArt } from './symbols'

// Fair randomness for play (the simulation uses a seeded generator instead).
const rng = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const LOOK: Record<Sym, string> = {
  SEVEN: '7s', BAR: 'BARs', BELL: 'bells', MELON: 'melons', GRAPE: 'grapes',
  CHERRY: 'cherries', LEMON: 'lemons', ORANGE: 'oranges', WILD: 'wilds', SCATTER: 'scatters', CHEST: 'chests',
}
const PRIZE_TEXT: Record<Prize, string> = {
  cash: `${PICK.cash}× BET`,
  spins: `${BONUS.spins} FREE SPINS`,
  multiplier: `${PICK.multiplier}× NEXT ${PICK.multiplierSpins} SPINS`,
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
  const [pick, setPick] = useState<{ prizes: Prize[]; opened: number | null } | null>(null)
  const [boosted, setBoosted] = useState(0) // paid spins left with multiplied line wins
  const spinning = useRef<boolean[]>([false, false, false, false, false])
  const choose = useRef<(i: number) => void>(() => {})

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

  // Free spins on top of the spin's win so far (in credits); stops early at the max win.
  async function freeSpins(total: number, cap: number) {
    setMsg(`${BONUS.spins} FREE SPINS at ${BONUS.multiplier}×!`)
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
    return total
  }

  // Three identical chests; the prizes are shuffled into them and stay hidden until one is opened.
  async function pickGame(): Promise<Prize> {
    const prizes = [...PRIZES]
    for (let i = prizes.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[prizes[i], prizes[j]] = [prizes[j], prizes[i]]
    }
    setMsg('3 CHESTS! Pick one')
    setPick({ prizes, opened: null })
    const opened = await new Promise<number>((resolve) => { choose.current = resolve })
    setPick({ prizes, opened })
    setMsg(`You won ${PRIZE_TEXT[prizes[opened]]}!`)
    await sleep(1800)
    setPick(null)
    return prizes[opened]
  }

  async function spin() {
    if (busy || credits < bet) return
    setBusy(true)
    setCredits((c) => c - bet)
    setMsg('Good luck…')
    const cap = MAX_WIN * bet
    const boost = boosted > 0 ? PICK.multiplier : 1
    if (boosted > 0) setBoosted((n) => n - 1)

    const final = spinGrid(BASE_STRIPS, rng)
    await animate(final, BASE_STRIPS)
    const base = evaluate(final)
    let total = Math.min(base.pay * boost * bet, cap)
    setWins(base.wins)
    setMsg(total > 0 ? `WIN ${fmt(total)}${boost > 1 ? ` (${boost}×)` : ''}` : 'No win')

    if (base.triggered) {
      await sleep(600)
      total = await freeSpins(total, cap)
      setMsg(`Bonus total: ${fmt(total)}${total >= cap ? ' (max win)' : ''}`)
    }
    if (base.pick) {
      await sleep(600)
      const prize = await pickGame()
      if (prize === 'cash') total = Math.min(total + PICK.cash * bet, cap)
      else if (prize === 'spins') total = await freeSpins(total, cap)
      else setBoosted((n) => n + PICK.multiplierSpins)
      setMsg(prize === 'multiplier' ? `Next ${PICK.multiplierSpins} spins pay ${PICK.multiplier}×!` : `Total win: ${fmt(total)}`)
    }
    setCredits((c) => c + total)
    setBusy(false)
  }

  const lit = new Set(wins.flatMap((w) => PAYLINES[w.line].slice(0, w.count).map((row, reel) => `${reel}-${row}`)))
  const broke = !busy && credits < bet

  return (
    <div className={`slot${free ? ' bonus' : ''}`}>
      <div className="marquee">
        {free ? `FREE SPINS · ${free.left} left · ${BONUS.multiplier}×`
          : boosted > 0 ? `${PICK.multiplier}× WINS · ${boosted} spin${boosted > 1 ? "s" : ""} left` : 'NEON 7s'}
      </div>
      <div className="reels" aria-live="polite">
        {pick && (
          <div className="pick">
            <b>{pick.opened === null ? 'PICK A CHEST' : 'YOUR PRIZE'}</b>
            <div className="chests">
              {pick.prizes.map((p, i) => (
                <button key={i} disabled={pick.opened !== null} onClick={() => choose.current(i)}
                  className={pick.opened === null ? '' : i === pick.opened ? 'won' : 'missed'}>
                  {pick.opened === null ? <SymbolArt s="CHEST" /> : <span>{PRIZE_TEXT[p]}</span>}
                </button>
              ))}
            </div>
          </div>
        )}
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
          Pays are in line bets (your bet ÷ {LINES}). Wins count from reel 1, and only the highest win
          pays on each line (5 in a row pays the 5 prize, not 3 + 4 + 5). <SymbolArt s="WILD" /> appears on reels 2–4 and
          stands in for any symbol except the scatter. Three scatters <SymbolArt s="SCATTER" /> on reels 1, 3 and 5 start {BONUS.spins} free spins
          at {BONUS.multiplier}×, which can retrigger. A chest <SymbolArt s="CHEST" /> on each of reels 2, 3 and 4 starts the
          pick game: open 1 of 3 chests for {PICK.cash}× your bet, {BONUS.spins} free spins, or {PICK.multiplier}× line wins on
          your next {PICK.multiplierSpins} spins. Max win {MAX_WIN.toLocaleString()}× your bet. Play money only.
        </p>
      </details>
    </div>
  )
}

const fmt = (n: number) => n.toLocaleString('en-CA', { maximumFractionDigits: 2 })
