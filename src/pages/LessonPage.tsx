import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { loadIndex, loadLesson, flatLessons } from '../lib/content'
import { useAsync } from '../lib/hooks'
import { markLessonOpened, markSectionRead } from '../lib/progress'
import { speak, speechAvailable } from '../lib/speech'

const SPEAKER_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7"/></svg>'

export default function LessonPage() {
  const { id = '' } = useParams()
  const { data: index } = useAsync(loadIndex, [])
  const entry = index ? flatLessons(index).find(l => l.id === id) : undefined
  const { data: lesson, error } = useAsync(() => (entry?.available ? loadLesson(id) : Promise.resolve(null)), [id, entry?.available])
  const progress = useLiveQuery(() => db.lessonProgress.get(id), [id])
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => { if (lesson) markLessonOpened(id) }, [lesson, id])

  // Pulsanti di ascolto per la colonna inglese delle tabelle di esempi e confronti.
  useEffect(() => {
    const root = contentRef.current
    if (!root || !lesson || !speechAvailable()) return
    root.querySelectorAll<HTMLTableElement>('section[data-key="examples"] table, section[data-key="comparisons"] table').forEach(t => {
      const head = t.querySelector('th')?.textContent?.toLowerCase() ?? ''
      const engCol = [...t.querySelectorAll('th')].findIndex(th => /inglese|english/i.test(th.textContent ?? ''))
      if (engCol < 0 && !head) return
      t.querySelectorAll('tbody tr').forEach(tr => {
        const cell = tr.children[engCol < 0 ? 0 : engCol] as HTMLElement | undefined
        if (!cell || cell.querySelector('.speak') || cell.querySelector('del')) return
        const text = cell.textContent ?? ''
        const b = document.createElement('button')
        b.className = 'speak'; b.type = 'button'; b.innerHTML = SPEAKER_SVG; b.setAttribute('aria-label', `Ascolta: ${text}`)
        b.addEventListener('click', () => speak(text))
        cell.prepend(b); cell.setAttribute('lang', 'en')
      })
    })
  }, [lesson])

  // Sezioni lette: registrate quando entrano nello schermo.
  useEffect(() => {
    const root = contentRef.current
    if (!root || !lesson) return
    const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) markSectionRead(id, (e.target as HTMLElement).dataset.key!) }), { rootMargin: '0px 0px -60% 0px' })
    root.querySelectorAll('section[data-key]').forEach(s => obs.observe(s))
    return () => obs.disconnect()
  }, [lesson, id])

  if (!index) return <p className="muted">Caricamento…</p>
  if (!entry) return <div className="container"><h1>Lezione non trovata</h1><p><Link to="/percorso">Torna al percorso</Link></p></div>
  if (!entry.available) return (
    <div className="container reading">
      <div className="lesson-id">{entry.id} · {entry.level} · {entry.moduleTitle}</div>
      <h1>{entry.title}</h1>
      <p className="notice notice-info">Questa lezione fa parte del programma ma non è ancora disponibile: verrà aggiunta con il suo modulo.</p>
      <h2>Argomenti previsti</h2><p>{entry.topics}.</p>
      <p><Link to="/percorso">Torna al percorso</Link></p>
    </div>
  )
  if (error) return <p className="notice">Impossibile caricare la lezione: {error.message}</p>
  if (!lesson) return <p className="muted">Caricamento…</p>

  const all = flatLessons(index)
  const pos = all.findIndex(l => l.id === id)
  const prev = all.slice(0, pos).reverse().find(l => l.available)
  const next = all.slice(pos + 1).find(l => l.available)
  const read = new Set(progress?.sectionsRead ?? [])
  const missingPrereq = lesson.prereq.map(p => all.find(l => l.id === p)!).filter(Boolean)

  return (
    <div className="container" style={{ maxWidth: 1000 }}>
      <div className="lesson-layout">
        <article>
          <div className="lesson-id">{lesson.id} · {lesson.level} · {lesson.moduleTitle}</div>
          <h1>{lesson.title}</h1>
          {missingPrereq.length > 0 && <p className="small muted">Prerequisiti: {missingPrereq.map((p, k) => <span key={p.id}>{k > 0 && ', '}<Link to={`/lezioni/${p.id}`}>{p.title}</Link></span>)}</p>}
          <div className="lesson-content" ref={contentRef}>
            {lesson.sections.filter(s => s.key !== 'exercises').map(s => (
              <section key={s.key} id={s.key} data-key={s.key} className={s.key === 'summary' ? 'section-summary-wrap' : ''}>
                <h2>{s.title}</h2>
                <div className={s.key === 'summary' ? 'section-summary' : ''} dangerouslySetInnerHTML={{ __html: s.html }} />
              </section>
            ))}
            <section id="exercises" data-key="exercises">
              <h2>Esercizi</h2>
              <p>{lesson.exercises.length} esercizi con correzione automatica, dal più semplice al più impegnativo. Per completare la lezione serve almeno l'80%.</p>
              <Link className="btn btn-primary" to={`/esercizi/${lesson.id}`} style={{ fontFamily: 'var(--font)' }}>{progress?.exerciseRuns ? 'Ripeti gli esercizi' : 'Inizia gli esercizi'}</Link>
            </section>
          </div>
          <div className="btn-row" style={{ marginTop: 32 }}>
            {prev && <Link className="btn" to={`/lezioni/${prev.id}`}>← {prev.title}</Link>}
            {next && <Link className="btn" to={`/lezioni/${next.id}`}>{next.title} →</Link>}
          </div>
        </article>
        <nav className="toc" aria-label="Sezioni della lezione">
          {lesson.sections.map(s => <a key={s.key} href={`#${s.key}`} className={read.has(s.key) ? 'read' : ''} onClick={e => { e.preventDefault(); document.getElementById(s.key)?.scrollIntoView({ behavior: 'smooth' }) }}>{s.title}</a>)}
        </nav>
      </div>
    </div>
  )
}
