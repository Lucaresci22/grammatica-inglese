import { db, getProfile, logError, uid, type Attempt, type AttemptContext, type LessonProgress } from './db'
import { nextState, reviewState } from './srs'

export async function markLessonOpened(lessonId: string) {
  try {
    const now = Date.now()
    const p = await db.lessonProgress.get(lessonId)
    await db.lessonProgress.put(p
      ? { ...p, lastOpenedAt: now, status: p.status === 'not_started' ? 'in_progress' : p.status, updatedAt: now }
      : { lessonId, status: 'in_progress', startedAt: now, lastOpenedAt: now, sectionsRead: [], exerciseRuns: 0, updatedAt: now })
  } catch (e) { await logError(`Salvataggio apertura lezione ${lessonId}: ${String(e)}`) }
}

export async function markSectionRead(lessonId: string, key: string) {
  const p = await db.lessonProgress.get(lessonId)
  if (p && !p.sectionsRead.includes(key)) await db.lessonProgress.put({ ...p, sectionsRead: [...p.sectionsRead, key], updatedAt: Date.now() })
}

/** Registra una risposta e aggiorna la pianificazione del ripasso. */
export async function recordAttempt(a: { exerciseId: string; lessonId: string; topics: string[]; answer: string; correct: boolean; errorFeedback?: string; context: AttemptContext }) {
  try {
    const { deviceId } = await getProfile()
    const now = Date.now()
    const attempt: Attempt = { id: uid(), ts: now, deviceId, ...a }
    await db.transaction('rw', db.attempts, db.exerciseState, async () => {
      await db.attempts.add(attempt)
      if (a.context === 'test') return
      const lessonAttempts = await db.attempts.where('lessonId').equals(a.lessonId).toArray()
      const weak = reviewState(lessonAttempts) === 'frequent_errors'
      const prev = await db.exerciseState.get(a.exerciseId)
      await db.exerciseState.put(nextState(prev, a, a.correct, now, weak))
    })
  } catch (e) {
    await logError(`Salvataggio risposta ${a.exerciseId}: ${String(e)}`)
    throw e
  }
}

/** Fine di una serie di esercizi della lezione: la lezione è completata con almeno l'80%. */
export async function finishLessonRun(lessonId: string, score: number) {
  const now = Date.now()
  const p: LessonProgress = (await db.lessonProgress.get(lessonId)) ?? { lessonId, status: 'in_progress', startedAt: now, lastOpenedAt: now, sectionsRead: [], exerciseRuns: 0, updatedAt: now }
  const completed = p.status === 'completed' || score >= 80
  await db.lessonProgress.put({
    ...p, exerciseRuns: p.exerciseRuns + 1, bestScore: Math.max(p.bestScore ?? 0, score),
    status: completed ? 'completed' : 'in_progress', completedAt: completed ? (p.completedAt ?? now) : undefined, updatedAt: now
  })
  return completed
}
