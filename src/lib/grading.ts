import type { Check, CommonError, Exercise } from './types'

const CONTRACTIONS: [RegExp, string][] = [
  [/\bi'm\b/g, 'i am'], [/\b(you|we|they)'re\b/g, '$1 are'], [/\b(he|she|it|that|there|what|who|where)'s\b/g, '$1 is'],
  [/\b(i|you|we|they)'ve\b/g, '$1 have'], [/\b(i|you|he|she|it|we|they)'ll\b/g, '$1 will'], [/\b(i|you|he|she|it|we|they)'d\b/g, '$1 would'],
  [/\bcan't\b/g, 'cannot'], [/\bcannot\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/\bshan't\b/g, 'shall not'],
  [/\b(is|are|was|were|do|does|did|has|have|had|could|should|would|must|need|might)n't\b/g, '$1 not'],
  [/\blet's\b/g, 'let us']
]
const NUMBERS: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
  eleven: '11', twelve: '12', thirteen: '13', fourteen: '14', fifteen: '15', sixteen: '16', seventeen: '17', eighteen: '18', nineteen: '19',
  twenty: '20', thirty: '30', forty: '40', fifty: '50', sixty: '60', seventy: '70', eighty: '80', ninety: '90', hundred: '100'
}

/** Normalizzazione di base: maiuscole, spazi, apostrofi tipografici, punteggiatura finale. */
export function basicNormalize(s: string): string {
  return s.normalize('NFC').toLowerCase()
    .replace(/[\u2018\u2019\u02bc`´]/g, "'").replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, ' ').trim()
    .replace(/^["']+|["']+$/g, '')
    .replace(/\s*([.!?…]+)$/, '')
    .replace(/\s+([,;:])/g, '$1')
    .trim()
}

/** Normalizzazione completa: anche contrazioni e numeri in lettere. */
export function fullNormalize(s: string): string {
  let t = basicNormalize(s)
  for (const [re, rep] of CONTRACTIONS) t = t.replace(re, rep)
  t = t.replace(/\b([a-z]+)\b/g, (w) => NUMBERS[w] ?? w)
  return t
}

function levenshtein(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return dp[a.length][b.length]
}

export type Verdict = 'correct' | 'wrong' | 'typo' | 'empty'
export interface TextResult { verdict: Verdict; feedback?: string; nearest?: string }

/** Confronta una risposta aperta con le risposte accettate. */
export function gradeText(answer: string, accepted: string[], opts: { requireExact?: boolean; commonErrors?: CommonError[]; gap?: number } = {}): TextResult {
  if (!answer.trim()) return { verdict: 'empty' }
  const norm = opts.requireExact ? basicNormalize : fullNormalize
  const a = norm(answer)
  if (accepted.some(x => norm(x) === a)) return { verdict: 'correct' }
  const known = opts.commonErrors?.filter(e => e.gap === opts.gap).find(e => e.match.some(m => norm(m) === a))
  if (known) return { verdict: 'wrong', feedback: known.feedback }
  // Possibile refuso: una sola lettera di differenza in una risposta non breve.
  for (const x of accepted) {
    const nx = norm(x)
    if (nx.length >= 6 && levenshtein(a, nx) === 1 && !sameWordsDifferentForm(a, nx)) return { verdict: 'typo', nearest: x }
  }
  return { verdict: 'wrong' }
}

/** Evita di classificare come refuso differenze grammaticali di una lettera (es. is/it, a/an, work/works). */
function sameWordsDifferentForm(a: string, b: string): boolean {
  const wa = a.split(' '), wb = b.split(' ')
  if (wa.length !== wb.length) return true
  const diff = wa.map((w, i) => [w, wb[i]]).filter(([x, y]) => x !== y)
  if (diff.length !== 1) return true
  const [x, y] = diff[0]
  return Math.min(x.length, y.length) <= 3 || x + 's' === y || y + 's' === x || x + 'd' === y || y + 'd' === x
}

export interface CheckResult { passed: boolean; failures: string[] }
export function runChecks(text: string, checks: Check[]): CheckResult {
  const failures: string[] = []
  for (const c of checks) {
    const n = (text.match(new RegExp(c.pattern, 'gi')) ?? []).length
    if (c.forbidden ? n > 0 : n < (c.min_count ?? 1)) failures.push(c.feedback)
  }
  return { passed: failures.length === 0, failures }
}

/** Correzione generica: restituisce esito e testo del feedback. Per la produzione libera vedi runChecks. */
export function gradeExercise(ex: Exercise, answer: string | string[]): { correct: boolean; verdict: Verdict; feedback?: string; perGap?: TextResult[] } {
  switch (ex.type) {
    case 'multiple_choice': {
      const ok = answer === ex.answer
      return { correct: ok, verdict: ok ? 'correct' : 'wrong', feedback: ok ? undefined : ex.option_feedback[answer as string] }
    }
    case 'context_cloze': {
      const arr = answer as string[]
      const perGap = ex.gaps.map((g, i) => gradeText(arr[i] ?? '', g.accepted, { requireExact: true, commonErrors: ex.common_errors, gap: g.n }))
      const ok = perGap.every(r => r.verdict === 'correct')
      return { correct: ok, verdict: ok ? 'correct' : perGap.some(r => r.verdict === 'empty') ? 'empty' : 'wrong', perGap }
    }
    case 'free_production': {
      const r = runChecks(answer as string, ex.checks)
      return { correct: r.passed, verdict: r.passed ? 'correct' : 'wrong', feedback: r.failures.join(' ') }
    }
    default: {
      const r = gradeText(answer as string, ex.accepted, { requireExact: 'require_contraction' in ex && ex.require_contraction, commonErrors: ex.common_errors })
      return { correct: r.verdict === 'correct', verdict: r.verdict, feedback: r.verdict === 'typo' ? `Controlla l'ortografia: forse intendevi "${r.nearest}".` : r.feedback }
    }
  }
}
