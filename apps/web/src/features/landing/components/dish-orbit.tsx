import { BowlFoodIcon } from '@phosphor-icons/react/dist/csr/BowlFood'
import { cn } from '@/lib/utils'
import { DISHES, ORBIT } from '../landing.constants'

// Plates of food circling the logo on a 112px ring (132px on a wide screen). The ring turns and each plate counter-turns, so the food
// stays level.
export function DishOrbit() {
  return (
    <div aria-hidden="true" className="relative mx-auto size-[304px] lg:size-[356px] shrink-0 max-[360px]:scale-90">
      <div className="absolute inset-[40px] lg:inset-[46px] rounded-full border border-dashed border-primary/25" />
      <div className="absolute top-1/2 left-1/2 size-36 -translate-1/2">
        <div className="size-full rounded-full bg-card motion-safe:animate-glow" />
      </div>
      <div className="absolute top-1/2 left-1/2 flex size-24 -translate-1/2 items-center justify-center rounded-[30px] bg-brand text-brand-foreground">
        <BowlFoodIcon weight="fill" className="size-12" />
      </div>
      <div className="absolute inset-[40px] lg:inset-[46px] motion-safe:animate-orbit">
        {ORBIT.map(({ dish, turn, upright }) => (
          <div key={dish} className={cn('absolute inset-0', turn)}>
            <div className={cn('absolute top-0 left-1/2 size-[80px] lg:size-[92px] -translate-1/2', upright)}>
              <img
                src={DISHES[dish].photo}
                alt=""
                width={92}
                height={92}
                className="size-full rounded-full border-3 border-card object-cover shadow-[0_8px_20px_rgb(20_38_59/0.12)] motion-safe:animate-orbit-counter"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
