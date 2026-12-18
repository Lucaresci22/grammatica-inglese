import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { loadIndex } from '../lib/content'
import { useAsync } from '../lib/hooks'

export default function TestPage() {
  const { data: index } = useAsync(loadIndex, [])
  const results = useLiveQuery(() => db.testResults.orderBy('ts').reverse().toArray(), [])
  if (!index || !results) return <p className="muted">Caricamento…</p>
  return (
    <div className="container">
      <div className="page-head"><h1>Test e verifiche</h1><p>Una verifica alla fine di ogni modulo (soglia 80%), un test cumulativo a metà di ogni livello e un esame finale per livello. Le domande sono nuove rispetto agli esercizi delle lezioni.</p></div>
      <div className="card">
        <h2>Storico dei risultati</h2>
        {results.length === 0 ? <p className="muted">Nessun test svolto finora.</p> : (
          <ul className="list">{results.map(t => <li key={t.id} className="list-item"><div className="grow">{t.title}<div className="small muted">{new Date(t.ts).toLocaleString('it-IT')}</div></div><span className={`badge ${t.passed ? 'badge-ok' : 'badge-err'}`}>{t.score}%</span></li>)}</ul>
        )}
      </div>
      {index.levels.map(L => (
        <div className="card" key={L.code}>
          <h2>{L.code} · {L.name}</h2>
          <ul className="list">
            {L.modules.map(M => (
              <li key={M.id} className="list-item"><span className="lesson-id">{M.id}-VER</span><span className="grow">Verifica: {M.title}</span><span className="badge">Non ancora disponibile</span></li>
            ))}
            <li className="list-item"><span className="lesson-id">{L.code}-CUM</span><span className="grow">Test cumulativo intermedio</span><span className="badge">Non ancora disponibile</span></li>
            <li className="list-item"><span className="lesson-id">{L.code}-EXAM</span><span className="grow"><strong>Esame finale {L.code}</strong></span><span className="badge">Non ancora disponibile</span></li>
          </ul>
        </div>
      ))}
    </div>
  )
}
