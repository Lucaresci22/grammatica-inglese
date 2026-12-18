import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, requestPersistence, today } from '../lib/db'
import { loadIndex, flatLessons } from '../lib/content'
import { useAsync } from '../lib/hooks'
import { overall, lessonStats } from '../lib/stats'
import { formatDuration } from '../lib/studyTime'
import { exportBackup, mergeBackup, validateBackup } from '../lib/backup'

export default function Progressi() {
  const { data: index } = useAsync(loadIndex, [])
  const progress = useLiveQuery(() => db.lessonProgress.toArray(), [])
  const attempts = useLiveQuery(() => db.attempts.toArray(), [])
  const tests = useLiveQuery(() => db.testResults.orderBy('ts').reverse().toArray(), [])
  const days = useLiveQuery(() => db.studyDays.toArray(), [])
  const profile = useLiveQuery(() => db.profile.get('profile'), [])
  const errors = useLiveQuery(() => db.errorLog.orderBy('ts').reverse().limit(20).toArray(), [])
  const { data: persisted } = useAsync(() => requestPersistence(), [])
  const { data: estimate } = useAsync(async () => (navigator.storage?.estimate ? navigator.storage.estimate() : null), [])
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  if (!index || !progress || !attempts || !tests || !days) return <p className="muted">Caricamento…</p>

  const o = overall(index, progress)
  const lessons = new Map(flatLessons(index).map(l => [l.id, l]))
  const stats = lessonStats(index, attempts, new Set()).filter(s => s.answers > 0)
  const topErr = [...stats].filter(s => s.errors > 0).sort((a, b) => b.errors / b.answers - a.errors / a.answers).slice(0, 8)
  const correct = attempts.filter(a => a.correct).length
  const byDate = new Map<string, number>()
  for (const d of days) byDate.set(d.date, (byDate.get(d.date) ?? 0) + d.seconds)
  const last14 = Array.from({ length: 14 }, (_, k) => { const d = new Date(); d.setDate(d.getDate() - (13 - k)); return today(d) })
  const maxSec = Math.max(60, ...last14.map(d => byDate.get(d) ?? 0))
  const errFeedback = new Map<string, number>()
  for (const a of attempts) if (!a.correct && a.errorFeedback) errFeedback.set(a.errorFeedback, (errFeedback.get(a.errorFeedback) ?? 0) + 1)
  const topFeedback = [...errFeedback].sort((a, b) => b[1] - a[1]).slice(0, 5)

  const doImport = async (f: File) => {
    setMsg(null)
    try {
      const data = validateBackup(JSON.parse(await f.text()))
      const r = await mergeBackup(data)
      setMsg({ ok: true, text: `Importazione completata: ${r.attempts} risposte e ${r.lessons} lezioni unite ai dati di questo dispositivo.` })
    } catch (e) { setMsg({ ok: false, text: e instanceof SyntaxError ? 'Il file non è leggibile: non è un backup valido.' : (e as Error).message }) }
  }

  return (
    <div className="container">
      <div className="page-head"><h1>Progressi personali</h1><p>Statistiche, storico, analisi degli errori e backup.</p></div>
      <div className="grid grid-4">
        <div className="card"><div className="stat-label">Lezioni completate</div><div className="stat">{o.completedLessons}</div><div className="small muted">di {o.total}</div></div>
        <div className="card"><div className="stat-label">Risposte date</div><div className="stat">{attempts.length}</div><div className="small muted">{attempts.length ? Math.round((correct / attempts.length) * 100) : 0}% corrette</div></div>
        <div className="card"><div className="stat-label">Test svolti</div><div className="stat">{tests.length}</div><div className="small muted">{tests.filter(t => t.passed).length} superati</div></div>
        <div className="card"><div className="stat-label">Tempo totale</div><div className="stat">{formatDuration(days.reduce((s, d) => s + d.seconds, 0))}</div></div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2>Completamento per livello</h2>
        {index.levels.map(L => {
          const ls = L.modules.flatMap(M => M.lessons); const d = ls.filter(l => o.done.has(l.id)).length
          return <div key={L.code} style={{ marginBottom: 12 }}><div className="small" style={{ display: 'flex', justifyContent: 'space-between' }}><span><strong>{L.code}</strong> {L.name}</span><span className="muted">{d} / {ls.length}</span></div><div className="progress"><div style={{ width: `${(d / ls.length) * 100}%` }} /></div></div>
        })}
      </div>

      <div className="card">
        <h2>Tempo di studio (ultimi 14 giorni)</h2>
        <div className="bars" aria-hidden="true">{last14.map(d => <div key={d} style={{ height: `${((byDate.get(d) ?? 0) / maxSec) * 100}%` }} title={`${d}: ${formatDuration(byDate.get(d) ?? 0)}`} />)}</div>
        <div className="bar-labels">{last14.map(d => <span key={d}>{Number(d.slice(8))}</span>)}</div>
        <p className="small muted">Oggi: {formatDuration(byDate.get(today()) ?? 0)}. Viene contato solo il tempo di studio attivo.</p>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Analisi degli errori</h2>
          {topErr.length === 0 ? <p className="muted">Nessun errore registrato.</p> : (
            <ul className="list">{topErr.map(s => <li key={s.lessonId} className="list-item"><span className="grow"><Link to={`/lezioni/${s.lessonId}`}>{lessons.get(s.lessonId)?.title}</Link><span className="small muted" style={{ display: 'block' }}>{s.errors} errori su {s.answers} risposte · padronanza {s.mastery}%</span></span></li>)}</ul>
          )}
          {topFeedback.length > 0 && (<><h3>Errori più ripetuti</h3><ul className="small">{topFeedback.map(([f, n]) => <li key={f}>{f} <span className="muted">({n})</span></li>)}</ul></>)}
        </div>
        <div className="card">
          <h2>Storico dei test</h2>
          {tests.length === 0 ? <p className="muted">Nessun test svolto.</p> : <ul className="list">{tests.map(t => <li key={t.id} className="list-item"><span className="grow">{t.title}<span className="small muted" style={{ display: 'block' }}>{new Date(t.ts).toLocaleDateString('it-IT')}</span></span><span className={`badge ${t.passed ? 'badge-ok' : 'badge-err'}`}>{t.score}%</span></li>)}</ul>}
        </div>
      </div>

      <div className="card">
        <h2>Backup e spostamento tra dispositivi</h2>
        <p>I progressi sono salvati solo su questo dispositivo. Esporta un backup regolarmente: su iPhone salvalo in File → iCloud Drive. Per continuare su un altro dispositivo importa lì il file: i dati vengono <strong>uniti</strong>, non sostituiti.</p>
        <p className="small muted">Ultimo backup: {profile?.lastBackupAt ? new Date(profile.lastBackupAt).toLocaleString('it-IT') : 'mai'}.</p>
        <div className="btn-row">
          <button className="btn btn-primary" onClick={async () => { try { if (await exportBackup()) setMsg({ ok: true, text: 'Backup esportato.' }) } catch (e) { setMsg({ ok: false, text: `Esportazione non riuscita: ${(e as Error).message}` }) } }}>Esporta i miei progressi</button>
          <button className="btn" onClick={() => fileRef.current?.click()}>Importa un backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = '' }} />
        </div>
        {msg && <p className={`feedback ${msg.ok ? 'ok' : 'ko'}`}>{msg.text}</p>}
        <h3>Stato della memoria</h3>
        <p className="small">{persisted === true ? 'Memoria persistente attiva: il browser non cancellerà automaticamente i dati.' : persisted === false ? 'Il browser non ha concesso la memoria persistente: i dati potrebbero essere cancellati se l\'app resta inutilizzata a lungo o manca spazio. Esporta spesso un backup. Su iPhone, installare l\'app sulla schermata Home aumenta la protezione.' : 'Questo browser non indica se la memoria è persistente. Esporta regolarmente un backup.'}
          {estimate?.usage !== undefined && ` Spazio usato: ${(estimate.usage / 1024 / 1024).toFixed(1)} MB.`}</p>
        {!!errors?.length && (<><h3>Registro degli errori di salvataggio</h3><ul className="small">{errors.map(e => <li key={e.id}>{new Date(e.ts).toLocaleString('it-IT')}: {e.message}</li>)}</ul></>)}
      </div>
    </div>
  )
}
