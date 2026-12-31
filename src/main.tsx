import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Tells browser tabs apart. The desktop app (file://) keeps the plain name as its window title.
if (location.protocol !== 'file:') {
  const isTest = import.meta.env.DEV || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  document.title = `Notely - ${isTest ? 'Test' : 'Live'}`
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
