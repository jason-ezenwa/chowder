import type { LandingSectionProps } from '../landing.types'

// One thing Chowder does: its heading over a pale panel that shows it.
export function LandingSection({ title, mascot, children }: LandingSectionProps) {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-hero-section">{title}</h2>
      <div className="relative rounded-2xl bg-accent-blue-tint/50 p-5">
        {mascot && <div className="absolute -top-4 -right-2">{mascot}</div>}
        {children}
      </div>
    </section>
  )
}
