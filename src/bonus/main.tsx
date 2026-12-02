import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import '../slot/slot.css'
import BonusPage from './BonusPage.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BonusPage />
  </StrictMode>,
)
