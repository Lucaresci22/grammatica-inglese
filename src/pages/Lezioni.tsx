import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { loadIndex, flatLessons } from '../lib/content'
import { useAsync } from '../lib/hooks'
import { LessonStatusBadge } from './Percorso'

/** Elenco delle lezioni disponibili, per livello. */
export default function Lezioni({ mode = 'lessons' }: { mode?: 'lessons' | 'exercises' }) {
  const { data: index, error } = useAsync(loadIndex, [])
  const progress = useLiveQuery(() => db.lessonProgress.toArray(), [])
  if (error) return <p className="notice">Impossibile caricare il programma: {error.message}</p>
  if (!index || !progress) return <p className="muted">Caricamento…</p>
  const map = new Map(progress.map(p => [p.lessonId, p]))
  const lessons = flatLessons(index).filter(l => l.available)
  const total = flatLessons(index).length
  const isEx = mode === 'exercises'
  return (
    <div className="container">
      <div className="page-head">
        <h1>{isEx ? 'Esercizi' : 'Lezioni'}</h1>
        <p>{isEx ? 'Esercizi di ogni lezione, con correzione automatica. Puoi ripeterli quando vuoi.' : 'Tutte le lezioni disponibili. Puoi rileggere qualsiasi lezione, anche già completata.'} Disponibili: {lessons.length} di {total}; le altre vengono aggiunte modulo per modulo.</p>
      </div>
      {index.levels.map(L => {
        const ls = lessons.filter(l => l.level === L.code)
        if (!ls.length) return null
        return (
          <div className="card" key={L.code}>
            <h2>{L.code} · {L.name}</h2>
            <ul className="list">
              {ls.map(l => (
                <li key={l.id} className="list-item">
                  <span className="lesson-id">{l.id}</span>
                  <span className="grow"><Link to={isEx ? `/esercizi/${l.id}` : `/lezioni/${l.id}`}>{l.title}</Link><span className="small muted" style={{ display: 'block' }}>{isEx ? `${l.exercises} esercizi` : l.moduleTitle}{isEx && map.get(l.id)?.bestScore !== undefined ? ` · miglior punteggio ${map.get(l.id)!.bestScore}%` : ''}</span></span>
                  <LessonStatusBadge available p={map.get(l.id)} />
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
