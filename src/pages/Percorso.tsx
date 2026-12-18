import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { loadIndex } from '../lib/content'
import { useAsync } from '../lib/hooks'
import type { IndexLevel } from '../lib/types'
import type { LessonProgress } from '../lib/db'

export function LessonStatusBadge({ available, p }: { available: boolean; p?: LessonProgress }) {
  if (!available) return <span className="badge">Non ancora disponibile</span>
  if (p?.status === 'completed') return <span className="badge badge-ok">Completata</span>
  if (p?.status === 'in_progress') return <span className="badge badge-progress">In corso</span>
  return <span className="badge">Da iniziare</span>
}

export function LevelBlock({ L, progress, open }: { L: IndexLevel; progress: Map<string, LessonProgress>; open: boolean }) {
  const all = L.modules.flatMap(M => M.lessons)
  const done = all.filter(l => progress.get(l.id)?.status === 'completed').length
  return (
    <details className="level" open={open}>
      <summary>
        <span className="badge badge-progress" style={{ fontSize: '.9rem' }}>{L.code}</span>
        <span style={{ flex: 1 }}><strong>{L.name}</strong><span className="small muted" style={{ display: 'block' }}>{L.modules.length} moduli · {all.length} lezioni · {done} completate</span></span>
      </summary>
      <div className="level-body">
        <p className="small muted">{L.desc}</p>
        {L.modules.map(M => (
          <section key={M.id}>
            <h3 className="module-title">{M.id.split('-')[1]} · {M.title}</h3>
            <p className="small muted" style={{ margin: '0 0 4px' }}>{M.goal}</p>
            <ul className="list">
              {M.lessons.map(l => (
                <li key={l.id} className="list-item">
                  <span className="lesson-id">{l.id}</span>
                  <span className="grow">{l.available ? <Link to={`/lezioni/${l.id}`}>{l.title}</Link> : <span className="muted">{l.title}</span>}</span>
                  <LessonStatusBadge available={l.available} p={progress.get(l.id)} />
                </li>
              ))}
              <li className="list-item"><span className="lesson-id">{M.id}-VER</span><span className="grow muted">Verifica di modulo</span><span className="badge">Non ancora disponibile</span></li>
            </ul>
          </section>
        ))}
      </div>
    </details>
  )
}

export default function Percorso() {
  const { data: index, error } = useAsync(loadIndex, [])
  const progress = useLiveQuery(() => db.lessonProgress.toArray(), [])
  if (error) return <p className="notice">Impossibile caricare il programma: {error.message}</p>
  if (!index || !progress) return <p className="muted">Caricamento…</p>
  const map = new Map(progress.map(p => [p.lessonId, p]))
  const available = index.levels.flatMap(L => L.modules.flatMap(M => M.lessons)).filter(l => l.available).length
  return (
    <div className="container">
      <div className="page-head"><h1>Percorso didattico</h1><p>5 livelli, {index.levels.reduce((s, L) => s + L.modules.length, 0)} moduli, 228 lezioni. Lezioni già disponibili: {available}.</p></div>
      {index.levels.map((L, k) => <LevelBlock key={L.code} L={L} progress={map} open={k === 0} />)}
    </div>
  )
}
