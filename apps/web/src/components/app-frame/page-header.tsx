import { CaretLeftIcon } from '@phosphor-icons/react/dist/csr/CaretLeft'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { PageHeaderProps } from './app-frame.types'

// The top bar: an outline back button, the centred title and the actions on the right.
// Pinned, full width and opaque because iOS blurs the top of an installed app unless the bar there is all three.
export function PageHeader({ title, sub, badge, crumbs = [], actions, back, floating = false }: PageHeaderProps) {
  const backTo = back ?? crumbs.at(-1)?.to

  return (
    <header
      className={cn(
        'flex shrink-0 items-center gap-2 px-4 pt-3',
        floating
          ? 'pointer-events-none absolute inset-x-0 top-0 z-10 [&_a,&_button]:pointer-events-auto'
          : 'sticky top-0 z-10 bg-background',
      )}
    >
      <div className="flex min-h-11 min-w-fit flex-1 basis-0 items-center justify-start">
        {backTo ? (
          <Button asChild variant="secondary" size="icon-touch">
            <Link to={backTo} aria-label="Back">
              <CaretLeftIcon aria-hidden="true" />
            </Link>
          </Button>
        ) : null}
      </div>
      <div className={cn('flex min-w-0 items-center justify-center gap-2', floating && 'surface h-11 rounded-full px-4')}>
        <div className="flex min-w-0 flex-col items-center">
          <h1 className="max-w-full truncate text-bar-title">{title}</h1>
          {sub ? <p className="max-w-full truncate text-caption text-muted-foreground">{sub}</p> : null}
        </div>
        {badge ? <span className="hidden shrink-0 md:flex">{badge}</span> : null}
      </div>
      <div className="flex min-w-fit flex-1 basis-0 items-center justify-end">
        {actions ? (
          <div className={cn('flex items-center gap-1.5', floating && 'surface h-11 rounded-full px-1')}>{actions}</div>
        ) : null}
      </div>
    </header>
  )
}
