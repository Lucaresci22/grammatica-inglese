import { useMemo, useState } from 'react'
import type { Cloze, Exercise, FreeProduction, MultipleChoice, Reorder } from '../lib/types'
import { gradeExercise, runChecks, type TextResult } from '../lib/grading'
import { recordAttempt } from '../lib/progress'
import type { AttemptContext } from '../lib/db'

export interface RunItem { exercise: Exercise; lessonId: string }
export interface RunResult { exerciseId: string; lessonId: string; correct: boolean }

const TYPE_LABEL: Record<string, string> = {
  multiple_choice: 'Scelta multipla', gap_fill: 'Completamento', verb_form: 'Forma verbale', transformation: 'Trasformazione',
  translation_it_en: 'Traduzione italiano → inglese', translation_en_it: 'Traduzione inglese → italiano', error_correction: 'Correzione dell\'errore',
  reorder: 'Riordino delle parole', free_production: 'Produzione libera', context_cloze: 'Esercizio in contesto'
}
const DIFF = ['', 'Base', 'Intermedio', 'Avanzato']

function shuffle<T>(arr: T[], seed: string): T[] {
  let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) | 0; const j = Math.abs(h) % (i + 1); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

export default function ExerciseRunner({ items, context, onFinish, shuffleOptions = false }: { items: RunItem[]; context: AttemptContext; onFinish: (r: RunResult[]) => void; shuffleOptions?: boolean }) {
  const [i, setI] = useState(0)
  const [results, setResults] = useState<RunResult[]>([])
  const item = items[i]
  const next = (r: RunResult) => {
    const all = [...results, r]
    if (i + 1 < items.length) { setResults(all); setI(i + 1) } else onFinish(all)
  }
  return (
    <div>
      <div className="progress" aria-label={`Esercizio ${i + 1} di ${items.length}`}><div style={{ width: `${(i / items.length) * 100}%` }} /></div>
      <div className="card" style={{ marginTop: 16 }}>
        <div className="ex-head"><span>Esercizio {i + 1} di {items.length} · {TYPE_LABEL[item.exercise.type]}</span><span className="badge">{DIFF[item.exercise.difficulty]}</span></div>
        <SingleExercise key={`${item.exercise.id}-${i}`} item={item} context={context} onDone={next} shuffleOptions={shuffleOptions} />
      </div>
    </div>
  )
}

function SingleExercise({ item, context, onDone, shuffleOptions }: { item: RunItem; context: AttemptContext; onDone: (r: RunResult) => void; shuffleOptions: boolean }) {
  const ex = item.exercise
  const [answer, setAnswer] = useState<string>('')
  const [gaps, setGaps] = useState<string[]>(() => ex.type === 'context_cloze' ? ex.gaps.map(() => '') : [])
  const [built, setBuilt] = useState<number[]>([])
  const [result, setResult] = useState<{ correct: boolean; verdict: string; feedback?: string; perGap?: TextResult[] } | null>(null)
  const [selfStep, setSelfStep] = useState(false)
  const [saveError, setSaveError] = useState(false)

  const reorderText = ex.type === 'reorder' ? built.map(k => ex.tokens[k]).join(' ') : ''
  const current = ex.type === 'reorder' ? reorderText : ex.type === 'context_cloze' ? gaps : answer

  const save = async (correct: boolean, given: string, feedback?: string) => {
    try { await recordAttempt({ exerciseId: ex.id, lessonId: item.lessonId, topics: ex.topics, answer: given, correct, errorFeedback: feedback, context }) }
    catch { setSaveError(true) }
  }

  const check = async () => {
    if (ex.type === 'free_production') {
      const r = runChecks(answer, ex.checks)
      if (!r.passed) { setResult({ correct: false, verdict: 'wrong', feedback: r.failures.join(' ') }); await save(false, answer, r.failures.join(' ')); return }
      setSelfStep(true); return
    }
    const r = gradeExercise(ex, current)
    if (r.verdict === 'empty' || r.verdict === 'typo') { setResult(r); return }
    setResult(r)
    await save(r.correct, Array.isArray(current) ? current.join(' | ') : current, r.feedback)
  }

  const selfAssess = async (ok: boolean) => {
    setSelfStep(false)
    setResult({ correct: ok, verdict: ok ? 'correct' : 'wrong' })
    await save(ok, answer, ok ? undefined : 'autovalutazione: da rivedere')
  }

  const done = result && result.verdict !== 'empty' && result.verdict !== 'typo'
  const retryable = result?.verdict === 'typo' || result?.verdict === 'empty'

  return (
    <div>
      <p className="muted" style={{ margin: 0 }}>{ex.instructions}</p>
      {ex.type === 'multiple_choice' && <MC ex={ex} value={answer} onChange={setAnswer} locked={!!done} shuffleOptions={shuffleOptions} />}
      {['gap_fill', 'verb_form', 'transformation', 'translation_it_en', 'translation_en_it', 'error_correction'].includes(ex.type) && (
        <>
          <div className="ex-prompt" lang={ex.type === 'translation_it_en' ? 'it' : 'en'}>{ex.prompt}</div>
          <input type="text" lang={ex.type === 'translation_en_it' ? 'it' : 'en'} value={answer} disabled={!!done} autoCapitalize="off" autoCorrect="off" spellCheck={false}
            onChange={e => { setAnswer(e.target.value); if (retryable) setResult(null) }} onKeyDown={e => { if (e.key === 'Enter' && !done) check() }} aria-label="La tua risposta" placeholder="Scrivi la risposta" />
        </>
      )}
      {ex.type === 'reorder' && <ReorderBox ex={ex} built={built} setBuilt={b => { setBuilt(b); if (retryable) setResult(null) }} locked={!!done} />}
      {ex.type === 'context_cloze' && <ClozeBox ex={ex} values={gaps} setValues={v => { setGaps(v); if (retryable) setResult(null) }} perGap={done ? result?.perGap : undefined} />}
      {ex.type === 'free_production' && (
        <>
          <div className="ex-prompt">{ex.prompt}</div>
          <textarea lang="en" value={answer} disabled={!!done || selfStep} onChange={e => setAnswer(e.target.value)} aria-label="Il tuo testo" autoCapitalize="sentences" spellCheck={false} />
        </>
      )}

      {result?.verdict === 'empty' && <div className="feedback typo"><strong>Manca la risposta</strong>Completa l'esercizio prima di verificare.</div>}
      {result?.verdict === 'typo' && <div className="feedback typo"><strong>Possibile errore di battitura</strong>{result.feedback} Correggi e verifica di nuovo: non conta come errore.</div>}
      {selfStep && ex.type === 'free_production' && <SelfAssess ex={ex} onAnswer={selfAssess} />}
      {done && (
        <div className={`feedback ${result.correct ? 'ok' : 'ko'}`} role="status">
          <strong>{result.correct ? 'Corretto' : 'Non corretto'}</strong>
          {!result.correct && result.feedback && <p style={{ margin: '0 0 8px' }}>{result.feedback}</p>}
          {!result.correct && <CorrectAnswer ex={ex} />}
          <p style={{ margin: 0 }}>{ex.explanation}</p>
        </div>
      )}
      {saveError && <p className="small" style={{ color: 'var(--err)' }}>Attenzione: la risposta non è stata salvata. Controlla lo spazio disponibile e il registro in “Progressi”.</p>}
      <div className="btn-row">
        {!done && !selfStep && <button className="btn btn-primary" onClick={check}>Verifica</button>}
        {done && <button className="btn btn-primary" autoFocus onClick={() => onDone({ exerciseId: ex.id, lessonId: item.lessonId, correct: result.correct })}>Avanti</button>}
      </div>
    </div>
  )
}

function CorrectAnswer({ ex }: { ex: Exercise }) {
  if (ex.type === 'context_cloze') return <p style={{ margin: '0 0 8px' }}>Soluzioni: {ex.gaps.map(g => `[${g.n}] ${g.answer}`).join(' · ')}</p>
  if (ex.type === 'free_production') return <p style={{ margin: '0 0 8px' }}>Esempio di risposta: <span lang="en">{ex.model_answer}</span></p>
  return <p style={{ margin: '0 0 8px' }}>Risposta corretta: <strong lang="en" style={{ display: 'inline' }}>{ex.answer}</strong></p>
}

function MC({ ex, value, onChange, locked, shuffleOptions }: { ex: MultipleChoice; value: string; onChange: (v: string) => void; locked: boolean; shuffleOptions: boolean }) {
  const opts = useMemo(() => (shuffleOptions ? shuffle(ex.options, ex.id + Date.now()) : ex.options), [ex, shuffleOptions])
  return (
    <>
      <div className="ex-prompt" lang="en">{ex.prompt}</div>
      <div className="options" role="radiogroup">
        {opts.map(o => {
          const cls = locked ? (o === ex.answer ? ' correct' : o === value ? ' wrong' : '') : o === value ? ' selected' : ''
          return <button key={o} role="radio" aria-checked={o === value} className={`option${cls}`} disabled={locked} onClick={() => onChange(o)} lang="en">{o}</button>
        })}
      </div>
    </>
  )
}

function ReorderBox({ ex, built, setBuilt, locked }: { ex: Reorder; built: number[]; setBuilt: (b: number[]) => void; locked: boolean }) {
  const order = useMemo(() => shuffle(ex.tokens.map((_, k) => k), ex.id), [ex])
  return (
    <>
      <div className="built" aria-label="Frase costruita" lang="en">
        {built.length === 0 && <span className="muted small">Tocca le parole nell'ordine giusto.</span>}
        {built.map((k, pos) => <button key={pos} className="token" disabled={locked} onClick={() => setBuilt(built.filter((_, p) => p !== pos))}>{ex.tokens[k]}</button>)}
      </div>
      <div className="tokens" lang="en">
        {order.map(k => <button key={k} className={`token${built.includes(k) ? ' used' : ''}`} disabled={locked || built.includes(k)} onClick={() => setBuilt([...built, k])}>{ex.tokens[k]}</button>)}
      </div>
    </>
  )
}

function ClozeBox({ ex, values, setValues, perGap }: { ex: Cloze; values: string[]; setValues: (v: string[]) => void; perGap?: TextResult[] }) {
  const parts = ex.text.split(/(\[\d+\])/)
  return (
    <p className="cloze" lang="en">
      {parts.map((p, k) => {
        const m = p.match(/^\[(\d+)\]$/)
        if (!m) return <span key={k}>{p}</span>
        const gi = ex.gaps.findIndex(g => g.n === Number(m[1]))
        const st = perGap?.[gi]?.verdict
        return <input key={k} type="text" aria-label={`Spazio ${m[1]}`} className={st === 'correct' ? 'correct' : st ? 'wrong' : ''} disabled={!!perGap} autoCapitalize="off" autoCorrect="off" spellCheck={false}
          value={values[gi]} onChange={e => { const v = [...values]; v[gi] = e.target.value; setValues(v) }} placeholder={m[1]} />
      })}
    </p>
  )
}

function SelfAssess({ ex, onAnswer }: { ex: FreeProduction; onAnswer: (ok: boolean) => void }) {
  return (
    <div className="feedback ok">
      <strong>Controlli automatici superati</strong>
      <p style={{ margin: '0 0 8px' }}>Confronta il tuo testo con l'esempio: <span lang="en">{ex.model_answer}</span></p>
      <p style={{ margin: '0 0 8px' }}>Le tue frasi sono corrette?</p>
      <div className="btn-row" style={{ marginTop: 0 }}>
        <button className="btn btn-primary" onClick={() => onAnswer(true)}>Sì, sono corrette</button>
        <button className="btn" onClick={() => onAnswer(false)}>Devo rivederle</button>
      </div>
    </div>
  )
}
