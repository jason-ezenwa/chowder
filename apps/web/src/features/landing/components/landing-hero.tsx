import { APP_CONFIG } from '@chowder/contracts'
import { Link } from 'react-router'
import { Mark } from '@/components/brand/mark'
import { Button } from '@/components/ui/button'
import { InstallAppButton } from '@/features/install-app/components/install-app-button'
import { PATHS } from '@/lib/auth/auth.constants'
import { GetStarted } from './get-started'
import { HeroPhone } from './hero-phone'
import { HeroPlate } from './hero-plate'
import { RollingHeadline } from './rolling-headline'

// The first screen: the headline, the way in, and the app on a phone answering "what's for lunch?".
// Wide screens add the dish beside the phone. Narrow ones run past the screen, which Safari's toolbar floats over.
export function LandingHero() {
  return (
    <div className="overflow-clip bg-mist text-foreground">
      <div className="mx-auto flex min-h-[calc(100lvh+4rem)] max-w-6xl flex-col lg:min-h-svh">
        <header className="flex h-16 shrink-0 items-center justify-between pr-4 pl-6">
          <span className="flex items-center gap-2 text-wordmark">
            <Mark />
            {APP_CONFIG.name}
          </span>
          <Button asChild variant="ghost" size="touch">
            <Link to={PATHS.signIn}>Sign in</Link>
          </Button>
        </header>
        <div className="flex flex-col items-center gap-6 px-6 pt-2 text-center lg:pt-4">
          <RollingHeadline />
          <div className="grid w-full max-w-96 grid-cols-2 gap-3">
            <GetStarted className="only:col-span-2" />
            <InstallAppButton />
          </div>
        </div>
        <div className="relative mx-auto flex w-full max-w-228 flex-1 justify-center px-6 pt-8 lg:justify-start lg:px-0 lg:pt-7">
          <HeroPlate className="absolute top-22 right-0" />
          <HeroPhone />
        </div>
      </div>
    </div>
  )
}
