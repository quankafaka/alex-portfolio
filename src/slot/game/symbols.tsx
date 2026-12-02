import type { Sym } from './engine'

// Flat, thick-outlined reel art in the style of printed mechanical slot strips.
const INK = '#161616'
const CREAM = '#f4ecd6'
const line = { stroke: INK, strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
const label = { fontFamily: "'Arial Black', Arial, sans-serif", fontWeight: 900, textAnchor: 'middle' as const }

const ART: Record<Sym, JSX.Element> = {
  SEVEN: (
    <>
      <path d="M18 16 H82 V32 L56 86 H34 L60 34 H18 Z" fill="#e3161f" {...line} strokeWidth={5} />
      <path d="M24 21 H76" stroke="#ff8a8a" strokeWidth={3} strokeLinecap="round" />
    </>
  ),
  BAR: (
    <>
      <rect x="6" y="30" width="88" height="40" rx="6" fill={INK} />
      <rect x="11" y="35" width="78" height="30" rx="3" fill="none" stroke={CREAM} strokeWidth={2} />
      <text x="50" y="60" fontSize="24" fill={CREAM} {...label}>BAR</text>
    </>
  ),
  BELL: (
    <>
      <circle cx="50" cy="13" r="5" fill="#f2c230" {...line} strokeWidth={3} />
      <path d="M50 17 C31 17 27 36 27 52 C27 63 21 69 14 74 H86 C79 69 73 63 73 52 C73 36 69 17 50 17 Z" fill="#f2c230" {...line} />
      <path d="M38 28 C33 36 33 48 33 58" stroke="#fff3b0" strokeWidth={4} fill="none" strokeLinecap="round" />
      <rect x="10" y="72" width="80" height="9" rx="4" fill="#d9a514" {...line} strokeWidth={3} />
      <circle cx="50" cy="87" r="7" fill="#d9a514" {...line} strokeWidth={3} />
    </>
  ),
  MELON: (
    <>
      <path d="M8 38 A42 42 0 0 0 92 38 Z" fill="#2f9e44" {...line} />
      <path d="M17 38 A33 33 0 0 0 83 38 Z" fill="#ef3e4a" />
      <path d="M8 38 H92" {...line} />
      {[[34, 50], [50, 56], [66, 50], [42, 64], [58, 64]].map(([x, y]) => (
        <ellipse key={x * y} cx={x} cy={y} rx="2.5" ry="4" fill={INK} />
      ))}
    </>
  ),
  GRAPE: (
    <>
      <path d="M50 24 Q54 12 64 8" stroke="#6b4a1f" strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M52 22 Q64 10 82 16 Q72 30 52 22 Z" fill="#3fa34d" {...line} strokeWidth={3} />
      {[[29, 38], [50, 35], [71, 38], [39, 58], [61, 58], [50, 78]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="12" fill="#7b3fa0" {...line} strokeWidth={3} />
      ))}
      {[[25, 33], [46, 30], [67, 33], [35, 53], [57, 53], [46, 73]].map(([x, y]) => (
        <circle key={`h${x}-${y}`} cx={x} cy={y} r="3" fill="#c79be0" />
      ))}
    </>
  ),
  CHERRY: (
    <>
      <path d="M34 58 Q40 32 62 14 M68 54 Q64 32 62 14" stroke="#2f7d32" strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M62 14 Q78 6 88 18 Q74 26 62 14 Z" fill="#3fa34d" {...line} strokeWidth={3} />
      <circle cx="32" cy="70" r="17" fill="#d0142c" {...line} />
      <circle cx="68" cy="66" r="17" fill="#d0142c" {...line} />
      <circle cx="26" cy="64" r="4" fill="#ff8a8a" />
      <circle cx="62" cy="60" r="4" fill="#ff8a8a" />
    </>
  ),
  LEMON: (
    <>
      <path d="M70 30 Q78 14 92 16 Q88 32 70 30 Z" fill="#3fa34d" {...line} strokeWidth={3} />
      <path d="M6 54 Q12 50 17 46 Q26 28 50 28 Q74 28 83 46 Q88 50 94 54 Q88 58 83 62 Q74 80 50 80 Q26 80 17 62 Q12 58 6 54 Z" fill="#ffe14d" {...line} />
      <path d="M28 40 Q40 33 54 34" stroke="#fff6b8" strokeWidth={4} fill="none" strokeLinecap="round" />
    </>
  ),
  ORANGE: (
    <>
      <circle cx="50" cy="56" r="34" fill="#ff8c1a" {...line} />
      <path d="M50 22 Q60 8 76 12 Q68 26 50 22 Z" fill="#3fa34d" {...line} strokeWidth={3} />
      <path d="M32 44 Q38 36 48 34" stroke="#ffc27a" strokeWidth={4} fill="none" strokeLinecap="round" />
    </>
  ),
  WILD: (
    <>
      <rect x="6" y="28" width="88" height="44" rx="8" fill="#d0142c" stroke="#f2c230" strokeWidth={5} />
      <text x="50" y="60" fontSize="24" fill="#f2c230" {...label}>WILD</text>
    </>
  ),
  SCATTER: (
    <>
      <path d="M28 20 H72 L90 40 L50 86 L10 40 Z" fill="#33d1e0" {...line} />
      <path d="M10 40 H90 M28 20 L38 40 L50 20 L62 40 L72 20 M38 40 L50 86 L62 40" fill="none" {...line} strokeWidth={2.5} />
      <path d="M30 26 L24 36" stroke="#e8fdff" strokeWidth={3} strokeLinecap="round" />
    </>
  ),
  CHEST: (
    <>
      <path d="M10 46 V34 Q10 16 50 16 Q90 16 90 34 V46 Z" fill="#c0703a" {...line} />
      <rect x="10" y="46" width="80" height="38" rx="3" fill="#9a4f22" {...line} />
      <path d="M26 18 V84 M74 18 V84" stroke="#f2c230" strokeWidth={7} />
      <path d="M10 46 H90" {...line} />
      <rect x="42" y="38" width="16" height="18" rx="3" fill="#f2c230" {...line} strokeWidth={3} />
      <circle cx="50" cy="46" r="2.5" fill={INK} />
    </>
  ),
}

export const SymbolArt = ({ s }: { s: Sym }) => (
  <svg className="sym" viewBox="0 0 100 100" role="img" aria-label={s.toLowerCase()}>{ART[s]}</svg>
)
