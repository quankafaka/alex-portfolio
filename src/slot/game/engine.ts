// Retro slot: 5 reels × 3 rows, 20 paylines, wins left to right, wilds on reels 2–4,
// scatters on reels 1, 3, 5 trigger free spins with their own reel strips and a multiplier.
// Everything here is plain maths with no UI, so the page, the game and the checks share it.

export const SYMBOLS = ['SEVEN', 'BAR', 'BELL', 'MELON', 'GRAPE', 'CHERRY', 'LEMON', 'ORANGE', 'WILD', 'SCATTER'] as const
export type Sym = (typeof SYMBOLS)[number]
export const PAYING: Sym[] = ['SEVEN', 'BAR', 'BELL', 'MELON', 'GRAPE', 'CHERRY', 'LEMON', 'ORANGE']

// Pays per line, in line bets, for 3 / 4 / 5 in a row from the left.
export const PAYTABLE: Record<string, [number, number, number]> = {
  SEVEN: [100, 450, 1700],
  BAR: [60, 225, 900],
  BELL: [35, 140, 450],
  MELON: [26, 70, 225],
  GRAPE: [20, 55, 180],
  CHERRY: [10, 25, 90],
  LEMON: [8, 20, 70],
  ORANGE: [8, 20, 70],
}

export const LINES = 20
// Row (0 top, 1 middle, 2 bottom) on each reel, for each payline.
export const PAYLINES: number[][] = [
  [1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2],
  [0, 0, 1, 0, 0], [2, 2, 1, 2, 2], [1, 2, 2, 2, 1], [1, 0, 0, 0, 1], [1, 0, 1, 0, 1],
  [1, 2, 1, 2, 1], [0, 1, 0, 1, 0], [2, 1, 2, 1, 2], [1, 1, 0, 1, 1], [1, 1, 2, 1, 1],
  [0, 1, 1, 1, 0], [2, 1, 1, 1, 2], [0, 2, 0, 2, 0], [2, 0, 2, 0, 2], [0, 2, 2, 2, 0],
]

export const BONUS = { spins: 10, multiplier: 3, scatterReels: [0, 2, 4] }
export const MAX_WIN = 1000 // × total bet, per spin including a whole bonus round

// How many of each symbol sits on each reel strip. Wilds only on reels 2–4, scatters only on 1, 3, 5.
type Counts = Partial<Record<Sym, number>>
export const BASE_COUNTS: Counts[] = [
  { SEVEN: 2, BAR: 3, BELL: 4, MELON: 5, GRAPE: 5, CHERRY: 7, LEMON: 6, ORANGE: 5, SCATTER: 3 },
  { SEVEN: 2, BAR: 3, BELL: 4, MELON: 5, GRAPE: 5, CHERRY: 7, LEMON: 6, ORANGE: 6, WILD: 2 },
  { SEVEN: 2, BAR: 3, BELL: 4, MELON: 5, GRAPE: 5, CHERRY: 5, LEMON: 6, ORANGE: 6, WILD: 1, SCATTER: 3 },
  { SEVEN: 2, BAR: 3, BELL: 4, MELON: 5, GRAPE: 5, CHERRY: 7, LEMON: 6, ORANGE: 6, WILD: 2 },
  { SEVEN: 2, BAR: 3, BELL: 4, MELON: 5, GRAPE: 5, CHERRY: 7, LEMON: 6, ORANGE: 6, SCATTER: 2 },
]
export const BONUS_COUNTS: Counts[] = [
  { SEVEN: 3, BAR: 4, BELL: 5, MELON: 5, GRAPE: 5, CHERRY: 6, LEMON: 5, ORANGE: 5, SCATTER: 2 },
  { SEVEN: 3, BAR: 4, BELL: 5, MELON: 5, GRAPE: 5, CHERRY: 6, LEMON: 5, ORANGE: 4, WILD: 3 },
  { SEVEN: 3, BAR: 4, BELL: 5, MELON: 5, GRAPE: 5, CHERRY: 5, LEMON: 5, ORANGE: 4, WILD: 2, SCATTER: 2 },
  { SEVEN: 3, BAR: 4, BELL: 5, MELON: 5, GRAPE: 5, CHERRY: 6, LEMON: 5, ORANGE: 4, WILD: 3 },
  { SEVEN: 3, BAR: 4, BELL: 5, MELON: 5, GRAPE: 5, CHERRY: 6, LEMON: 5, ORANGE: 5, SCATTER: 2 },
]

// Spread each symbol evenly around the strip, so scatters are never within 3 stops of each
// other (at most one shows per reel) and the reels look mixed.
export function buildStrip(counts: Counts): Sym[] {
  const length = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0)
  const slots: [number, Sym][] = []
  for (const s of SYMBOLS) {
    const k = counts[s] ?? 0
    for (let j = 0; j < k; j++) slots.push([((j + 0.5) * length) / k + SYMBOLS.indexOf(s) * 1e-3, s])
  }
  return slots.sort((a, b) => a[0] - b[0]).map(([, s]) => s)
}
export const BASE_STRIPS = BASE_COUNTS.map(buildStrip)
export const BONUS_STRIPS = BONUS_COUNTS.map(buildStrip)

// ---- exact maths --------------------------------------------------------------------------
// Each payline sees one uniformly random stop of each reel, so every line has the same
// distribution and a line's expected pay (in line bets) is the game's RTP from line wins.
const len = (c: Counts) => Object.values(c).reduce((a, b) => a + (b ?? 0), 0)

export function lineBreakdown(counts: Counts[]) {
  const p = (i: number, s: Sym) => (counts[i][s] ?? 0) / len(counts[i])
  const pw = (i: number, s: Sym) => p(i, s) + p(i, 'WILD') // symbol or a wild standing in
  return PAYING.map((s) => {
    // Reel 1 has no wilds, so a line win is s on reel 1, then s-or-wild on reels 2, 3 (4, 5).
    const three = p(0, s) * pw(1, s) * pw(2, s)
    const exactly = [three * (1 - pw(3, s)), three * pw(3, s) * (1 - pw(4, s)), three * pw(3, s) * pw(4, s)]
    const rtp = exactly.reduce((a, q, k) => a + q * PAYTABLE[s][k], 0)
    return { symbol: s, exactly, rtp }
  })
}
export const lineRtp = (counts: Counts[]) => lineBreakdown(counts).reduce((a, r) => a + r.rtp, 0)

// A scatter shows on a reel with probability 3k/L (they're spaced out, so at most one shows).
export const triggerChance = (counts: Counts[]) =>
  BONUS.scatterReels.reduce((a, i) => a * (3 * (counts[i].SCATTER ?? 0)) / len(counts[i]), 1)

export function exactRtp() {
  const base = lineRtp(BASE_COUNTS)
  const trigger = triggerChance(BASE_COUNTS)
  const retrigger = triggerChance(BONUS_COUNTS)
  const perFreeSpin = lineRtp(BONUS_COUNTS) * BONUS.multiplier
  const expectedSpins = BONUS.spins / (1 - BONUS.spins * retrigger)
  // Wald's identity: the spin count is a stopping time, so E[total] = E[spins] × E[win per spin].
  const bonusAverage = expectedSpins * perFreeSpin
  return { base, trigger, retrigger, perFreeSpin, expectedSpins, bonusAverage, bonus: trigger * bonusAverage, total: base + trigger * bonusAverage }
}

// ---- playing one spin -----------------------------------------------------------------------
export type Rng = () => number // uniform in [0, 1)

// Seeded generator for reproducible simulations (mulberry32). The game itself uses crypto.
export function seeded(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type Grid = Sym[][] // grid[reel][row]
export const spinGrid = (strips: Sym[][], rng: Rng): Grid =>
  strips.map((strip) => {
    const stop = Math.floor(rng() * strip.length)
    return [0, 1, 2].map((r) => strip[(stop + r) % strip.length])
  })

export type LineWin = { line: number; symbol: Sym; count: number; pay: number } // pay in total bets

export function evaluate(grid: Grid) {
  const wins: LineWin[] = []
  for (let l = 0; l < LINES; l++) {
    const rows = PAYLINES[l]
    const first = grid[0][rows[0]]
    if (!PAYTABLE[first]) continue
    let count = 1
    while (count < 5 && (grid[count][rows[count]] === first || grid[count][rows[count]] === 'WILD')) count++
    if (count >= 3) wins.push({ line: l, symbol: first, count, pay: PAYTABLE[first][count - 3] / LINES })
  }
  const scatters = BONUS.scatterReels.filter((i) => grid[i].includes('SCATTER')).length
  return { wins, pay: wins.reduce((a, w) => a + w.pay, 0), triggered: scatters === BONUS.scatterReels.length }
}

// One paid spin, including the whole bonus round if it triggers. Returns its total win in bets.
export function playSpin(rng: Rng) {
  const base = evaluate(spinGrid(BASE_STRIPS, rng))
  let total = base.pay
  let freeSpins = 0
  if (base.triggered) {
    let left = BONUS.spins
    while (left > 0 && total < MAX_WIN) {
      left--
      freeSpins++
      const r = evaluate(spinGrid(BONUS_STRIPS, rng))
      total += r.pay * BONUS.multiplier
      if (r.triggered) left += BONUS.spins
    }
  }
  return { win: Math.min(total, MAX_WIN), triggered: base.triggered, freeSpins, capped: total >= MAX_WIN }
}

export function simulate(spins: number, seed = 1) {
  const rng = seeded(seed)
  let sum = 0, sumSq = 0, hits = 0, triggers = 0, capped = 0, biggest = 0
  for (let i = 0; i < spins; i++) {
    const r = playSpin(rng)
    sum += r.win
    sumSq += r.win * r.win
    if (r.win > 0) hits++
    if (r.triggered) triggers++
    if (r.capped) capped++
    if (r.win > biggest) biggest = r.win
  }
  const rtp = sum / spins
  return { spins, rtp, sigma: Math.sqrt(sumSq / spins - rtp * rtp), hitRate: hits / spins, triggerRate: triggers / spins, capped, biggest }
}
