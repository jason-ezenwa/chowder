import type { ComponentType, SVGProps } from 'react'

export type IconComponent = ComponentType<SVGProps<SVGSVGElement>>

// busy: a reply is on its way and can't be stopped yet; stoppable: it streams and can be.
// closed: the session takes no more messages, and the caller says why.
export type ComposerStatus = 'open' | 'busy' | 'stoppable' | 'stopping' | 'closed'

export type ComposerContextValue = {
  state: { text: string; status: ComposerStatus; dictating: boolean }
  actions: {
    setText: (text: string) => void
    submit: () => void
    stop: () => void
    startDictation: () => void
    stopDictation: () => void
  }
  meta: { canSend: boolean; canDictate: boolean }
}

// The parts of the Web Speech API's SpeechRecognition the composer uses. TypeScript's DOM types
// describe its events but not the class, which Chrome, Edge and Safari still prefix as webkitSpeechRecognition.
export type SpeechRecognitionLike = {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

export type DictationState = {
  supported: boolean
  listening: boolean
  start: () => void
  stop: () => void
}

export type ToolStepsContextValue = {
  state: { running: boolean; open: boolean }
  actions: { toggle: () => void }
  meta: { listId: string }
}

export type ToolStepContextValue = { running: boolean; unfinished: boolean }

export type SessionThreadContextValue = {
  state: { following: boolean }
  actions: { jumpToBottom: (behavior?: ScrollBehavior) => void }
}
