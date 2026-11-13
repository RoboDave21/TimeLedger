import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './ui/styles/tokens.css'
import './ui/styles/base.css'
import { App } from './app/App'
import { applyTheme, readCachedTheme } from './app/theme'

// Apply the last used theme before the first paint (settings load later).
applyTheme(readCachedTheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
