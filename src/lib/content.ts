import type { ContentIndex, IndexLesson, Lesson, SearchEntry } from './types'

const base = import.meta.env.BASE_URL
let indexPromise: Promise<ContentIndex> | null = null
let searchPromise: Promise<SearchEntry[]> | null = null
const lessonCache = new Map<string, Promise<Lesson>>()

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${base}data/${path}`)
  if (!res.ok) throw new Error(`Impossibile caricare ${path} (${res.status})`)
  return res.json() as Promise<T>
}

export const loadIndex = () => (indexPromise ??= getJson<ContentIndex>('index.json'))
export const loadSearch = () => (searchPromise ??= getJson<SearchEntry[]>('search.json'))
export function loadLesson(id: string): Promise<Lesson> {
  if (!lessonCache.has(id)) {
    const p = getJson<Lesson>(`lessons/${id}.json`)
    p.catch(() => lessonCache.delete(id))
    lessonCache.set(id, p)
  }
  return lessonCache.get(id)!
}

/** Tutte le lezioni del programma in ordine, con livello e modulo. */
export function flatLessons(index: ContentIndex) {
  const out: (IndexLesson & { level: string; module: string; moduleTitle: string })[] = []
  for (const L of index.levels) for (const M of L.modules) for (const l of M.lessons) out.push({ ...l, level: L.code, module: M.id, moduleTitle: M.title })
  return out
}
