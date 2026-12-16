// The chat keeps following a streaming reply while the reader is within this distance of the bottom.
export const FOLLOW_THRESHOLD_PX = 80

// Why dictation stopped, for the errors the person can fix. Others, such as no speech heard, just stop it.
export const DICTATION_ERROR_MESSAGES: Partial<Record<SpeechRecognitionErrorCode, string>> = {
  'not-allowed': 'Allow microphone access in your browser to dictate.',
  'service-not-allowed': 'Dictation is turned off in this browser.',
  'audio-capture': 'No microphone was found.',
  network: 'Dictation needs an internet connection.',
}
