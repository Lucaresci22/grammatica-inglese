import type { Attempt, LessonProgress } from './db'
import { reviewState, mastery, type ReviewState } from './srs'
import type { ContentIndex } from './types'
import { flatLessons } from './content'

export function byLesson(attempts: Attempt[]) {
  const m = new Map<string, Attempt[]>()
  for (const a of attempts) { if (!m.has(a.lessonId)) m.set(a.lessonId, []); m.get(a.lessonId)!.push(a) }
  return m
}

export interface LessonStat { lessonId: string; state: ReviewState; mastery: number; answers: number; errors: number }
export function lessonStats(index: ContentIndex, attempts: Attempt[], weakFromTests: Set<string>): LessonStat[] {
  const g = byLesson(attempts)
  return flatLessons(index).map(l => {
    const a = g.get(l.id) ?? []
    return { lessonId: l.id, state: reviewState(a, weakFromTests.has(l.id)), mastery: mastery(a), answers: a.length, errors: a.filter(x => !x.correct).length }
  })
}

export function overall(index: ContentIndex, progress: LessonProgress[]) {
  const lessons = flatLessons(index)
  const done = new Set(progress.filter(p => p.status === 'completed').map(p => p.lessonId))
  const completedLessons = lessons.filter(l => done.has(l.id)).length
  const modules = index.levels.flatMap(L => L.modules.map(M => ({ level: L.code, ...M })))
  const completedModules = modules.filter(M => M.lessons.every(l => done.has(l.id))).length
  const next = lessons.find(l => l.available && !done.has(l.id))
  const firstOpen = lessons.find(l => !done.has(l.id))
  const currentLevel = firstOpen?.level ?? 'C1'
  return { total: lessons.length, completedLessons, pct: Math.round((completedLessons / lessons.length) * 100), completedModules, totalModules: modules.length, next, currentLevel, done }
}
