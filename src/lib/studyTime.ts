import { db, getProfile, today } from './db'

const IDLE_MS = 2 * 60_000
const TICK_MS = 15_000
let lastInteraction = Date.now()
let section = 'altro'

export function setStudySection(name: string) { section = name }

/** Conta il tempo di studio attivo: app visibile e interazione negli ultimi 2 minuti. */
export function startStudyTimer() {
  const mark = () => { lastInteraction = Date.now() }
  for (const ev of ['pointerdown', 'keydown', 'scroll', 'touchstart']) window.addEventListener(ev, mark, { passive: true })
  const id = window.setInterval(async () => {
    if (document.visibilityState !== 'visible' || Date.now() - lastInteraction > IDLE_MS) return
    const { deviceId } = await getProfile()
    const date = today()
    const key = `${deviceId}|${date}`
    await db.transaction('rw', db.studyDays, async () => {
      const cur = (await db.studyDays.get(key)) ?? { key, date, deviceId, seconds: 0, bySection: {} }
      cur.seconds += TICK_MS / 1000
      cur.bySection[section] = (cur.bySection[section] ?? 0) + TICK_MS / 1000
      await db.studyDays.put(cur)
    })
  }, TICK_MS)
  return () => window.clearInterval(id)
}

export function formatDuration(sec: number) {
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60)
  return h ? `${h} h ${m} min` : `${m} min`
}
