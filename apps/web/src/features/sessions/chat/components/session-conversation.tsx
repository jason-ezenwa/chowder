import type { UIMessage } from 'ai'
import { AgentMessage, AgentTurn, MessageMarkdown, UserMessage } from '@/components/session/message'
import { OutputCardList } from '@/components/session/output-card'
import { SessionThread, SessionThreadFollow } from '@/components/session/session-chat'
import { Button } from '@/components/ui/button'
import { Callout, CalloutActions, CalloutContent, CalloutTitle } from '@/components/ui/callout'
import { answeredTexts, messageBlocks, messageText, replyIsThinking } from '../../session-parts'
import { CHAT_ERRORS, RETRYABLE_CHAT_ERRORS } from '../chat.constants'
import type { ChatErrorCode, DocumentCardProps } from '../chat.types'
import { DocumentCard } from '../../documents/components/document-card'
import { AgentSteps, AgentThinking } from './agent-steps'
import { ChowdeckConnectCard } from './chowdeck-connect-card'
import { MealPlanSaved } from './meal-plan-saved'
import { RecommendationCard } from './recommendation-card'

// Blocks in the order written: steps, the cards they left, then text. While the agent thinks with nothing
// else moving, a thinking line shows where its next words will land. `answering`: the message it answers.
function AgentReply({
  message,
  live,
  answering,
  activeDocumentId,
  onOpenDocument,
}: DocumentCardProps & { message: UIMessage; live: boolean; answering: string | undefined }) {
  return (
    <AgentTurn>
      {messageBlocks(message, live).map((block) => {
        if (block.kind === 'steps') return <AgentSteps key={block.key} steps={block.steps} />
        if (block.kind === 'recommendation') return <RecommendationCard key={block.key} meals={block.meals} />
        if (block.kind === 'chowdeck-connect') return <ChowdeckConnectCard key={block.key} reason={block.reason} answering={answering} />
        if (block.kind === 'meal-plan-saved') return <MealPlanSaved key={block.key} plan={block.plan} />

        if (block.kind === 'documents') {
          return (
            <OutputCardList key={block.key}>
              {block.documents.map((document) => (
                <DocumentCard
                  key={document.id}
                  document={document}
                  active={document.id === activeDocumentId}
                  onOpen={() => onOpenDocument(document)}
                />
              ))}
            </OutputCardList>
          )
        }

        return (
          <AgentMessage key={block.key}>
            <MessageMarkdown>{block.text}</MessageMarkdown>
          </AgentMessage>
        )
      })}
      {replyIsThinking(message, live) ? <AgentThinking /> : null}
    </AgentTurn>
  )
}

// A turn that failed, was stopped or went unanswered, with a Retry where one helps.
export function TurnError({ error, onRetry }: { error: ChatErrorCode; onRetry: () => void }) {
  return (
    <Callout tone={error === 'stopped' || error === 'unanswered' ? 'review' : 'danger'}>
      <CalloutContent>
        <CalloutTitle>{CHAT_ERRORS[error]}</CalloutTitle>
      </CalloutContent>
      {RETRYABLE_CHAT_ERRORS.has(error) ? (
        <CalloutActions>
          <Button size="sm" onClick={onRetry}>
            Retry
          </Button>
        </CalloutActions>
      ) : null}
    </Callout>
  )
}

// The conversation. Each reply shows its tool steps, its text and a card for every document it saved.
// Sending a message takes the reader back to the bottom; older messages loaded above keep the reader's place.
export function SessionConversation({
  messages,
  working,
  error,
  activeDocumentId,
  onOpenDocument,
  onRetry,
}: DocumentCardProps & {
  messages: UIMessage[]
  // A reply is on its way, here or from a turn started elsewhere.
  working: boolean
  error: ChatErrorCode | null
  onRetry: () => void
}) {
  const waitingForReply = working && messages.at(-1)?.role !== 'assistant'
  // Changes when the reader sends, never when older messages load above.
  const lastSent = messages.findLast((message) => message.role === 'user')?.id
  const answered = answeredTexts(messages)

  return (
    <SessionThread topKey={messages[0]?.id}>
      {messages.map((message, index) =>
        message.role === 'user' ? (
          <UserMessage key={message.id}>{messageText(message)}</UserMessage>
        ) : (
          <AgentReply
            key={message.id}
            message={message}
            live={working && index === messages.length - 1}
            answering={answered[index]}
            activeDocumentId={activeDocumentId}
            onOpenDocument={onOpenDocument}
          />
        ),
      )}
      {waitingForReply ? <AgentThinking /> : null}
      {error ? <TurnError error={error} onRetry={onRetry} /> : null}
      <SessionThreadFollow resetKey={lastSent} />
    </SessionThread>
  )
}
