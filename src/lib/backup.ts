import { db, getProfile, logError, today, type Attempt, type ExerciseState, type LessonProgress, type StudyDay, type TestResult } from './db'

export const BACKUP_FORMAT = 'grammatica-inglese-backup'
export const BACKUP_VERSION = 1

export interface BackupFile {
  format: typeof BACKUP_FORMAT; version: number; exportedAt: number; deviceId: string
  lessonProgress: LessonProgress[]; attempts: Attempt[]; exerciseState: ExerciseState[]; testResults: TestResult[]; studyDays: StudyDay[]
}

export async function createBackup(): Promise<BackupFile> {
  const { deviceId } = await getProfile()
  return {
    format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: Date.now(), deviceId,
    lessonProgress: await db.lessonProgress.toArray(), attempts: await db.attempts.toArray(),
    exerciseState: await db.exerciseState.toArray(), testResults: await db.testResults.toArray(), studyDays: await db.studyDays.toArray()
  }
}

/** Scarica (MacBook) o condivide (iPhone) il file di backup. */
export async function exportBackup() {
  const data = await createBackup()
  const name = `progressi-inglese-${today()}.json`
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' })
  const file = new File([blob], name, { type: 'application/json' })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  const isTouch = matchMedia('(pointer: coarse)').matches
  if (isTouch && nav.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }) } catch (e) { if ((e as Error).name === 'AbortError') return false; throw e }
  } else {
    const url = URL.createObjectURL(blob)
    const a = Object.assign(document.createElement('a'), { href: url, download: name })
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const p = await getProfile()
  await db.profile.put({ ...p, lastBackupAt: Date.now() })
  return true
}

export function validateBackup(raw: unknown): BackupFile {
  const d = raw as Partial<BackupFile>
  if (!d || d.format !== BACKUP_FORMAT) throw new Error('Il file non è un backup di questa app.')
  if (typeof d.version !== 'number' || d.version > BACKUP_VERSION) throw new Error('Il backup proviene da una versione più recente dell\'app: aggiorna l\'app e riprova.')
  for (const k of ['lessonProgress', 'attempts', 'exerciseState', 'testResults', 'studyDays'] as const)
    if (!Array.isArray(d[k])) throw new Error(`Il file è incompleto o danneggiato (manca "${k}").`)
  for (const a of d.attempts!) if (typeof a.id !== 'string' || typeof a.exerciseId !== 'string' || typeof a.correct !== 'boolean') throw new Error('Il file contiene risposte non valide.')
  return d as BackupFile
}

const RANK = { not_started: 0, in_progress: 1, completed: 2 } as const

/** Unisce un backup ai dati presenti, senza sovrascrivere i progressi più recenti o più avanzati. */
export async function mergeBackup(incoming: BackupFile) {
  const safety = await createBackup()
  localStorage.setItem('ultima-copia-prima-di-importare', JSON.stringify(safety))
  try {
    await db.transaction('rw', [db.lessonProgress, db.attempts, db.exerciseState, db.testResults, db.studyDays], async () => {
      const existingIds = new Set(await db.attempts.toCollection().primaryKeys())
      await db.attempts.bulkAdd(incoming.attempts.filter(a => !existingIds.has(a.id)))
      const testIds = new Set(await db.testResults.toCollection().primaryKeys())
      await db.testResults.bulkAdd(incoming.testResults.filter(t => !testIds.has(t.id)))
      for (const lp of incoming.lessonProgress) {
        const cur = await db.lessonProgress.get(lp.lessonId)
        if (!cur) { await db.lessonProgress.put(lp); continue }
        const better = RANK[lp.status] > RANK[cur.status] ? lp : cur
        await db.lessonProgress.put({
          ...better,
          startedAt: Math.min(cur.startedAt, lp.startedAt), lastOpenedAt: Math.max(cur.lastOpenedAt, lp.lastOpenedAt),
          sectionsRead: [...new Set([...cur.sectionsRead, ...lp.sectionsRead])],
          bestScore: Math.max(cur.bestScore ?? 0, lp.bestScore ?? 0) || undefined,
          exerciseRuns: Math.max(cur.exerciseRuns, lp.exerciseRuns), updatedAt: Date.now()
        })
      }
      for (const s of incoming.exerciseState) {
        const cur = await db.exerciseState.get(s.exerciseId)
        if (!cur || s.lastReviewedAt > cur.lastReviewedAt) await db.exerciseState.put(s)
      }
      // Ogni dispositivo ha le proprie righe giornaliere (chiave deviceId|data): quelle importate si aggiornano, le altre restano.
      for (const d of incoming.studyDays) {
        const cur = await db.studyDays.get(d.key)
        if (!cur || d.seconds > cur.seconds) await db.studyDays.put(d)
      }
    })
  } catch (e) {
    await logError(`Importazione backup: ${String(e)}`)
    throw new Error('Importazione non riuscita: i dati esistenti non sono stati modificati.')
  }
  return { attempts: incoming.attempts.length, lessons: incoming.lessonProgress.length }
}
