import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { loadIndex, loadLesson, flatLessons } from '../lib/content'
import { useAsync } from '../lib/hooks'
import { lessonStats } from '../lib/stats'
import { buildQueue, REVIEW_STATE_LABEL, type ReviewState } from '../lib/srs'
import ExerciseRunner, { type RunItem, type RunResult } from '../components/ExerciseRunner'

const ORDER: ReviewState[] = ['frequent_errors', 'learning', 'mastered', 'never']
const BADGE: Record<ReviewState, string> = { frequent_errors: 'badge-err', learning: 'badge-warn', mastered: 'badge-ok', never: '' }

export default function Ripasso() {
  const { data: index } = useAsync(loadIndex, [])
  const attempts = useLiveQuery(() => db.attempts.toArray(), [])
  const states = useLiveQuery(() => db.exerciseState.toArray(), [])
  const profile = useLiveQuery(() => db.profile.get('profile'), [])
  const [session, setSession] = useState<RunItem[] | null>(null)
  const [done, setDone] = useState<RunResult[] | null>(null)
  const [loadingSession, setLoadingSession] = useState(false)
  if (!index || !attempts || !states) return <p className="muted">Caricamento…</p>

  const lessons = new Map(flatLessons(index).map(l => [l.id, l]))
  const stats = lessonStats(index, attempts, new Set()).filter(s => lessons.get(s.lessonId)?.available)
  const stateMap = Object.fromEntries(stats.map(s => [s.lessonId, s.state]))
  const queue = buildQueue(states, stateMap, Date.now(), profile?.dailyReviewGoal ?? 20)

  const start = async () => {
    setLoadingSession(true)
    const items: RunItem[] = []
    for (const s of queue) {
      const lesson = await loadLesson(s.lessonId).catch(() => null)
      const ex = lesson?.exercises.find(e => e.id === s.exerciseId)
      if (ex) items.push({ exercise: ex, lessonId: s.lessonId })
    }
    setLoadingSession(false); setDone(null); setSession(items)
  }

  if (session && !done) return (
    <div className="container reading">
      <div className="page-head"><h1>Sessione di ripasso</h1><p>{session.length} esercizi in scadenza. L'ordine delle opzioni cambia a ogni ripasso.</p></div>
      <ExerciseRunner items={session} context="review" shuffleOptions onFinish={r => setDone(r)} />
    </div>
  )

  return (
    <div className="container">
      <div className="page-head"><h1>Il mio ripasso</h1><p>Il ripasso ripropone gli esercizi a intervalli crescenti: più spesso quelli sbagliati, sempre più di rado quelli che padroneggi.</p></div>
      {done && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h2>Sessione completata</h2>
          <p>{done.filter(r => r.correct).length} risposte corrette su {done.length}. Le prossime scadenze sono state aggiornate.</p>
          <button className="btn" onClick={() => { setSession(null); setDone(null) }}>Chiudi</button>
        </div>
      )}
      <div className="card">
        <h2>Ripasso di oggi</h2>
        {queue.length > 0 ? (<>
          <p><strong>{queue.length}</strong> esercizi da ripassare{states.filter(s => s.due <= Date.now()).length > queue.length ? ` (obiettivo giornaliero: ${profile?.dailyReviewGoal ?? 20})` : ''}.</p>
          <button className="btn btn-primary" onClick={start} disabled={loadingSession}>{loadingSession ? 'Preparazione…' : 'Inizia il ripasso'}</button>
        </>) : <p className="muted" style={{ margin: 0 }}>{states.length ? 'Nessun esercizio in scadenza oggi. Ottimo lavoro: torna domani.' : 'Il ripasso si attiva dopo aver svolto gli esercizi della prima lezione.'}</p>}
      </div>
      {ORDER.map(st => {
        const list = stats.filter(s => s.state === st)
        if (!list.length) return null
        return (
          <div className="card" key={st}>
            <h2>{REVIEW_STATE_LABEL[st]} <span className="muted small">({list.length})</span></h2>
            <ul className="list">{list.map(s => (
              <li key={s.lessonId} className="list-item"><span className="lesson-id">{s.lessonId}</span>
                <span className="grow"><Link to={`/lezioni/${s.lessonId}`}>{lessons.get(s.lessonId)?.title}</Link>{s.answers > 0 && <span className="small muted" style={{ display: 'block' }}>Padronanza {s.mastery}% · {s.errors} errori su {s.answers} risposte</span>}</span>
                <span className={`badge ${BADGE[st]}`}>{REVIEW_STATE_LABEL[st]}</span>
                {s.answers > 0 && <Link className="btn" to={`/esercizi/${s.lessonId}`}>Esercizi</Link>}
              </li>))}</ul>
          </div>
        )
      })}
    </div>
  )
}
