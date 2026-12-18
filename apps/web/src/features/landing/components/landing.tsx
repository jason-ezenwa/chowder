import { useSignedIn } from '../hooks/use-signed-in'
import { LandingCtas } from './landing-ctas'
import { AskChips, ConfirmPreview, ConnectPreview, PicksList, TrackPreview, WeekFan } from './landing-demos'
import { LandingFooter } from './landing-footer'
import { LandingHero } from './landing-hero'
import { LandingSection } from './landing-section'

// The blue hero, what Chowder does from asking to delivery, then the way in again.
export function Landing() {
  const signedIn = useSignedIn()

  return (
    <div className="bg-card text-foreground">
      <LandingHero signedIn={signedIn} />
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
      <section className="bg-brand px-6 pt-16 pb-12 text-brand-foreground">
        <div className="mx-auto flex max-w-xl flex-col gap-8">
          <h2 className="text-hero">Stop thinking about what to eat.</h2>
          <LandingCtas signedIn={signedIn} />
        </div>
      </section>
      <LandingFooter />
    </div>
  )
}
