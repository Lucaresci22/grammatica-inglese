/** Lettura ad alta voce con la sintesi vocale del browser (voce britannica se disponibile). */
let voice: SpeechSynthesisVoice | null = null
function pickVoice() {
  const voices = speechSynthesis.getVoices()
  voice = voices.find(v => v.lang === 'en-GB' && /Daniel|Kate|Serena|Arthur|Google UK/i.test(v.name))
    ?? voices.find(v => v.lang === 'en-GB') ?? voices.find(v => v.lang.startsWith('en')) ?? null
}
export const speechAvailable = () => typeof window !== 'undefined' && 'speechSynthesis' in window
export function speak(text: string) {
  if (!speechAvailable()) return
  if (!voice) pickVoice()
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-GB'; u.rate = 0.92
  if (voice) u.voice = voice
  speechSynthesis.speak(u)
}
if (speechAvailable()) speechSynthesis.addEventListener?.('voiceschanged', pickVoice)
