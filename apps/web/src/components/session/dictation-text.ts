// Everything heard since dictation started, final and still-changing phrases alike, as one line.
export function readTranscript(results: SpeechRecognitionResultList): string {
  return Array.from(results, (result) => result[0]?.transcript.trim() ?? '')
    .filter(Boolean)
    .join(' ')
}

// Puts what was heard after what was already in the field, with a space between when needed.
export function appendDictation(base: string, heard: string): string {
  if (!heard) return base
  if (!base.trim()) return heard
  return /\s$/.test(base) ? base + heard : `${base} ${heard}`
}
