import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import * as Tooltip from '@radix-ui/react-tooltip'
import App from './App'
import { applyTheme, loadTheme } from './lib/theme'
import './index.css'

applyTheme(loadTheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Tooltip.Provider delayDuration={400}>
      <App />
    </Tooltip.Provider>
  </StrictMode>,
)
