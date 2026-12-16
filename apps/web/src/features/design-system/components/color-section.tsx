import { cn } from '@/lib/utils'
import { palette, semanticTokens } from '../design-system.constants'
import { Section, Specimen } from './section.tsx'

export function ColorSection() {
  return (
    <Section
      title="Colour"
      description="Blue only on primary actions, selections and the logo. Everything else is neutral. Components and screens use the semantic tokens, never the palette."
    >
      <div className="flex flex-col gap-8">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11">
          {palette.map((step) => (
            <div key={step.name} className="flex flex-col gap-2">
              <span className={cn('h-18 rounded-xl', step.swatch)} />
              <span className="text-ui-strong">{step.name}</span>
              <span className="text-label text-muted-foreground">{step.value}</span>
              <span className="text-small text-muted-foreground">{step.role}</span>
            </div>
          ))}
        </div>
        <Specimen label="Semantic tokens">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {semanticTokens.map((token) => (
              <div key={token.name} className={cn('flex h-16 items-end rounded-lg p-3 text-label', token.swatch)}>
                {token.name}
              </div>
            ))}
          </div>
        </Specimen>
      </div>
    </Section>
  )
}
