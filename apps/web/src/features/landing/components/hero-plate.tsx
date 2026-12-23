import { cn } from '@/lib/utils'
import { LUNCHES } from '../landing.constants'

// Phones get this in place of a plate they'd never see.
const NO_PHOTO = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='

// The chosen dish, beside the phone on a wide screen. Each plate comes up over the last one as you choose it.
// Narrow screens shrink it to nothing rather than hide it, so it stays in step with the chat if the window widens.
export function HeroPlate({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('isolate size-0 overflow-clip lg:size-162 lg:overflow-visible', className)}>
      {LUNCHES.map(({ word, plate, turn }) => (
        <picture
          key={word}
          className={cn('absolute inset-0 not-last:motion-reduce:hidden not-last:motion-safe:animate-lunch-covered', turn)}
        >
          <source media="(width >= 64rem)" srcSet={plate} />
          <img
            src={NO_PHOTO}
            alt=""
            width={650}
            height={650}
            className="size-full rounded-full shadow-[0_0_60px_rgb(20_38_59/0.2)] motion-safe:animate-lunch-plate"
          />
        </picture>
      ))}
    </div>
  )
}
