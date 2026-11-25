import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './ui/styles/tokens.css'
import './ui/styles/base.css'
import { App } from './app/App'
import { applyFavicon } from './app/favicon'
import { applyTheme, readCachedTheme } from './app/theme'
import { applyLanguage, readCachedLanguage } from './i18n'
import { installFileDropGuard } from './ui/FileDrop/fileDragState'

// Apply the last used theme and language before the first paint (settings load later).
applyTheme(readCachedTheme())
applyLanguage(readCachedLanguage())
applyFavicon()
// A file dropped outside a drop area must never open in place of the app.
installFileDropGuard()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
