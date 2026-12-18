import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { gradeExercise, gradeText, fullNormalize } from '../src/lib/grading'
import type { Exercise } from '../src/lib/types'

// Verifica automatica di TUTTI gli esercizi pubblicati: ogni risposta accettata deve risultare corretta,
// ogni errore previsto deve risultare sbagliato.
function allExerciseFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? allExerciseFiles(path.join(dir, d.name)) : d.name === 'exercises.json' ? [path.join(dir, d.name)] : [])
}
const files = allExerciseFiles(path.resolve(__dirname, '../content'))

describe('normalizzazione', () => {
  it('contrazioni e forme piene sono equivalenti', () => {
    expect(fullNormalize("I'm 30.")).toBe(fullNormalize('I am 30'))
    expect(fullNormalize('They’re teachers')).toBe(fullNormalize('they are teachers.'))
    expect(fullNormalize('I am thirty')).toBe(fullNormalize("I'm 30"))
  })
  it('refuso di una lettera segnalato come tale, non come errore', () => {
    expect(gradeText('My mother is a teachr', ['My mother is a teacher.']).verdict).toBe('typo')
  })
  it('differenze grammaticali di una lettera NON sono refusi', () => {
    expect(gradeText('She work here', ['She works here.']).verdict).toBe('wrong')
    expect(gradeText('My father is a engineer', ['My father is an engineer.']).verdict).toBe('wrong')
  })
})

for (const f of files) {
  const data = JSON.parse(fs.readFileSync(f, 'utf8')) as { lesson_id: string; exercises: Exercise[] }
  describe(`esercizi ${data.lesson_id}`, () => {
    for (const ex of data.exercises) {
      it(`${ex.id} (${ex.type})`, () => {
        if (ex.type === 'multiple_choice') {
          expect(gradeExercise(ex, ex.answer).correct).toBe(true)
          for (const o of ex.options.filter(o => o !== ex.answer)) expect(gradeExercise(ex, o).correct).toBe(false)
        } else if (ex.type === 'context_cloze') {
          expect(gradeExercise(ex, ex.gaps.map(g => g.answer)).correct).toBe(true)
          for (let k = 0; k < Math.max(...ex.gaps.map(g => g.accepted.length)); k++)
            expect(gradeExercise(ex, ex.gaps.map(g => g.accepted[Math.min(k, g.accepted.length - 1)])).correct).toBe(true)
        } else if (ex.type === 'free_production') {
          expect(gradeExercise(ex, ex.model_answer).correct).toBe(true)
        } else {
          for (const a of ex.accepted) expect(gradeExercise(ex, a).correct, a).toBe(true)
          for (const ce of ex.common_errors ?? []) for (const m of ce.match) expect(gradeExercise(ex, m).correct, m).toBe(false)
        }
      })
    }
  })
}

describe('casi specifici della lezione pilota', () => {
  const ex = JSON.parse(fs.readFileSync(files.find(f => f.includes('A1-M02-L01'))!, 'utf8')).exercises as Exercise[]
  const get = (id: string) => ex.find(e => e.id === id)!
  it('E09 richiede la forma contratta', () => {
    expect(gradeExercise(get('A1-M02-L01-E09'), 'They are teachers.').correct).toBe(false)
    expect(gradeExercise(get('A1-M02-L01-E09'), "they're teachers").correct).toBe(true)
  })
  it('E11: errore tipico riconosciuto con feedback specifico', () => {
    const r = gradeExercise(get('A1-M02-L01-E11'), 'I am 30 years.')
    expect(r.correct).toBe(false)
    expect(r.feedback).toMatch(/old/)
  })
  it('E10: la produzione libera rifiuta "I have 35"', () => {
    expect(gradeExercise(get('A1-M02-L01-E10'), "I'm Anna. I have 35. I'm from Rome.").correct).toBe(false)
  })
})
