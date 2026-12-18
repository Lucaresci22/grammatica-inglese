import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadSearch } from '../lib/content'
import { useAsync } from '../lib/hooks'

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export default function Archivio() {
  const { data: entries } = useAsync(loadSearch, [])
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const results = useMemo(() => {
    if (!entries) return []
    const terms = fold(q).split(/\s+/).filter(Boolean)
    if (!terms.length) return entries.filter(e => e.available)
    return entries
      .map(e => { const t = fold(e.title), x = fold(e.text); const ok = terms.every(w => t.includes(w) || x.includes(w)); return ok ? { e, score: terms.filter(w => t.includes(w)).length * 10 + (e.available ? 5 : 0) } : null })
      .filter((r): r is NonNullable<typeof r> => !!r).sort((a, b) => b.score - a.score).map(r => r.e)
  }, [entries, q])
  return (
    <div className="container reading">
      <div className="page-head"><h1>Archivio grammaticale</h1><p>Cerca qualsiasi argomento e rileggi subito il riepilogo della lezione.</p></div>
      <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Es. present perfect, articoli, età, mustn't…" aria-label="Cerca un argomento" autoCapitalize="off" autoCorrect="off" />
      <p className="small muted">{q ? `${results.length} risultati` : 'Lezioni disponibili'}</p>
      <ul className="list">
        {results.slice(0, 60).map(e => (
          <li key={e.id} className="list-item" style={{ display: 'block' }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span className="lesson-id">{e.id}</span>
              <span className="grow" style={{ flex: 1 }}>{e.available ? <button className="option" style={{ border: 0, padding: 0, minHeight: 0, background: 'none', color: 'var(--primary)' }} onClick={() => setOpen(open === e.id ? null : e.id)} aria-expanded={open === e.id}>{e.title}</button> : <span className="muted">{e.title}</span>}</span>
              {!e.available && <span className="badge">Non ancora disponibile</span>}
            </div>
            {open === e.id && (
              <div className="card lesson-content" style={{ marginTop: 10 }}>
                <div dangerouslySetInnerHTML={{ __html: e.summary }} />
                <Link className="btn" to={`/lezioni/${e.id}`} style={{ fontFamily: 'var(--font)' }}>Apri la lezione completa</Link>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
