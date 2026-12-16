import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { readTranscript } from './dictation-text'
import { DICTATION_ERROR_MESSAGES } from './session.constants'
import type { DictationState, SpeechRecognitionConstructor, SpeechRecognitionLike } from './session.types'

// The browser's own speech recognition, free to use. Firefox has none, so dictation is unsupported there.
function getSpeechRecognition(): SpeechRecognitionConstructor | undefined {
  if (typeof window === 'undefined') return undefined
  const speechWindow = window as typeof window & {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
}

// Calls onHeard with everything heard so far; results after stop are dropped so typed text stays.
// The onHeard from the render that started dictation is kept, so it should only use setters and refs.
export function useDictation(onHeard: (heard: string) => void): DictationState {
  const [Recognition] = useState(getSpeechRecognition)
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  const stop = useCallback(() => {
    const recognition = recognitionRef.current
    if (!recognition) return
    recognitionRef.current = null
    recognition.stop()
    setListening(false)
  }, [])

  function start() {
    if (!Recognition || recognitionRef.current) return

    const recognition = new Recognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = navigator.language
    const isCurrent = () => recognitionRef.current === recognition

    recognition.onresult = (event) => {
      if (isCurrent()) onHeard(readTranscript(event.results))
    }
    recognition.onerror = (event) => {
      const message = DICTATION_ERROR_MESSAGES[event.error]
      if (isCurrent() && message) toast.error(message)
    }
    recognition.onend = () => {
      if (!isCurrent()) return
      recognitionRef.current = null
      setListening(false)
    }

    recognitionRef.current = recognition
    setListening(true)
    try {
      recognition.start()
    } catch {
      recognitionRef.current = null
      setListening(false)
    }
  }

  useEffect(
    () => () => {
      recognitionRef.current?.abort()
      recognitionRef.current = null
    },
    [],
  )

  return { supported: Boolean(Recognition), listening, start, stop }
}
