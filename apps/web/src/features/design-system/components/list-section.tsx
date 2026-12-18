import { BowlFoodIcon } from '@phosphor-icons/react/dist/csr/BowlFood'
import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  List,
  ListRow,
  ListRowCaret,
  ListRowContent,
  ListRowDescription,
  ListRowIcon,
  ListRowTitle,
  ListRowValue,
} from '@/components/ui/list'
import { WELCOME_POINTS } from '@/features/landing/landing.constants'
import { dishRows, profileRows, settingRows } from '../design-system.constants'
import { Section, Specimen } from './section.tsx'

export function ListSection() {
  return (
    <Section
      title="List rows"
      description="Rows sit in a surface card split by hairlines: a 40px icon tile on the fill (or an accent tone), a 16 / 500 title, a 14px detail in soft ink and a caret. Figures are tabular."
    >
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
        <Specimen label="Profile: a header, then grouped rows that link">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4 px-2">
              <Avatar size="xl">
                <AvatarFallback>TA</AvatarFallback>
              </Avatar>
              <span className="flex flex-col">
                <span className="text-doc-title">Tolu Adeyemi</span>
                <span className="text-ui text-muted-foreground">Lagos · Weekday lunches</span>
              </span>
            </div>
            <List>
              {profileRows.map(({ title, description, icon: Icon, ...row }) => (
                <ListRow key={title} asChild>
                  <a href="#list-rows">
                    <ListRowIcon tone={'tone' in row ? row.tone : undefined}>
                      <Icon />
                    </ListRowIcon>
                    <ListRowContent>
                      <ListRowTitle>{title}</ListRowTitle>
                      <ListRowDescription>{description}</ListRowDescription>
                    </ListRowContent>
                    <ListRowCaret />
                  </a>
                </ListRow>
              ))}
            </List>
          </div>
        </Specimen>
        <Specimen label="Settings: a title and a trailing value">
          <div className="flex flex-col gap-4">
            <List>
              {settingRows.map((row) => (
                <ListRow key={row.title} asChild>
                  <button type="button" className="text-left">
                    <ListRowContent>
                      <ListRowTitle className="text-reading">{row.title}</ListRowTitle>
                    </ListRowContent>
                    <ListRowValue>
                      {row.value}
                      <CaretRightIcon aria-hidden="true" />
                    </ListRowValue>
                  </button>
                </ListRow>
              ))}
            </List>
            <p className="px-2 text-caption text-muted-foreground">
              Chowder always asks you to confirm before it orders. That can’t be turned off.
            </p>
          </div>
        </Specimen>
        <Specimen label="Points: the bare icon in brand blue, as on the welcome">
          <List>
            {WELCOME_POINTS.map(({ label, icon: Icon }) => (
              <ListRow key={label}>
                <ListRowIcon variant="brand">
                  <Icon weight="fill" />
                </ListRowIcon>
                <ListRowContent>
                  <ListRowTitle className="text-reading">{label}</ListRowTitle>
                </ListRowContent>
              </ListRow>
            ))}
          </List>
        </Specimen>
        <Specimen label='Dishes: a 56px thumb, or the bowl on tone="orange" when there is no photo, and the price in full ink'>
          <List>
            {dishRows.map((row) => (
              <ListRow key={row.title}>
                <ListRowIcon variant="thumb" tone="orange">
                  <BowlFoodIcon />
                </ListRowIcon>
                <ListRowContent>
                  <ListRowTitle>{row.title}</ListRowTitle>
                  <ListRowDescription>{row.restaurant}</ListRowDescription>
                </ListRowContent>
                <ListRowValue variant="figure">{row.price}</ListRowValue>
              </ListRow>
            ))}
          </List>
        </Specimen>
      </div>
    </Section>
  )
}
