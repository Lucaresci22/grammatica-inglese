import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

/** Avvisa quando è disponibile una nuova versione dell'app (nuove lezioni o correzioni). */
export default function UpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], offlineReady: [offlineReady, setOfflineReady], updateServiceWorker } = useRegisterSW()
  // Il messaggio informativo "pronta offline" si chiude da solo.
  useEffect(() => { if (!offlineReady) return; const t = setTimeout(() => setOfflineReady(false), 6000); return () => clearTimeout(t) }, [offlineReady, setOfflineReady])
  if (!needRefresh && !offlineReady) return null
  return (
    <div className="update-toast card" role="status">
      {needRefresh ? (<>
        <strong>Nuova versione disponibile</strong>
        <p className="small" style={{ margin: '4px 0 0' }}>Contiene nuove lezioni o correzioni. I tuoi progressi restano invariati.</p>
        <div className="btn-row" style={{ marginTop: 10 }}><button className="btn btn-primary" onClick={() => updateServiceWorker(true)}>Aggiorna</button><button className="btn" onClick={() => setNeedRefresh(false)}>Più tardi</button></div>
      </>) : (<>
        <strong>Pronta per l'uso offline</strong>
        <p className="small" style={{ margin: '4px 0 0' }}>Lezioni ed esercizi sono disponibili anche senza connessione.</p>
        <div className="btn-row" style={{ marginTop: 10 }}><button className="btn" onClick={() => setOfflineReady(false)}>OK</button></div>
      </>)}
    </div>
  )
}
