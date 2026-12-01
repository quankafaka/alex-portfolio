import { useEffect, useState } from 'react'

// Same public, read-only source as steam-chasing-dashboard.vercel.app: the anon key only
// reaches the CAD-only *_public views, and that site already ships it to every visitor.
// portfolio_summary() is bot-dashboard migration 019: totals + ~400 chart points in one call.
const API = 'https://lwyrjfrqvfdhqiazwzgr.supabase.co/rest/v1/rpc/portfolio_summary'
const KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx3eXJqZnJxdmZkaHFpYXp3emdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk3MzkyNjEsImV4cCI6MjEwNTMxNTI2MX0.MWG9adnrzMx6PNKgW-grLKqPAC5oK15cU9lVnGex898'

// series: [bet number, cumulative profit, cumulative expected profit]
type Stats = { bets: number; handle: number; profit: number; series: [number, number, number][] }

async function load(): Promise<Stats> {
  const res = await fetch(API, { headers: { apikey: KEY } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

const cad = (n: number, digits = 0) =>
  n.toLocaleString('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: digits, minimumFractionDigits: digits })

const W = 800, H = 220, PAD = 8

function Chart({ series, bets }: { series: Stats['series']; bets: number }) {
  let max = 0, min = 0
  for (const [, p, e] of series) { max = Math.max(max, p, e); min = Math.min(min, p, e) }
  const x = (n: number) => (n / bets) * W
  const y = (v: number) => PAD + (1 - (v - min) / (max - min || 1)) * (H - 2 * PAD)
  const path = (col: 1 | 2) => 'M' + series.map((s) => `${x(s[0]).toFixed(1)},${y(s[col]).toFixed(1)}`).join('L')
  const actualPath = path(1)
  return (
    <figure className="chart">
      <div className="chart-plot">
      <div className="chart-axis"><span>{cad(max)}</span><span>{cad(min)}</span></div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img"
        aria-label={`Cumulative profit over ${bets.toLocaleString()} settled bets`}>
        <defs>
          <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="0" x2={W} y1={y(0)} y2={y(0)} className="zero" />
        <path d={`${actualPath}L${W},${y(0)}L0,${y(0)}Z`} fill="url(#fill)" />
        <path d={path(2)} className="expected" />
        <path d={actualPath} className="actual" />
      </svg>
      </div>
      <figcaption>
        <span><i className="key actual" /> Actual profit</span>
        <span><i className="key expected" /> Expected profit (CLV)</span>
        <span className="muted">Bet 1 → {bets.toLocaleString()}</span>
      </figcaption>
    </figure>
  )
}

export default function LivePerformance() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => { load().then(setStats, () => setFailed(true)) }, [])

  if (failed || (stats && stats.series.length < 2)) {
    return <p className="live-msg">Live data is unavailable right now. Open the dashboard to see it.</p>
  }
  if (!stats) return <p className="live-msg">Loading live results…</p>

  const yieldPct = (stats.profit / stats.handle) * 100
  const tiles = [
    ['Profit', (stats.profit >= 0 ? '+' : '') + cad(stats.profit, 2)],
    ['Bets', stats.bets.toLocaleString('en-CA')],
    ['Handle', cad(stats.handle)],
    ['Actual yield', (yieldPct >= 0 ? '+' : '') + yieldPct.toFixed(2) + '%'],
  ]
  return (
    <div className="live-body">
      <div className="stats">
        {tiles.map(([label, value]) => (
          <div key={label}><span>{label}</span><strong>{value}</strong></div>
        ))}
      </div>
      <Chart series={stats.series} bets={stats.bets} />
      <p className="muted small">Settled bets on Canadian books · updates every 10 minutes</p>
    </div>
  )
}
