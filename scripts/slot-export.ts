// Writes the game definition (built reel strips, paytable, paylines, bonus rules) to sim/game.json,
// so the Python simulator plays exactly the game the website plays. Run: npm run slot:export
import { writeFileSync } from 'node:fs'
import { BASE_STRIPS, BONUS, BONUS_STRIPS, LINES, MAX_WIN, PAYLINES, PAYTABLE, PICK, PRIZES, SYMBOLS, exactRtp } from '../src/slot/game/engine'

const game = {
  symbols: SYMBOLS,
  paytable: PAYTABLE, // per line, in line bets, for 3 / 4 / 5 in a row
  lines: LINES,
  paylines: PAYLINES, // row per reel, 0 = top
  base_strips: BASE_STRIPS,
  bonus_strips: BONUS_STRIPS,
  bonus: BONUS,
  pick: { ...PICK, prizes: PRIZES }, // chests on PICK.reels; open 1 of 3 prizes
  max_win: MAX_WIN, // × total bet, per paid spin including its bonus
  exact: exactRtp(),
}
writeFileSync('sim/game.json', JSON.stringify(game, null, 1) + '\n')
console.log('wrote sim/game.json, exact RTP', (game.exact.total * 100).toFixed(4) + '%')
