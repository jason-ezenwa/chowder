import { BowlSteamIcon } from '@phosphor-icons/react/dist/csr/BowlSteam'
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check'
import { HouseIcon } from '@phosphor-icons/react/dist/csr/House'
import { MopedIcon } from '@phosphor-icons/react/dist/csr/Moped'
import { IconTile, type IconTone } from '@/components/ui/icon-tile'
import { cn } from '@/lib/utils'
import type { OrderTimelineProps } from '../orders.types'

// The order's steps down the page, on grey icons. The current step takes its own colour: the bowl and the bike
// orange while cooking and on the way, the house green once delivered. A step not reached yet is an outline.
export function OrderTimeline({ step: reached, restaurant }: OrderTimelineProps) {
  const steps = [
    { title: 'Order confirmed', icon: CheckIcon, current: 'neutral' },
    { title: `${restaurant} is cooking`, icon: BowlSteamIcon, current: 'orange' },
    { title: 'Rider on the way', icon: MopedIcon, current: 'orange' },
    { title: 'Delivered', icon: HouseIcon, current: 'green' },
  ] satisfies { title: string; icon: typeof CheckIcon; current: IconTone }[]
  const toneOf = (index: number): IconTone => (index === reached ? steps[index].current : 'neutral')

  return (
    <ol aria-label="Progress" className="surface flex flex-col rounded-2xl px-5 py-4">
      {steps.map(({ title, icon: Icon }, index) => (
        <li
          key={title}
          aria-current={index === reached ? 'step' : undefined}
          data-tone={index <= reached ? toneOf(index) : undefined}
          className="relative flex items-center gap-3 not-last:pb-4 not-last:before:absolute not-last:before:top-9 not-last:before:bottom-0 not-last:before:left-[17.5px] not-last:before:w-px not-last:before:bg-border"
        >
          <IconTile tone={toneOf(index)} outline={index > reached}>
            <Icon />
          </IconTile>
          <span
            className={cn(
              'text-reading',
              index === reached ? 'text-reading-strong text-foreground' : index < reached ? 'text-foreground' : 'text-muted-foreground'
            )}
          >
            {title}
          </span>
        </li>
      ))}
    </ol>
  )
}
