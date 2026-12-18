import 'fake-indexeddb/auto'
import { describe, expect, it, beforeEach } from 'vitest'
import { nextState, reviewState, mastery } from '../src/lib/srs'
import { db, useTestDb, type Attempt } from '../src/lib/db'
import { createBackup, mergeBackup, validateBackup } from '../src/lib/backup'

const DAY = 86_400_000
const att = (over: Partial<Attempt>): Attempt => ({ id: Math.random().toString(36), exerciseId: 'X-E01', lessonId: 'X', topics: [], answer: '', correct: true, context: 'lesson', ts: 0, deviceId: 'd', ...over })

describe('ripasso dilazionato', () => {
  it('intervalli crescenti con risposte corrette, ritorno a 1 giorno con errore', () => {
    let s = nextState(undefined, { exerciseId: 'a', lessonId: 'L' }, true, 0)
    expect(s.interval).toBe(1)
    s = nextState(s, s, true, DAY); expect(s.interval).toBe(3)
    s = nextState(s, s, true, 4 * DAY); expect(s.interval).toBeGreaterThan(6)
    s = nextState(s, s, false, 20 * DAY); expect(s.interval).toBe(1); expect(s.ease).toBeLessThan(2.6)
  })
  it('stati della lezione', () => {
    expect(reviewState([])).toBe('never')
    expect(reviewState([att({ correct: false }), att({ correct: false }), att({ correct: true })])).toBe('frequent_errors')
    expect(reviewState([att({}), att({}), att({})])).toBe('learning')
    const mastered = [att({ ts: 0 }), att({ ts: 1 }), att({ context: 'review', ts: 10 * DAY }), att({ context: 'review', ts: 20 * DAY })]
    expect(mastery(mastered)).toBe(100)
    expect(reviewState(mastered)).toBe('mastered')
  })
})

describe('backup e unione', () => {
  beforeEach(async () => { useTestDb('test-' + Math.random()); await db.open() })
  it('rifiuta file non validi', () => {
    expect(() => validateBackup({ hello: 1 })).toThrow()
    expect(() => validateBackup({ format: 'grammatica-inglese-backup', version: 99 })).toThrow(/recente/)
  })
  it('unisce senza duplicati e conserva lo stato più avanzato', async () => {
    await db.attempts.add(att({ id: 'a1' }))
    await db.lessonProgress.put({ lessonId: 'X', status: 'in_progress', startedAt: 5, lastOpenedAt: 5, sectionsRead: ['intro'], exerciseRuns: 1, bestScore: 60, updatedAt: 5 })
    const other = await createBackup()
    other.attempts.push(att({ id: 'a2' }))
    other.lessonProgress = [{ lessonId: 'X', status: 'completed', startedAt: 3, lastOpenedAt: 9, sectionsRead: ['theory'], exerciseRuns: 2, bestScore: 85, updatedAt: 9 }]
    other.studyDays = [{ key: 'other|2026-12-18', date: '2026-12-18', deviceId: 'other', seconds: 600, bySection: {} }]
    ;(globalThis as { localStorage?: unknown }).localStorage ??= { setItem() {} }
    await mergeBackup(validateBackup(JSON.parse(JSON.stringify(other))))
    expect(await db.attempts.count()).toBe(2)
    const lp = await db.lessonProgress.get('X')
    expect(lp?.status).toBe('completed'); expect(lp?.bestScore).toBe(85); expect(lp?.sectionsRead.sort()).toEqual(['intro', 'theory'])
    expect(await db.studyDays.count()).toBe(1)
    await mergeBackup(validateBackup(JSON.parse(JSON.stringify(other))))
    expect(await db.attempts.count()).toBe(2)
  })
})
