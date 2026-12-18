import type { Attempt, ExerciseState } from './db'

const DAY = 86_400_000
export const MAX_INTERVAL = 180

/** Aggiorna lo stato di ripasso di un esercizio dopo una risposta (algoritmo derivato da SM-2). */
export function nextState(prev: ExerciseState | undefined, ex: { exerciseId: string; lessonId: string }, correct: boolean, now: number, weakTopic = false): ExerciseState {
  const s: ExerciseState = prev ? { ...prev } : { exerciseId: ex.exerciseId, lessonId: ex.lessonId, ease: 2.5, interval: 0, due: now, reps: 0, lapses: 0, lastResult: false, lastReviewedAt: now }
  if (correct) {
    s.reps += 1
    s.interval = s.reps === 1 ? 1 : s.reps === 2 ? 3 : Math.round(s.interval * s.ease)
    s.ease = Math.min(3.0, s.ease + 0.05)
    if (weakTopic) s.interval = Math.max(1, Math.round(s.interval / 2))
  } else {
    s.lapses += 1
    s.reps = 0
    s.interval = 1
    s.ease = Math.max(1.3, s.ease - 0.2)
  }
  s.interval = Math.min(MAX_INTERVAL, s.interval)
  s.due = now + s.interval * DAY
  s.lastResult = correct
  s.lastReviewedAt = now
  return s
}

export type ReviewState = 'never' | 'learning' | 'frequent_errors' | 'mastered'
export const REVIEW_STATE_LABEL: Record<ReviewState, string> = {
  never: 'Mai studiato', learning: 'Studiato, non ancora consolidato', frequent_errors: 'Errori frequenti', mastered: 'Padroneggiato'
}

/** Padronanza 0-100: media ponderata delle ultime 20 risposte (più peso alle recenti e ai ripassi). */
export function mastery(attempts: Attempt[]): number {
  const last = attempts.filter(a => a.context !== 'test').sort((a, b) => a.ts - b.ts).slice(-20)
  if (!last.length) return 0
  let num = 0, den = 0
  last.forEach((a, i) => {
    const w = (1 + i / last.length) * (a.context === 'review' ? 1.5 : 1)
    num += w * (a.correct ? 1 : 0); den += w
  })
  return Math.round((num / den) * 100)
}

/** Ripassi riusciti a distanza di almeno minDays giorni l'uno dall'altro. */
function spacedSuccesses(attempts: Attempt[], minDays: number): number {
  const ok = attempts.filter(a => a.correct && a.context === 'review').sort((a, b) => a.ts - b.ts)
  let count = 0, lastTs = -Infinity
  for (const a of ok) if (a.ts - lastTs >= minDays * DAY) { count++; lastTs = a.ts }
  return count
}

export function reviewState(attempts: Attempt[], flaggedWeak = false): ReviewState {
  const own = attempts.filter(a => a.context !== 'test')
  if (!own.length) return flaggedWeak ? 'frequent_errors' : 'never'
  const last10 = [...own].sort((a, b) => a.ts - b.ts).slice(-10)
  const errRate = last10.filter(a => !a.correct).length / last10.length
  if (errRate >= 0.4 || flaggedWeak) return 'frequent_errors'
  const m = mastery(own)
  if (m >= 90 && spacedSuccesses(own, 7) >= 2) return 'mastered'
  return 'learning'
}

/** Coda della sessione di ripasso: prima gli scaduti degli argomenti deboli, poi gli altri scaduti. */
export function buildQueue(states: ExerciseState[], lessonState: Record<string, ReviewState>, now: number, limit: number): ExerciseState[] {
  const due = states.filter(s => s.due <= now)
  const weak = due.filter(s => lessonState[s.lessonId] === 'frequent_errors').sort((a, b) => a.due - b.due)
  const other = due.filter(s => lessonState[s.lessonId] !== 'frequent_errors').sort((a, b) => a.due - b.due)
  return [...weak, ...other].slice(0, limit)
}
