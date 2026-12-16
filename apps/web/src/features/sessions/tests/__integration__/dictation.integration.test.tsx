import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { setViewport } from '@/test/integration/viewport'
import { detail, SESSION_ID, serveSession } from './session-fixtures'

// jsdom has no speech recognition, so this stands in for the browser's: the test says what was heard.
class FakeSpeechRecognition {
  static current: FakeSpeechRecognition | null = null
  continuous = false
  interimResults = false
  lang = ''
  listening = false
  onresult: ((event: { results: unknown }) => void) | null = null
  onerror: ((event: { error: string }) => void) | null = null
  onend: (() => void) | null = null

  start() {
    this.listening = true
    FakeSpeechRecognition.current = this
  }

  stop() {
    this.end()
  }

  abort() {
    this.end()
  }

  hear(...phrases: string[]) {
    act(() => this.onresult?.({ results: phrases.map((transcript) => [{ transcript, confidence: 1 }]) }))
  }

  fail(error: string) {
    act(() => {
      this.onerror?.({ error })
      this.end()
    })
  }

  private end() {
    this.listening = false
    this.onend?.()
  }
}

function recognition(): FakeSpeechRecognition {
  const current = FakeSpeechRecognition.current
  if (!current) throw new Error('Dictation has not started')
  return current
}

const SESSION_PATH = `/sessions/${SESSION_ID}`
const messageField = () => screen.findByRole('textbox', { name: 'Message' })
const dictateButton = () => screen.findByRole('button', { name: 'Dictate' })

describe('Composer dictation (integration)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    FakeSpeechRecognition.current = null
  })

  it('has no dictate button where the browser cannot recognise speech', async () => {
    setViewport('desktop')
    signInAs()
    serveSession(detail())

    renderRoute(SESSION_PATH)

    await messageField()
    expect(screen.queryByRole('button', { name: 'Dictate' })).not.toBeInTheDocument()
  })

  it('adds what is heard after the typed message, live, and sends only when the person does', async () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeSpeechRecognition)
    setViewport('desktop')
    signInAs()
    const recorded = serveSession(detail())

    renderRoute(SESSION_PATH)

    const field = await messageField()
    await userEvent.type(field, 'In short,')
    await userEvent.click(await dictateButton())
    expect(await dictateButton()).toHaveAttribute('aria-pressed', 'true')

    recognition().hear('I cut')
    expect(field).toHaveValue('In short, I cut')
    recognition().hear('I cut', ' voice input')
    expect(field).toHaveValue('In short, I cut voice input')

    await userEvent.click(await dictateButton())
    expect(await dictateButton()).toHaveAttribute('aria-pressed', 'false')
    expect(recognition().listening).toBe(false)
    expect(recorded.turns).toEqual([])

    await userEvent.type(field, '.{Enter}')

    await waitFor(() => expect(recorded.turns).toEqual([{ message: { id: expect.any(String), text: 'In short, I cut voice input.' } }]))
  })

  it('stops dictating when the person types, keeping what they typed', async () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeSpeechRecognition)
    setViewport('desktop')
    signInAs()
    serveSession(detail())

    renderRoute(SESSION_PATH)

    const field = await messageField()
    await userEvent.click(await dictateButton())
    const heard = recognition()
    heard.hear('Playwright')
    await userEvent.type(field, ' tests')

    expect(heard.listening).toBe(false)
    expect(await dictateButton()).toHaveAttribute('aria-pressed', 'false')
    heard.hear('Playwright', 'something late')
    expect(field).toHaveValue('Playwright tests')
  })

  it('says to allow the microphone when the browser refuses it', async () => {
    vi.stubGlobal('webkitSpeechRecognition', FakeSpeechRecognition)
    setViewport('desktop')
    signInAs()
    serveSession(detail())

    renderRoute(SESSION_PATH)

    await userEvent.click(await dictateButton())
    recognition().fail('not-allowed')

    expect(await screen.findByText('Allow microphone access in your browser to dictate.')).toBeInTheDocument()
    await waitFor(async () => expect(await dictateButton()).toHaveAttribute('aria-pressed', 'false'))
  })
})
