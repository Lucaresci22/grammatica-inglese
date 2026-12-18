import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import { getProfile, requestPersistence, logError } from './lib/db'
import { startStudyTimer } from './lib/studyTime'

getProfile().then(p => { if (p.theme !== 'auto') document.documentElement.dataset.theme = p.theme }).catch(e => logError(`Avvio: ${String(e)}`))
requestPersistence().catch(() => undefined)
startStudyTimer()

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
