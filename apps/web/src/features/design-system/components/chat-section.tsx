import { ArrowUpIcon } from '@phosphor-icons/react/dist/csr/ArrowUp'
import { MicrophoneIcon } from '@phosphor-icons/react/dist/csr/Microphone'
import { MopedIcon } from '@phosphor-icons/react/dist/csr/Moped'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { IconTile } from '@/components/ui/icon-tile'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { MessageBubble } from '@/components/ui/message-bubble'
import { Meter } from '@/components/ui/meter'
import { CHAT_SUGGESTIONS } from '@/features/sessions/empty/empty.constants'
import { Section, Specimen } from './section.tsx'

export function ChatSection() {
  return (
    <Section
      title="Chat"
      description="You get a tinted bubble on the right. Chowder speaks in plain text with no bubble, and the dish is the only bold. Chat text keeps proportional figures."
    >
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        <Specimen label="Messages">
          <div className="flex flex-col gap-3">
            <MessageBubble from="user">Something light. Under 6k.</MessageBubble>
            <MessageBubble from="agent">
              <strong>Grilled chicken jollof bowl</strong> from Ember &amp; Leaf. Smoky, light
              on oil, about 25 minutes away. Want me to place the order, or would you rather do it yourself?
            </MessageBubble>
          </div>
        </Specimen>
        <Specimen label='Composer: InputGroup size="lg", with the mic and send inside the field'>
          <form className="flex flex-col gap-3" onSubmit={(event) => event.preventDefault()}>
            <InputGroup size="lg">
              <InputGroupInput aria-label="Message" placeholder="Message Chowder" />
              <InputGroupAddon align="inline-end" className="gap-1 pr-0">
                <Button type="button" variant="ghost" size="icon" aria-label="Speak your message">
                  <MicrophoneIcon />
                </Button>
                <Button type="submit" variant="primary" size="icon" aria-label="Send">
                  <ArrowUpIcon weight="bold" />
                </Button>
              </InputGroupAddon>
            </InputGroup>
            <p className="text-small text-muted-foreground">Send is the composer’s primary action.</p>
          </form>
        </Specimen>
        <Specimen label='Starting pills: Button variant="suggestion" size="pill-icon", each icon in a 32px IconTile tone'>
          <div className="flex flex-col items-start gap-2">
            {CHAT_SUGGESTIONS.map(({ icon: Icon, tone, message }) => (
              <Button key={message} variant="suggestion" size="pill-icon">
                <IconTile tone={tone} size="sm">
                  <Icon />
                </IconTile>
                {message}
              </Button>
            ))}
          </div>
        </Specimen>
        <Specimen label='Status and progress: Badge variant="live" and the blue meter'>
          <div className="flex flex-col gap-4">
            <Badge variant="live">
              <MopedIcon aria-hidden="true" />
              Rider on the way
            </Badge>
            <Meter min={0} max={4} value={3} aria-label="Order progress" />
            <p className="text-small text-muted-foreground">
              The live progress bar is the one non-button place blue appears: it is the order moving.
            </p>
          </div>
        </Specimen>
      </div>
    </Section>
  )
}
