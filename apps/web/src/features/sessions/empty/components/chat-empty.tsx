import { useState } from 'react'
import { Wisp } from '@/components/brand/wisp'
import { Button } from '@/components/ui/button'
import { IconTile } from '@/components/ui/icon-tile'
import { useFirstName } from '@/hooks/use-first-name'
import { CHAT_SUGGESTIONS } from '../empty.constants'
import type { ChatEmptyProps } from '../empty.types'
import { greeting } from '../empty.utils'
import { useWispVisit } from '../hooks/use-wisp-visit'

// The chat before its first message: a greeting and a few things to ask, above the composer.
export function ChatEmpty({ disabled, onSend }: ChatEmptyProps) {
  const firstName = useFirstName()
  // The time the screen opened, which picks the greeting.
  const [openedAt] = useState(() => new Date())
  const { visiting, leave } = useWispVisit()

  return (
    <section aria-labelledby="chat-empty-title" className="flex flex-1 justify-center overflow-y-auto px-6 pt-3 pb-4 md:px-9">
      <div className="flex w-full max-w-(--session-column) flex-col justify-end">
        <div className="relative">
          {/* A short visit on top of the screen: floats in, bobs, rises away. Takes no space, skipped for reduced motion. */}
          {visiting && (
            <div className="pointer-events-none absolute inset-x-0 bottom-full flex justify-center pb-8 motion-reduce:hidden">
              <Wisp pose="visiting" className="motion-safe:animate-wisp-visit" onAnimationEnd={leave} />
            </div>
          )}
          <p className="text-reading text-muted-foreground">{greeting(openedAt, firstName)}</p>
        </div>
        <h1 id="chat-empty-title" className="mt-1 text-headline">
          What are you in the mood for?
        </h1>
        <ul aria-label="Suggestions" className="mt-6 flex flex-col items-start gap-2">
          {CHAT_SUGGESTIONS.map(({ icon: Icon, tone, message }) => (
            <li key={message}>
              <Button variant="suggestion" size="pill-icon" disabled={disabled} onClick={() => onSend(message)}>
                <IconTile tone={tone} size="sm">
                  <Icon />
                </IconTile>
                {message}
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
