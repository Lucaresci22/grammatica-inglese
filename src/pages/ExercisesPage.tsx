import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { loadLesson } from '../lib/content'
import { useAsync } from '../lib/hooks'
import ExerciseRunner, { type RunResult } from '../components/ExerciseRunner'
import { finishLessonRun } from '../lib/progress'

export default function ExercisesPage() {
  const { id = '' } = useParams()
  const { data: lesson, error } = useAsync(() => loadLesson(id), [id])
  const [run, setRun] = useState(0)
  const [subset, setSubset] = useState<string[] | null>(null)
  const [results, setResults] = useState<{ r: RunResult[]; score: number; completed: boolean; partial: boolean } | null>(null)
  if (error) return <div className="container"><p className="notice">Esercizi non disponibili per questa lezione.</p><Link to="/esercizi">Torna agli esercizi</Link></div>
  if (!lesson) return <p className="muted">Caricamento…</p>

  const items = lesson.exercises.filter(e => !subset || subset.includes(e.id)).map(exercise => ({ exercise, lessonId: lesson.id }))
  const finish = async (r: RunResult[]) => {
    const score = Math.round((r.filter(x => x.correct).length / r.length) * 100)
    const partial = !!subset
    const completed = partial ? false : await finishLessonRun(lesson.id, score)
    setResults({ r, score, completed, partial })
  }
  const restart = (ids: string[] | null) => { setSubset(ids); setResults(null); setRun(run + 1) }

  return (
    <div className="container reading">
      <div className="page-head">
        <div className="lesson-id">{lesson.id}</div>
        <h1>Esercizi: {lesson.title}</h1>
        <p><Link to={`/lezioni/${lesson.id}`}>Rileggi la lezione</Link></p>
      </div>
      {!results ? <ExerciseRunner key={run} items={items} context="lesson" onFinish={finish} /> : (
        <div className="card">
          <div className="stat-label">{results.partial ? 'Ripetizione degli errori' : 'Risultato'}</div>
          <div className="score-big">{results.score}%</div>
          <p>{results.r.filter(x => x.correct).length} risposte corrette su {results.r.length}.</p>
          {!results.partial && (results.completed
            ? <p className="feedback ok" style={{ marginTop: 0 }}>Lezione completata. Gli esercizi torneranno nel tuo ripasso nei prossimi giorni.</p>
            : <p className="feedback ko" style={{ marginTop: 0 }}>Serve almeno l'80% per completare la lezione. Rileggi le sezioni sugli errori e riprova: gli esercizi sbagliati sono già stati aggiunti al ripasso.</p>)}
          <div className="btn-row">
            {results.r.some(x => !x.correct) && <button className="btn btn-primary" onClick={() => restart(results.r.filter(x => !x.correct).map(x => x.exerciseId))}>Ripeti solo gli errori</button>}
            <button className="btn" onClick={() => restart(null)}>Ripeti tutti gli esercizi</button>
            <Link className="btn" to={`/lezioni/${lesson.id}`}>Torna alla lezione</Link>
          </div>
        </div>
      )}
    </div>
  )
}
