import LivePerformance from './LivePerformance'

const LINKEDIN ='https://www.linkedin.com/in/alex-le-a792a3250/'
const DASHBOARD = 'https://steam-chasing-dashboard.vercel.app/'

const jobs = [
  {
    role: 'Team Lead Data Scientist',
    org: 'BetAnything · Costa Rica',
    dates: 'Feb 2026 – Present',
    points: [
      "Built the company's single source-of-truth P&L across 20 providers (sportsbook, casino, lotto), used daily by risk, casino, lotto, accounting, sales and senior management.",
      'Built sports pricing tools: push-rate tables for NFL, CFB, NBA and NCAAB to price alternate spreads, totals and teasers, a Wong teaser valuation that led to repriced teaser odds, and an NBA player rating model for props.',
      'Led a real-time liability dashboard of pending wagers across 6 sportsbook systems, with live flags on wagers from players with a winning history in that market.',
      'Built a lotto Monte Carlo simulator to price bonusing and design new lotto products before launch.',
      'Built an AI-assisted daily data audit with Claude Code that reconciles reporting across providers for sports, lottery and casino.',
      "Migrated the company's data platform from Databricks to Microsoft Fabric.",
    ],
  },
  {
    role: 'Analyst (Co-op), Pension Consulting',
    org: 'Deloitte · Montréal',
    dates: 'Jan 2024 – Apr 2024',
    points: [
      'Audited actuarial valuations for defined-benefit pension plans; built a Python tool to automate part of the review and refactored legacy R code.',
    ],
  },
]

const skills: [string, string][] = [
  ['Programming', 'Python (pandas, NumPy, statsmodels), SQL, R, JavaScript (React, Vite), Selenium'],
  ['Data & infra', 'Microsoft Fabric, Databricks, Supabase (PostgreSQL), Vercel, Git'],
  ['Quant methods', 'Probability & statistics, Monte Carlo simulation, rating models, expected value, Kelly sizing'],
  ['Betting domain', 'Sportsbook P&L, risk & liability, settlement, alt-line and teaser pricing, line movement, CLV'],
  ['Languages', 'English, French, Vietnamese'],
]

export default function App() {
  return (
    <>
      <nav>
        <a href="#top" className="brand">Alex Lê</a>
        <div>
          <a href="#experience">Experience</a>
          <a href="#projects">Projects</a>
          <a href="#skills">Skills</a>
          <a href={LINKEDIN} target="_blank" rel="noreferrer">LinkedIn</a>
        </div>
      </nav>

      <main id="top">
        <header className="hero">
          <p className="eyebrow">Data scientist · Sports betting & online gaming</p>
          <h1>Actuary turned iGaming data scientist.</h1>
          <p className="lead">
            Team lead data scientist at an online gaming operator, building P&L, risk and pricing tools
            for sportsbook, casino and lotto. I also run a live automated betting strategy built on sharp
            line movement. Actuarial mathematics and finance background.
          </p>
          <p className="meta">Montréal · Canadian citizen · TN visa eligible · Open to remote or US relocation</p>
          <a className="button" href={LINKEDIN} target="_blank" rel="noreferrer">Connect on LinkedIn</a>
        </header>

        <section id="experience">
          <h2>Experience</h2>
          {jobs.map((j) => (
            <article key={j.role} className="card">
              <div className="row">
                <h3>{j.role}</h3>
                <span className="dates">{j.dates}</span>
              </div>
              <p className="org">{j.org}</p>
              <ul>{j.points.map((p) => <li key={p}>{p}</li>)}</ul>
            </article>
          ))}
        </section>

        <section id="projects">
          <h2>Projects</h2>
          <article className="card">
            <div className="row">
              <h3><a href={DASHBOARD} target="_blank" rel="noreferrer">Steam-chasing betting system ↗</a></h3>
              <span className="dates">May 2025 – Present</span>
            </div>
            <p>
              An automated strategy that detects sharp line moves at Pinnacle and bets at slower Canadian
              books before their prices catch up. Every position is measured against the closing line.
            </p>
            <div className="window">
              <div className="window-bar">
                <span className="dot" /><span className="dot" /><span className="dot" />
                <span className="window-url"><span className="live" /> steam-chasing-dashboard.vercel.app</span>
              </div>
              <LivePerformance />
            </div>
            <div className="row">
              <p className="stack">Python · Selenium · Supabase · React · Vercel</p>
              <a className="button" href={DASHBOARD} target="_blank" rel="noreferrer">Open live dashboard</a>
            </div>
          </article>
          <article className="card">
            <div className="row">
              <h3><a href="/slot/">Neon 7s: a slot machine designed for 96% RTP →</a></h3>
              <span className="dates">Playable</span>
            </div>
            <p>
              A retro 5-reel slot with free spins and a pick game, built from the maths up: reel strips,
              paytable and bonus prizes tuned to a 96%
              return to player, calculated exactly from the reel strips and checked by simulating
              1 billion spins.
            </p>
            <div className="stats">
              <div><strong>96.00%</strong><span>exact RTP</span></div>
              <div><strong>5×3</strong><span>reels, 20 lines</span></div>
              <div><strong>2</strong><span>bonus features</span></div>
              <div><strong>1B</strong><span>simulated spins</span></div>
            </div>
            <div className="row">
              <p className="stack">TypeScript · React · Python · NumPy · Monte Carlo</p>
              <a className="button" href="/slot/">Play &amp; see the maths</a>
            </div>
          </article>
        </section>

        <section id="skills">
          <h2>Skills & education</h2>
          <dl className="skills">
            {skills.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
          <article className="card">
            <div className="row">
              <h3>B.Sc., Actuarial Mathematics / Finance</h3>
              <span className="dates">2021 – 2025</span>
            </div>
            <p className="org">Concordia University · Montréal</p>
            <p>SOA exams passed: P – Probability, FM – Financial Mathematics</p>
          </article>
        </section>
      </main>

      <footer>
        <a href={LINKEDIN} target="_blank" rel="noreferrer">LinkedIn</a> · © {new Date().getFullYear()} Alex Lê
      </footer>
    </>
  )
}
