import { APP_CONFIG } from '@chowder/contracts'
import { BatteryFullIcon } from '@phosphor-icons/react/dist/csr/BatteryFull'
import { WifiHighIcon } from '@phosphor-icons/react/dist/csr/WifiHigh'
import { MessageBubble } from '@/components/ui/message-bubble'
import { cn } from '@/lib/utils'
import { LUNCHES, WHICH_ONE } from '../landing.constants'
import type { Lunch } from '../landing.types'
import { PicksList } from './landing-demos'

// The app on a phone, playing the chats. A picture, not controls. The whole phone is zoomed to fit, smaller on short
// windows so your reply shows, and runs to the bottom of the hero, which cuts it off.
export function HeroPhone() {
  return (
    <div
      role="img"
      aria-label="A chat where Chowder offers three lunches and you choose one"
      className="relative flex w-full max-w-110 flex-col rounded-t-[52px] bg-card text-left shadow-[0_12px_40px_rgb(20_38_59/0.1)] [zoom:0.84] max-[374px]:[zoom:0.78] sm:max-w-97.5 lg:[zoom:0.95] lg:[@media(680px<=height<780px)]:[zoom:0.8] lg:[@media(height<680px)]:[zoom:0.7]"
    >
      <div className="flex h-11 items-end justify-between pr-7 pl-10 text-tile">
        9:41
        <span className="flex items-center gap-1 [&_svg]:size-5">
          <SignalBars />
          <WifiHighIcon weight="bold" />
          <BatteryFullIcon weight="fill" />
        </span>
      </div>
      <div className="pt-2 pb-1 text-center text-bar-title">{APP_CONFIG.name}</div>
      <div className="grid px-4 pt-1 pb-6">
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

// The chats share one grid cell and take turns. Without motion only the first shows.
function LunchChat({ lunch: { ask, picks, choice, turn } }: { lunch: Lunch }) {
  return (
    <div
      className={cn(
        'col-start-1 row-start-1 flex min-w-0 flex-col gap-3 not-first:motion-reduce:invisible',
        turn
      )}
    >
      <MessageBubble from="user" className="max-w-none origin-bottom-right motion-safe:animate-lunch-ask">
        {ask}
      </MessageBubble>
      <div className="motion-safe:animate-lunch-picks">
        <PicksList picks={picks} />
      </div>
      <MessageBubble className="motion-safe:animate-lunch-question">{WHICH_ONE}</MessageBubble>
      <MessageBubble from="user" className="max-w-none origin-bottom-right motion-safe:animate-lunch-choice">
        {choice}
      </MessageBubble>
    </div>
  )
}
