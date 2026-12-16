import { MicrophoneIcon } from '@phosphor-icons/react/dist/csr/Microphone'
import { PaperPlaneRightIcon } from '@phosphor-icons/react/dist/csr/PaperPlaneRight'
import { StopIcon } from '@phosphor-icons/react/dist/csr/Stop'
import { useEffect, useRef, useState, type ComponentProps, type FormEvent, type KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ComposerContext, useComposer } from './composer-context'
import { appendDictation } from './dictation-text'
import type { ComposerContextValue, ComposerStatus } from './session.types'
import { useDictation } from './use-dictation'

// Holds the draft and sends it trimmed. Remount it with a new key to start from another draft.
// Dictation adds what is heard after the draft, live, for the person to edit and send. It never sends.
function Composer({
  status,
  draft = '',
  onSend,
  onStop,
  className,
  ...props
}: Omit<ComponentProps<'div'>, 'onSubmit'> & {
  status: ComposerStatus
  // Text to start with, such as a message the server refused.
  draft?: string
  onSend: (text: string) => void
  onStop: () => void
}) {
  const [text, setText] = useState(draft)
  const canSend = status === 'open' && text.trim().length > 0
  // The draft as it was when dictation started, which what is heard is added to.
  const dictationBaseRef = useRef('')
  const dictation = useDictation((heard) => setText(appendDictation(dictationBaseRef.current, heard)))
  const closed = status === 'closed'
  const { stop: stopDictation } = dictation

  useEffect(() => {
    if (closed) stopDictation()
  }, [closed, stopDictation])

  const value: ComposerContextValue = {
    state: { text, status, dictating: dictation.listening },
    actions: {
      // Typing takes over from dictation, so what is typed stays.
      setText: (next) => {
        stopDictation()
        setText(next)
      },
      submit: () => {
        if (!canSend) return
        stopDictation()
        onSend(text.trim())
        setText('')
      },
      stop: onStop,
      startDictation: () => {
        if (closed) return
        dictationBaseRef.current = text
        dictation.start()
      },
      stopDictation,
    },
    meta: { canSend, canDictate: dictation.supported },
  }

  return (
    <ComposerContext value={value}>
      <div data-slot="composer" className={cn('flex flex-col gap-2', className)} {...props} />
    </ComposerContext>
  )
}

// Why the composer is closed, or anything else to say above it.
function ComposerNotice({ className, ...props }: ComponentProps<'p'>) {
  return <p data-slot="composer-notice" className={cn('px-1 text-small text-muted-foreground', className)} {...props} />
}

// Stacked (medium screens up) puts Send below a taller field, for longer answers.
function ComposerForm({
  layout = 'inline',
  className,
  ...props
}: Omit<ComponentProps<'form'>, 'onSubmit'> & { layout?: 'inline' | 'stacked' }) {
  const { actions } = useComposer()

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    actions.submit()
  }

  return (
    <form
      data-slot="composer-form"
      data-layout={layout}
      onSubmit={onSubmit}
      className={cn(
        'group/composer-form surface flex min-h-14 items-end gap-1 rounded-[28px] py-[5px] pr-[5px] pl-5 has-disabled:opacity-60',
        layout === 'stacked' && 'md:flex-col md:items-stretch md:pt-3 md:pr-2 md:pb-2 md:pl-5',
        className,
      )}
      {...props}
    />
  )
}

// Enter sends and Shift+Enter starts a new line, unless the caller's onKeyDown prevents it.
function ComposerInput({
  label,
  className,
  onKeyDown: onKeyDownProp,
  ...props
}: Omit<ComponentProps<'textarea'>, 'value' | 'onChange' | 'disabled'> & { label: string }) {
  const { state, actions } = useComposer()

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    onKeyDownProp?.(event)
    if (event.defaultPrevented) return

    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      actions.submit()
    }
  }

  return (
    <label className="flex min-w-0 flex-1 self-center md:group-data-[layout=stacked]/composer-form:self-stretch">
      <span className="sr-only">{label}</span>
      <textarea
        data-slot="composer-input"
        rows={1}
        value={state.text}
        disabled={state.status === 'closed'}
        onChange={(event) => actions.setText(event.target.value)}
        className={cn(
          'field-sizing-content max-h-48 min-w-0 flex-1 resize-none md:group-data-[layout=stacked]/composer-form:min-h-18 bg-transparent py-1.5 text-field text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed',
          className,
        )}
        {...props}
        onKeyDown={onKeyDown}
      />
    </label>
  )
}

// The buttons after the field. Stacked, they sit bottom right, under it.
function ComposerActions({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="composer-actions"
      className={cn('flex items-end gap-1 md:group-data-[layout=stacked]/composer-form:self-end', className)}
      {...props}
    />
  )
}

// Starts and stops dictation. Hidden where the browser can't recognise speech, such as Firefox.
function ComposerDictate() {
  const { state, actions, meta } = useComposer()
  if (!meta.canDictate) return null

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-touch"
      aria-label="Dictate"
      aria-pressed={state.dictating}
      disabled={state.status === 'closed'}
      onClick={state.dictating ? actions.stopDictation : actions.startDictation}
      className="text-muted-foreground aria-pressed:bg-accent aria-pressed:text-primary"
    >
      <MicrophoneIcon weight={state.dictating ? 'fill' : 'regular'} aria-hidden="true" className="group-aria-pressed/button:animate-pulse" />
    </Button>
  )
}

// Send, or Stop while a reply streams.
function ComposerSubmit() {
  const { state, actions, meta } = useComposer()

  if (state.status === 'stoppable' || state.status === 'stopping') {
    const stopping = state.status === 'stopping'

    return (
      <Button type="button" variant="primary" size="icon-touch" aria-label="Stop" onClick={actions.stop} loading={stopping}>
        {stopping ? null : <StopIcon weight="fill" aria-hidden="true" />}
      </Button>
    )
  }

  const busy = state.status === 'busy'

  return (
    <Button type="submit" variant="primary" size="icon-touch" aria-label="Send" disabled={!meta.canSend} loading={busy}>
      {busy ? null : <PaperPlaneRightIcon weight="fill" aria-hidden="true" />}
    </Button>
  )
}

export { Composer, ComposerNotice, ComposerForm, ComposerInput, ComposerActions, ComposerDictate, ComposerSubmit }
