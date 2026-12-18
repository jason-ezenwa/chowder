import { useMistChrome } from '@/features/landing/hooks/use-mist-chrome'
import { GetStarted } from './get-started'
import { AskChips, ConfirmPreview, ConnectPreview, PicksList, TrackPreview, WeekFan } from './landing-demos'
import { LandingFooter } from './landing-footer'
import { LandingHero } from './landing-hero'
import { LandingSection } from './landing-section'

// The hero, what Chowder does from asking to delivery, then the way in again.
export function Landing() {
  useMistChrome()

  return (
    <div className="bg-card text-foreground">
      <LandingHero />
      <main className="mx-auto flex max-w-xl flex-col gap-16 px-6 pt-14 pb-16">
        <LandingSection title="Ask for anything.">
          <AskChips />
        </LandingSection>
        <LandingSection title="Get a few good picks.">
          <PicksList />
        </LandingSection>
        <LandingSection title="Or plan the whole week.">
          <WeekFan />
        </LandingSection>
        <LandingSection title="Nothing is ordered until you confirm.">
          <ConfirmPreview />
        </LandingSection>
        <LandingSection title="Track it to your door.">
          <TrackPreview />
        </LandingSection>
        <LandingSection title="Connect Chowdeck and you’re good to go.">
          <ConnectPreview />
        </LandingSection>
      </main>
      <section className="bg-mist px-6 pt-16 pb-12 text-center">
        <div className="mx-auto flex max-w-xl flex-col gap-8">
          <h2 className="text-hero">Stop thinking about what to eat.</h2>
          <GetStarted />
        </div>
      </section>
      <LandingFooter />
    </div>
  )
}
