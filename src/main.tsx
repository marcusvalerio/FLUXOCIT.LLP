import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './app/App'
import { IntroSplash } from './shared/ui/IntroSplash'
import './app/index.css'
import './shared/data/localPersistenceFlush'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <IntroSplash />
    </BrowserRouter>
  </StrictMode>,
)
