import { MopedIcon } from '@phosphor-icons/react/dist/csr/Moped'
import { StorefrontIcon } from '@phosphor-icons/react/dist/csr/Storefront'
import { Mark } from '@/components/brand/mark'
import { buttonVariants } from '@/components/ui/button'
import { IconTile } from '@/components/ui/icon-tile'
import { List, ListRow, ListRowContent, ListRowDescription, ListRowIcon, ListRowTitle, ListRowValue } from '@/components/ui/list'
import { ChowdeckMark } from '@/features/chowdeck/components/chowdeck-mark'
import { cn } from '@/lib/utils'
import { ASKS, CONFIRM_DISH, CONFIRM_LINES, CONFIRM_TOTAL, DISHES, PICKS, WEEK } from '../landing.constants'

// The panels under each heading are pictures of the app, not controls. This one: things you can ask.
export function AskChips() {
  return (
    <ul className="flex flex-wrap gap-2">
      {ASKS.map(({ label, icon: Icon, tone }) => (
        <li
          key={label}
          className="surface flex h-12 items-center gap-2.5 rounded-full pr-5 pl-2 text-reading even:[animation-delay:-1.6s] nth-[3n]:[animation-delay:-3.1s] motion-safe:animate-float"
        >
          <IconTile size="sm" tone={tone}>
            <Icon />
          </IconTile>
          {label}
        </li>
      ))}
    </ul>
  )
}

export function PicksList() {
  return (
    <List>
      {PICKS.map((key) => {
        const dish = DISHES[key]

        return (
          <ListRow key={key}>
            <ListRowIcon variant="thumb">
              <img src={dish.photo} alt="" width={56} height={56} loading="lazy" />
            </ListRowIcon>
            <ListRowContent>
              <ListRowTitle>{dish.name}</ListRowTitle>
              <ListRowDescription>{dish.restaurant}</ListRowDescription>
            </ListRowContent>
            <ListRowValue variant="figure">{dish.price}</ListRowValue>
          </ListRow>
        )
      })}
    </List>
  )
}

// Five cards stacked on Wednesday, fanning out to show the week.
export function WeekFan() {
  return (
    <ol className="relative mx-auto h-62 w-34">
      {WEEK.map(({ day, dish, fan }) => (
        <li
          key={day}
          className={cn(
            'surface absolute inset-x-0 top-2 flex h-53 origin-[50%_130%] flex-col gap-2 rounded-xl p-2 shadow-[0_6px_20px_rgb(20_38_59/0.08)] motion-safe:animate-fan',
            fan
          )}
        >
          <img src={DISHES[dish].photo} alt="" width={120} height={116} loading="lazy" className="h-29 w-full rounded-lg object-cover" />
          <div className="px-1">
            <div className="text-small-strong text-muted-foreground">{day}</div>
            <div className="text-small-strong">{DISHES[dish].name}</div>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function ConfirmPreview() {
  return (
    <div className="surface flex flex-col gap-3 rounded-2xl p-3 tabular-nums">
      <img src={CONFIRM_DISH.photo} alt="" width={600} height={300} loading="lazy" className="h-37 w-full rounded-lg object-cover" />
      <div className="flex flex-col gap-2 px-1">
        <div className="text-doc-title">{CONFIRM_DISH.name}</div>
        <div className="flex items-center gap-2 text-reading">
          <IconTile tone="violet" className="size-6 [&_svg]:size-3.5">
            <StorefrontIcon weight="fill" />
          </IconTile>
          {CONFIRM_DISH.restaurant}
        </div>
        <dl className="mt-1 flex flex-col gap-1">
          {CONFIRM_LINES.map(({ label, value }) => (
            <div key={label} className="flex justify-between text-reading">
              <dt className="text-muted-foreground">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          <div className="mt-1 flex justify-between border-t pt-3 text-reading-strong">
            <dt>Total</dt>
            <dd>{CONFIRM_TOTAL}</dd>
          </div>
        </dl>
      </div>
      <div aria-hidden="true" className={buttonVariants({ variant: 'primary', className: 'w-full motion-safe:animate-press' })}>
        Confirm
      </div>
    </div>
  )
}

export function TrackPreview() {
  return (
    <div className="surface flex flex-col gap-4 rounded-2xl p-4 tabular-nums">
      <div className="flex items-center gap-3">
        <IconTile size="lg" tone="orange" className="size-11">
          <MopedIcon weight="fill" />
        </IconTile>
        <div className="flex-1">
          <div className="text-reading-strong">On the way</div>
          <div className="text-caption text-muted-foreground">Arriving 12:40</div>
        </div>
        <div className="text-title">9 min</div>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-accent-blue-tint">
        <div className="h-full w-[72%] rounded-full bg-primary motion-safe:animate-fill" />
      </div>
    </div>
  )
}

export function ConnectPreview() {
  return (
    <div className="flex items-center justify-center gap-4 py-4">
      <Mark size="lg" className="size-18 rounded-[22px] [&>svg]:size-9" />
      <div aria-hidden="true" className="h-0.5 w-18 bg-[linear-gradient(90deg,var(--muted-foreground)_50%,transparent_50%)] bg-size-[8px_2px]" />
      <ChowdeckMark size="lg" className="size-18 text-headline" />
      <span className="sr-only">Chowder connects to Chowdeck</span>
    </div>
  )
}
