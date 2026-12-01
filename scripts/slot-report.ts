// Prints the slot's exact RTP, checks it against a seeded simulation, and saves the simulation
// results the maths page shows. Fails (exit 1) if the maths drifts from 96% or the two disagree.
// Run: npm run slot:report
import { writeFileSync } from 'node:fs'
import { exactRtp, lineBreakdown, BASE_COUNTS, simulate } from '../src/slot/game/engine'

const SPINS = 10_000_000
const pct = (x: number) => (x * 100).toFixed(3) + '%'

const e = exactRtp()
console.log('base line RTP', pct(e.base))
for (const r of lineBreakdown(BASE_COUNTS)) console.log('  ', r.symbol.padEnd(8), pct(r.rtp))
console.log('trigger 1 in', (1 / e.trigger).toFixed(1), '| retrigger 1 in', (1 / e.retrigger).toFixed(1))
console.log('per free spin', e.perFreeSpin.toFixed(3), '| expected spins', e.expectedSpins.toFixed(2), '| bonus average', e.bonusAverage.toFixed(2))
console.log('bonus RTP', pct(e.bonus), '| TOTAL RTP', pct(e.total))

const s = simulate(SPINS, 1)
console.log(`simulated ${SPINS.toLocaleString()} spins:`, { rtp: pct(s.rtp), sigma: s.sigma.toFixed(2), hit: pct(s.hitRate), trigger1in: (1 / s.triggerRate).toFixed(1), capped: s.capped, biggest: s.biggest })
writeFileSync('src/slot/game/sim-results.json', JSON.stringify(s, null, 2) + '\n')

const se = s.sigma / Math.sqrt(SPINS)
const fail = [
  Math.abs(e.total - 0.96) > 0.0005 && `exact RTP ${pct(e.total)} is not 96.00% ± 0.05%`,
  Math.abs(s.rtp - e.total) > 3 * se && `simulated ${pct(s.rtp)} is more than 3 standard errors from exact ${pct(e.total)}`,
].filter(Boolean)
if (fail.length) { console.error('FAIL:', fail.join('; ')); process.exit(1) }
console.log('OK: exact RTP is 96.00% and the simulation agrees within', pct(3 * se))
