import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { ChatView } from '@/features/sessions/components/chat-view'
import { useStoredChat } from '@/features/sessions/hooks/use-stored-chat'

// The Chat tab: the user's one chat.
export function HomePage() {
  const { data: stored, isError, refetch, isFetchedAfterMount } = useStoredChat()

  if (stored) return <ChatView stored={stored} fresh={isFetchedAfterMount} />

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      {isError ? (
        <>
          <p className="text-ui text-muted-foreground">We couldn't load your chat.</p>
          <Button onClick={() => void refetch()}>Try again</Button>
        </>
      ) : (
        <Spinner />
      )}
    </div>
  )
}
