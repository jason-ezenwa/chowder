import { roles } from '../design-system.constants'
import { Section, Specimen } from './section.tsx'

export function TypeSection() {
  return (
    <Section
      title="Type · Geist"
      description="Geist only, sentence case everywhere, never caps. Each role sets size, line height and weight together."
    >
      <div className="flex flex-col gap-8">
        <div className="flex flex-col">
          {roles.map((item) => (
            <div
              key={item.role}
              className="grid grid-cols-1 items-baseline gap-2 border-t py-3.5 md:grid-cols-[13rem_1fr] md:gap-6"
            >
              <span className="flex flex-col">
                <span className="text-ui-strong">{item.name}</span>
                <span className="text-label text-muted-foreground">
                  {item.role} · {item.spec}
                </span>
                <span className="text-small text-muted-foreground">{item.use}</span>
              </span>
              <span className={`${item.role} min-w-0 wrap-anywhere`}>{item.sample}</span>
            </div>
          ))}
        </div>
        <Specimen label="Numbers: tabular in cards, lists, totals and times; proportional inside chat text">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="flex flex-col text-reading tabular-nums">
              <span className="flex justify-between gap-4"><span>Jollof bowl</span><span>₦4,200</span></span>
              <span className="flex justify-between gap-4"><span>Zobo</span><span>₦800</span></span>
              <span className="flex justify-between gap-4"><span>Delivery</span><span>₦900</span></span>
              <span className="flex justify-between gap-4"><span>Total</span><span>₦5,900</span></span>
            </div>
            <p className="text-reading proportional-nums">Something under ₦6,000, about 25 minutes away, for 11 of us.</p>
          </div>
          <p className="text-small text-muted-foreground">
            Cards and list rows set tabular figures for everything inside. Elsewhere add Tailwind’s tabular-nums.
          </p>
        </Specimen>
      </div>
    </Section>
  )
}
