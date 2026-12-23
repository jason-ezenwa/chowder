import { APP_CONFIG } from '@chowder/contracts'
import { BatteryFullIcon } from '@phosphor-icons/react/dist/csr/BatteryFull'
import { WifiHighIcon } from '@phosphor-icons/react/dist/csr/WifiHigh'
import { MessageBubble } from '@/components/ui/message-bubble'
import { cn } from '@/lib/utils'
import { LUNCHES, WHICH_ONE } from '../landing.constants'
import type { Lunch } from '../landing.types'
import { PicksList } from './landing-demos'

// The app on a phone, playing the chats. A picture, not controls. It runs to the bottom of the hero, which cuts it off.
export function HeroPhone() {
  return (
    <div
      role="img"
      aria-label="A chat where Chowder offers three lunches and you choose one"
      className="relative flex w-full max-w-120 flex-col rounded-t-[52px] bg-card text-left shadow-[0_12px_40px_rgb(20_38_59/0.1)] zoom-hero-phone sm:max-w-97.5"
    >
      <div className="flex h-11 items-end justify-between pr-7 pl-10 text-tile">
        9:41
        <span className="flex items-center gap-1 [&_svg]:size-5">
          <SignalBars />
          <WifiHighIcon weight="bold" />
          <BatteryFullIcon weight="fill" />
        </span>
      </div>
      <div className="pt-3 pb-2 text-center text-bar-title">{APP_CONFIG.name}</div>
      <div className="grid px-4 pt-3 pb-8">
        {LUNCHES.map((lunch) => (
          <LunchChat key={lunch.word} lunch={lunch} />
        ))}
      </div>
    </div>
  )
}

function SignalBars() {
  return (
    <span className="flex items-end gap-0.5 *:w-[3px] *:rounded-full *:bg-foreground">
      <span className="h-1" />
      <span className="h-1.5" />
      <span className="h-2" />
      <span className="h-2.5" />
    </span>
  )
}

// The chats share one grid cell and take turns. The picks and the question sit closer, as one reply.
// The last one stays, and is all that shows without motion.
function LunchChat({ lunch: { ask, picks, choice, turn } }: { lunch: Lunch }) {
  return (
    <div
      className={cn(
        'col-start-1 row-start-1 flex min-w-0 flex-col gap-6 not-last:motion-reduce:invisible not-last:motion-safe:animate-lunch-leave',
        turn
      )}
    >
      <MessageBubble from="user" className="max-w-none origin-bottom-right motion-safe:animate-lunch-ask">
        {ask}
      </MessageBubble>
      <div className="flex flex-col gap-3">
        <div className="motion-safe:animate-lunch-picks">
          <PicksList picks={picks} />
        </div>
        <MessageBubble className="motion-safe:animate-lunch-question">{WHICH_ONE}</MessageBubble>
      </div>
      <MessageBubble from="user" className="max-w-none origin-bottom-right motion-safe:animate-lunch-choice">
        {choice}
      </MessageBubble>
    </div>
  )
}
