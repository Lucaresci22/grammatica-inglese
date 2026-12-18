// Converte il programma (docs/curriculum.json) e i contenuti (content/) in file JSON per l'app.
// Blocca la build se un contenuto pubblicato non rispetta gli standard (CONTENT_STANDARDS.md / CONTENT_FORMAT.md).
import fs from 'node:fs'
import path from 'node:path'
import { marked } from 'marked'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const curriculum = JSON.parse(fs.readFileSync(path.join(root, 'docs/curriculum.json'), 'utf8'))
const outDir = path.join(root, 'public/data')
fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(path.join(outDir, 'lessons'), { recursive: true })

const SECTIONS = [
  ['intro', '1. Introduzione'], ['theory', '2. Spiegazione teorica'], ['formulas', '3. Formule grammaticali'],
  ['examples', '4. Esempi'], ['comparisons', '5. Confronti'], ['errors', '6. Errori comuni degli italiani'],
  ['exceptions', '7. Eccezioni e casi particolari'], ['summary', '8. Riepilogo'], ['exercises', '9. Esercizi']
]
const PLACEHOLDERS = [/contenuto in arrivo/i, /da aggiungere/i, /da completare/i, /\bTODO\b/, /lorem ipsum/i]
const errors = []
const fail = (id, msg) => errors.push(`${id}: ${msg}`)

const allIds = new Set()
for (const L of curriculum) for (const M of L.modules) for (const l of M.lessons) allIds.add(l.id)

function parseFrontMatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n/)
  if (!m) return [null, src]
  const meta = {}
  for (const line of m[1].split('\n')) {
    const mm = line.match(/^(\w+):\s*(.*)$/)
    if (!mm) continue
    let v = mm[2].trim()
    if (v.startsWith('[')) v = v.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean)
    else if (/^\d+$/.test(v)) v = Number(v)
    else v = v.replace(/^"(.*)"$/, '$1')
    meta[mm[1]] = v
  }
  return [meta, src.slice(m[0].length)]
}

const linkIds = (html, selfId) =>
  html.replace(/\b([ABC][12]-M\d{2}-L\d{2})\b/g, (id) => {
    if (!allIds.has(id)) { fail(selfId, `rimando a lezione inesistente ${id}`); return id }
    return id === selfId ? id : `<a class="lesson-ref" href="#/lezioni/${id}">${id}</a>`
  })

const plain = (md) => md.replace(/[`*_~#>|]/g, ' ').replace(/\[(.*?)\]\(.*?\)/g, '$1').replace(/\s+/g, ' ').trim()

function checkExercises(id, ex, expected) {
  if (!ex || !Array.isArray(ex.exercises)) return fail(id, 'exercises.json non valido')
  if (ex.exercises.length !== expected) fail(id, `esercizi: ${ex.exercises.length}, previsti ${expected}`)
  const types = new Set()
  ex.exercises.forEach((e, i) => {
    const eid = `${id}-E${String(i + 1).padStart(2, '0')}`
    if (e.id !== eid) fail(id, `ID esercizio ${e.id} atteso ${eid}`)
    types.add(e.type)
    for (const k of ['type', 'difficulty', 'topics', 'instructions', 'explanation']) if (e[k] === undefined) fail(eid, `campo mancante ${k}`)
    if (e.type === 'multiple_choice') {
      if (!e.options?.includes(e.answer)) fail(eid, 'risposta non tra le opzioni')
      for (const o of e.options ?? []) if (o !== e.answer && !e.option_feedback?.[o]) fail(eid, `manca feedback per opzione "${o}"`)
    } else if (e.type === 'context_cloze') {
      for (const g of e.gaps ?? []) if (!g.accepted?.includes(g.answer)) fail(eid, `spazio ${g.n}: risposta non accettata`)
      const n = (e.text.match(/\[\d+\]/g) ?? []).length
      if (n !== (e.gaps ?? []).length) fail(eid, 'numero di spazi diverso dal testo')
    } else if (e.type === 'free_production') {
      if (!e.model_answer || !e.checks?.length) fail(eid, 'mancano soluzione modello o controlli')
      for (const c of e.checks ?? []) { try { new RegExp(c.pattern, 'i') } catch { fail(eid, `regex non valida ${c.id}`) } }
    } else if (!e.accepted?.includes(e.answer)) fail(eid, 'risposta corretta non inclusa in accepted')
  })
  if (types.size < 5) fail(id, `solo ${types.size} tipologie di esercizio (minimo 5)`)
}

const index = { generatedAt: new Date().toISOString(), levels: [] }
const search = []
let available = 0

for (const L of curriculum) {
  const lvl = { code: L.code, name: L.name, desc: L.desc, modules: [] }
  for (const M of L.modules) {
    const mod = { id: M.id, title: M.title, goal: M.goal, lessons: [] }
    for (const l of M.lessons) {
      const dir = path.join(root, 'content', L.code, M.id, l.id)
      const mdPath = path.join(dir, 'lesson.md')
      const entry = { id: l.id, title: l.title, prereq: l.prereq, exercises: l.ex, topics: l.C, available: false }
      if (fs.existsSync(mdPath)) {
        const [meta, body] = parseFrontMatter(fs.readFileSync(mdPath, 'utf8'))
        if (!meta) fail(l.id, 'intestazione mancante')
        else if (meta.id !== l.id) fail(l.id, `id intestazione ${meta.id}`)
        for (const re of PLACEHOLDERS) if (re.test(body)) fail(l.id, `testo segnaposto (${re})`)
        const parts = body.split(/^## /m).slice(1)
        const sections = []
        for (const [key, title] of SECTIONS) {
          const p = parts.find(s => s.startsWith(title))
          if (!p) { fail(l.id, `sezione mancante "${title}"`); continue }
          const md = p.slice(p.indexOf('\n') + 1).trim()
          sections.push({ key, title: title.replace(/^\d+\.\s*/, ''), html: linkIds(marked.parse(md), l.id), text: plain(md) })
        }
        const exPath = path.join(dir, 'exercises.json')
        const ex = fs.existsSync(exPath) ? JSON.parse(fs.readFileSync(exPath, 'utf8')) : null
        checkExercises(l.id, ex, l.ex)
        fs.writeFileSync(path.join(outDir, 'lessons', `${l.id}.json`), JSON.stringify({
          id: l.id, title: l.title, level: L.code, module: M.id, moduleTitle: M.title, prereq: l.prereq,
          version: meta?.version ?? 1, sections: sections.map(({ text, ...s }) => s), exercises: ex?.exercises ?? []
        }))
        entry.available = true
        available++
        const summary = sections.find(s => s.key === 'summary')
        search.push({ id: l.id, title: l.title, level: L.code, available: true, summary: summary?.html ?? '', text: sections.map(s => s.text).join(' ') })
      } else {
        search.push({ id: l.id, title: l.title, level: L.code, available: false, summary: '', text: l.C })
      }
      mod.lessons.push(entry)
    }
    lvl.modules.push(mod)
  }
  index.levels.push(lvl)
}

fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(index))
fs.writeFileSync(path.join(outDir, 'search.json'), JSON.stringify(search))
if (errors.length) {
  console.error(`\n✗ Contenuti non conformi (${errors.length} problemi):\n- ` + errors.join('\n- '))
  process.exit(1)
}
console.log(`✓ Contenuti: ${allIds.size} lezioni nel programma, ${available} disponibili.`)
