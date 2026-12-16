import type { ChowdeckConnectReason } from '@chowder/contracts'
import { useId } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { ChowdeckMark } from '@/features/chowdeck/components/chowdeck-mark'
import { connectPath, rememberChatPrefill } from '@/features/chowdeck/chowdeck.utils'
import { PATHS } from '@/lib/auth/auth.constants'
import { CHOWDECK_CONNECT_CARD, CHOWDECK_NAME } from '../chat.constants'

// "Chowdeck" in its own colour, wherever the title names it. Splitting on a capture group puts
// the matches at the odd indexes.
function ChowdeckTitle({ title }: { title: string }) {
  return title.split(CHOWDECK_NAME).map((piece, index) =>
    index % 2 === 1 ? (
      <span key={index} className="text-chowdeck">
        {piece}
      </span>
    ) : (
      piece
    ),
  )
}

// Asks the user to connect Chowdeck, or sign in again. The flow comes back to the chat with
// `answering`, the message this card answered, in the composer to send again.
export function ChowdeckConnectCard({ reason, answering }: { reason: ChowdeckConnectReason; answering: string | undefined }) {
  const titleId = useId()
  const { title, line, button } = CHOWDECK_CONNECT_CARD[reason]

  return (
    <section aria-labelledby={titleId} className="surface flex flex-col gap-4 rounded-2xl p-5 md:max-w-110">
      <div className="flex items-start gap-3">
        <ChowdeckMark size="sm" />
        <div className="flex flex-col gap-0.5">
          <h3 id={titleId} className="text-reading-strong">
            <ChowdeckTitle title={title} />
          </h3>
          <p className="text-ui text-muted-foreground">{line}</p>
        </div>
      </div>
      <Button asChild variant="primary">
        <Link to={connectPath(PATHS.home)} onClick={() => rememberChatPrefill(answering)}>
          {button}
        </Link>
      </Button>
    </section>
  )
}
