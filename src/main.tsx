import '@fontsource-variable/jetbrains-mono/index.css'
import '@fontsource-variable/space-grotesk/index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from './app/App'
import './styles/global.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
