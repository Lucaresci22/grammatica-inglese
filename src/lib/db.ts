import Dexie, { type Table } from 'dexie'

export type LessonStatus = 'not_started' | 'in_progress' | 'completed'
export interface Profile { key: 'profile'; createdAt: number; deviceId: string; lastBackupAt?: number; theme: 'auto' | 'light' | 'dark'; dailyReviewGoal: number; schemaVersion: number }
export interface LessonProgress { lessonId: string; status: LessonStatus; startedAt: number; completedAt?: number; lastOpenedAt: number; sectionsRead: string[]; bestScore?: number; exerciseRuns: number; updatedAt: number }
export type AttemptContext = 'lesson' | 'review' | 'test'
export interface Attempt { id: string; exerciseId: string; lessonId: string; topics: string[]; answer: string; correct: boolean; errorFeedback?: string; context: AttemptContext; ts: number; deviceId: string }
export interface ExerciseState { exerciseId: string; lessonId: string; ease: number; interval: number; due: number; reps: number; lapses: number; lastResult: boolean; lastReviewedAt: number }
export interface TestResult { id: string; testId: string; title: string; score: number; passed: boolean; durationSec: number; perLesson: Record<string, { correct: number; total: number }>; ts: number; deviceId: string }
export interface StudyDay { key: string /* deviceId|AAAA-MM-GG */; date: string; deviceId: string; seconds: number; bySection: Record<string, number> }
export interface ErrorLog { id?: number; ts: number; message: string }

export class GrammarDB extends Dexie {
  profile!: Table<Profile, string>
  lessonProgress!: Table<LessonProgress, string>
  attempts!: Table<Attempt, string>
  exerciseState!: Table<ExerciseState, string>
  testResults!: Table<TestResult, string>
  studyDays!: Table<StudyDay, string>
  errorLog!: Table<ErrorLog, number>
  constructor(name = 'grammatica-inglese') {
    super(name)
    this.version(1).stores({
      profile: 'key',
      lessonProgress: 'lessonId, status, lastOpenedAt',
      attempts: 'id, exerciseId, lessonId, ts, context',
      exerciseState: 'exerciseId, lessonId, due',
      testResults: 'id, testId, ts',
      studyDays: 'key, date, deviceId',
      errorLog: '++id, ts'
    })
  }
}

export let db = new GrammarDB()
/** Solo per i test automatici. */
export function useTestDb(name: string) { db = new GrammarDB(name) }

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`)

export async function getProfile(): Promise<Profile> {
  const p = await db.profile.get('profile')
  if (p) return p
  const fresh: Profile = { key: 'profile', createdAt: Date.now(), deviceId: uid(), theme: 'auto', dailyReviewGoal: 20, schemaVersion: 1 }
  await db.profile.put(fresh)
  return fresh
}

export async function logError(message: string) {
  try { await db.errorLog.add({ ts: Date.now(), message }) } catch { /* il registro stesso non è disponibile */ }
}

/** Chiede al browser di non cancellare automaticamente i dati. */
export async function requestPersistence(): Promise<boolean | null> {
  if (!navigator.storage?.persist) return null
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
