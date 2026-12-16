import { describe, expect, it } from 'vitest'
import { appendDictation, readTranscript } from './dictation-text'

function results(...phrases: string[]): SpeechRecognitionResultList {
  return phrases.map((transcript) => [{ transcript, confidence: 1 }]) as unknown as SpeechRecognitionResultList
}

describe('readTranscript', () => {
  it('joins every phrase heard with single spaces', () => {
    expect(readTranscript(results('I led the', ' migration', ' to Postgres '))).toBe('I led the migration to Postgres')
  })

  it('skips empty phrases', () => {
    expect(readTranscript(results('', 'hello', ' '))).toBe('hello')
  })
})

describe('appendDictation', () => {
  it('fills an empty field with what was heard', () => {
    expect(appendDictation('', 'hello')).toBe('hello')
    expect(appendDictation('  ', 'hello')).toBe('hello')
  })

  it('adds a space after typed text that does not end in one', () => {
    expect(appendDictation('I think', 'it went well')).toBe('I think it went well')
  })

  it('keeps the spacing typed text already ends with', () => {
    expect(appendDictation('First point.\n', 'Second point')).toBe('First point.\nSecond point')
  })

  it('leaves the field alone until something is heard', () => {
    expect(appendDictation('Draft', '')).toBe('Draft')
  })
})
