// A toy 3-reel machine used to explain RTP. Outcomes are mutually exclusive and,
// with "no win", cover every spin. Payouts are per 1 credit bet.
export const TOY = [
  { outcome: '7 · 7 · 7', p: 1 / 1000, pay: 100 },
  { outcome: 'BAR · BAR · BAR', p: 1 / 200, pay: 40 },
  { outcome: 'Cherry · Cherry · Cherry', p: 1 / 50, pay: 10 },
  { outcome: 'One or two cherries', p: 23 / 100, pay: 2 },
]

const pWin = TOY.reduce((s, o) => s + o.p, 0)
export const RTP = TOY.reduce((s, o) => s + o.p * o.pay, 0)
export const HIT = pWin
export const SIGMA = Math.sqrt(TOY.reduce((s, o) => s + o.p * o.pay ** 2, 0) - RTP ** 2)
console.assert(Math.abs(RTP - 0.96) < 1e-12, 'toy machine must pay 96%')

// The top prize's share of the RTP, and σ of the toy machine if the top prize paid w
// instead, made rarer so its RTP share stays the same.
export const TOP_RTP = TOY[0].p * TOY[0].pay
const EW2_REST = TOY.slice(1).reduce((s, o) => s + o.p * o.pay ** 2, 0)
export const sigmaWithTop = (w: number) => Math.sqrt(EW2_REST + TOP_RTP * w - RTP ** 2)
console.assert(Math.abs(sigmaWithTop(TOY[0].pay) - SIGMA) < 1e-12, 'sigmaWithTop')

// Standard normal CDF (Abramowitz & Stegun 7.1.26, error < 1.5e-7).
export function normCdf(z: number) {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2)
  const erf = 1 - t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-(z * z) / 2)
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2
}
console.assert(Math.abs(normCdf(-1.96) - 0.025) < 1e-3, 'normCdf')

// Chance the operator is behind after n spins, by the CLT.
export const pOperatorDown = (n: number, sigma: number, rtp = RTP) => normCdf(-((1 - rtp) * Math.sqrt(n)) / sigma)

// Running return-to-player after each spin, sampled at log-spaced spin counts.
export function simulate(spins: number, points = 160) {
  const marks = new Set(Array.from({ length: points }, (_, i) => Math.round(10 ** ((i / (points - 1)) * Math.log10(spins)))))
  const out: [number, number][] = []
  let won = 0
  for (let n = 1; n <= spins; n++) {
    let u = Math.random() - (1 - pWin) // below 0 means no win
    if (u >= 0) for (const o of TOY) if ((u -= o.p) < 0) { won += o.pay; break }
    if (marks.has(n)) out.push([n, won / n])
  }
  return out
}
