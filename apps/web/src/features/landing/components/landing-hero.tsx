import { APP_CONFIG } from '@chowder/contracts'
import { Link } from 'react-router'
import { Mark } from '@/components/brand/mark'
import { Button } from '@/components/ui/button'
import { PATHS } from '@/lib/auth/auth.constants'
import type { LandingHeroProps } from '../landing.types'
import { DishOrbit } from './dish-orbit'
import { LandingCtas } from './landing-ctas'
import { RollingHeadline } from './rolling-headline'

// The blue first screen: the orbit of dishes, the headline, and the way in. Side by side on a wide screen.
export function LandingHero({ signedIn }: LandingHeroProps) {
  return (
    <div className="overflow-x-clip bg-brand text-brand-foreground">
      <div className="mx-auto flex min-h-svh max-w-6xl flex-col pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <header className="flex h-16 items-center justify-between pr-4 pl-6">
          <span className="flex items-center gap-2 text-wordmark">
            <Mark className="bg-brand-foreground text-brand" />
            {APP_CONFIG.name}
          </span>
          {signedIn ? null : (
            <Button asChild variant="ghost" size="touch" className="text-brand-foreground hover:bg-brand-foreground/10">
              <Link to={PATHS.signIn}>Sign in</Link>
            </Button>
          )}
        </header>
        {/* One centred column on a phone, held in the middle of the screen; headline left of the orbit when wide. */}
        <div className="flex flex-1 flex-col justify-center gap-8 py-4 lg:flex-row-reverse lg:items-center lg:justify-between lg:gap-16 lg:px-6 lg:py-0">
          <DishOrbit />
          <div className="flex flex-col gap-8 px-6 text-center lg:max-w-lg lg:gap-10 lg:px-0 lg:text-left">
            <RollingHeadline />
            <LandingCtas signedIn={signedIn} className="lg:w-80" />
          </div>
        </div>
      </div>
    </div>
  )
}
