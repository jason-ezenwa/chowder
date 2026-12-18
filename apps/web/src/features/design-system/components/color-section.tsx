import { HouseIcon } from '@phosphor-icons/react/dist/csr/House'
import { IconTile } from '@/components/ui/icon-tile'
import { cn } from '@/lib/utils'
import { iconAccents, palette, semanticTokens } from '../design-system.constants'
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
        <Specimen label='Icon accents: IconTile tone, 32px in a pill (size="sm"), 36px beside a title, 40px in a timeline (size="lg"); outline for a step not reached'>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {iconAccents.map(({ tone, icon: Icon, value, role }) => (
              <div key={tone} className="flex items-start gap-3">
                <IconTile tone={tone}>
                  <Icon />
                </IconTile>
                <span className="flex flex-col">
                  <span className="text-ui-strong">{`accent-${tone}`}</span>
                  <span className="text-label text-muted-foreground">{value}</span>
                  <span className="text-small text-muted-foreground">{role}</span>
                </span>
              </div>
            ))}
            <div className="flex items-start gap-3">
              <IconTile outline>
                <HouseIcon />
              </IconTile>
              <span className="flex flex-col">
                <span className="text-ui-strong">outline</span>
                <span className="text-small text-muted-foreground">A step not reached yet</span>
              </span>
            </div>
          </div>
        </Specimen>
      </div>
    </Section>
  )
}
