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
        <div className="flex flex-1 flex-col pt-4 lg:flex-row-reverse lg:items-center lg:justify-between lg:gap-16 lg:px-6 lg:pt-0">
          <DishOrbit />
          <div className="mt-6 flex flex-1 flex-col px-6 lg:mt-0 lg:max-w-lg lg:flex-none lg:px-0">
            <RollingHeadline />
            <LandingCtas signedIn={signedIn} className="mt-auto pt-8 lg:mt-10 lg:w-80" />
          </div>
        </div>
      </div>
    </div>
  )
}
