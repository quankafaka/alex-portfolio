import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import './slot.css'
import SlotPage from './SlotPage.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SlotPage />
  </StrictMode>,
)
