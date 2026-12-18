import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, today } from '../lib/db'
import { loadIndex, flatLessons } from '../lib/content'
import { useAsync } from '../lib/hooks'
import { overall, lessonStats } from '../lib/stats'
import { formatDuration } from '../lib/studyTime'
import { exportBackup } from '../lib/backup'

const DAY = 86_400_000

export default function Dashboard() {
  const { data: index, error } = useAsync(loadIndex, [])
  const progress = useLiveQuery(() => db.lessonProgress.toArray(), [])
  const attempts = useLiveQuery(() => db.attempts.toArray(), [])
  const tests = useLiveQuery(() => db.testResults.orderBy('ts').reverse().limit(3).toArray(), [])
  const days = useLiveQuery(() => db.studyDays.toArray(), [])
  const due = useLiveQuery(() => db.exerciseState.where('due').belowOrEqual(Date.now()).count(), [])
  const profile = useLiveQuery(() => db.profile.get('profile'), [])
  if (error) return <p className="notice">Impossibile caricare il programma: {error.message}</p>
  if (!index || !progress || !attempts || !days) return <p className="muted">Caricamento…</p>

  const o = overall(index, progress)
  const lessons = new Map(flatLessons(index).map(l => [l.id, l]))
  const stats = lessonStats(index, attempts, new Set())
  const weak = stats.filter(s => s.state === 'frequent_errors')
  const toReview = stats.filter(s => s.state === 'learning' || s.state === 'frequent_errors').length
  const todaySec = days.filter(d => d.date === today()).reduce((s, d) => s + d.seconds, 0)
  const sumSince = (ms: number) => days.filter(d => new Date(d.date).getTime() >= Date.now() - ms).reduce((s, d) => s + d.seconds, 0)
  const totalSec = days.reduce((s, d) => s + d.seconds, 0)
  const recent = [...progress].sort((a, b) => b.lastOpenedAt - a.lastOpenedAt).slice(0, 5)
  const needsBackup = attempts.length > 0 && (!profile?.lastBackupAt || Date.now() - profile.lastBackupAt > 7 * DAY) && attempts.some(a => a.ts > (profile?.lastBackupAt ?? 0))

  return (
    <div className="container">
      <div className="page-head"><h1>Dashboard</h1><p>Il tuo percorso di grammatica inglese dal livello A1 al C1.</p></div>
      {needsBackup && (
        <div className="notice" style={{ marginBottom: 16 }}>
          {profile?.lastBackupAt ? 'È passata più di una settimana dall\'ultimo backup.' : 'Non hai ancora salvato un backup dei tuoi progressi.'} I progressi sono solo su questo dispositivo.
          <div className="btn-row" style={{ marginTop: 10 }}><button className="btn btn-primary" onClick={() => exportBackup()}>Esporta i progressi</button></div>
        </div>
      )}
      <div className="grid grid-4">
        <div className="card"><div className="stat-label">Livello attuale</div><div className="stat">{o.currentLevel}</div></div>
        <div className="card"><div className="stat-label">Completamento</div><div className="stat">{o.pct}%</div><div className="progress" style={{ marginTop: 8 }}><div style={{ width: `${o.pct}%` }} /></div><div className="small muted" style={{ marginTop: 6 }}>{o.completedLessons} di {o.total} lezioni</div></div>
        <div className="card"><div className="stat-label">Moduli completati</div><div className="stat">{o.completedModules}<span className="muted" style={{ fontSize: '1rem' }}> / {o.totalModules}</span></div></div>
        <div className="card"><div className="stat-label">Tempo di studio</div><div className="stat">{formatDuration(todaySec)}</div><div className="small muted">oggi · {formatDuration(sumSince(7 * DAY))} in 7 giorni · {formatDuration(totalSec)} in totale</div></div>
      </div>

      <div className="grid grid-2" style={{ marginTop: 16 }}>
        <div className="card">
          <h2>Prossima lezione</h2>
          {o.next ? (<>
            <div className="lesson-id">{o.next.id} · {o.next.level}</div>
            <div style={{ fontWeight: 600, fontSize: '1.1rem', margin: '4px 0 8px' }}>{o.next.title}</div>
            <div className="small muted">{o.next.moduleTitle}</div>
            <div className="btn-row"><Link className="btn btn-primary" to={`/lezioni/${o.next.id}`}>{progress.some(p => p.lessonId === o.next!.id) ? 'Continua' : 'Inizia'}</Link></div>
          </>) : <p className="muted">Hai completato tutte le lezioni disponibili. Le prossime lezioni del programma verranno aggiunte nei prossimi aggiornamenti.</p>}
        </div>
        <div className="card">
          <h2>Da ripassare</h2>
          <p style={{ margin: '0 0 8px' }}><strong>{due ?? 0}</strong> esercizi in scadenza oggi · <strong>{toReview}</strong> lezioni non ancora consolidate</p>
          {weak.length > 0 && <p className="small" style={{ margin: 0 }}>Errori frequenti in: {weak.slice(0, 3).map(w => lessons.get(w.lessonId)?.title).join(', ')}</p>}
          <div className="btn-row"><Link className="btn" to="/ripasso">Apri il mio ripasso</Link></div>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginTop: 16 }}>
        <div className="card">
          <h2>Ultime attività</h2>
          {recent.length === 0 ? <p className="muted">Nessuna attività. Inizia dalla prima lezione del percorso.</p> : (
            <ul className="list">{recent.map(p => (
              <li key={p.lessonId} className="list-item"><div className="grow"><Link to={`/lezioni/${p.lessonId}`}>{lessons.get(p.lessonId)?.title ?? p.lessonId}</Link><div className="small muted">{new Date(p.lastOpenedAt).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}{p.bestScore !== undefined ? ` · miglior punteggio ${p.bestScore}%` : ''}</div></div>
                <span className={`badge ${p.status === 'completed' ? 'badge-ok' : 'badge-progress'}`}>{p.status === 'completed' ? 'Completata' : 'In corso'}</span></li>))}</ul>
          )}
        </div>
        <div className="card">
          <h2>Risultati dei test</h2>
          {!tests?.length ? <p className="muted">Nessun test svolto. Le verifiche di modulo si sbloccano completando le lezioni del modulo.</p> : (
            <ul className="list">{tests.map(t => (
              <li key={t.id} className="list-item"><div className="grow">{t.title}<div className="small muted">{new Date(t.ts).toLocaleDateString('it-IT')}</div></div><span className={`badge ${t.passed ? 'badge-ok' : 'badge-err'}`}>{t.score}%</span></li>))}</ul>
          )}
        </div>
      </div>
    </div>
  )
}
