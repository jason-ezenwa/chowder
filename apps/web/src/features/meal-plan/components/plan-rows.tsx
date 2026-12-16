import type { MealPlanEntry } from '@chowder/contracts'
import { List, ListRow, ListRowContent, ListRowDescription, ListRowTitle, ListRowValue } from '@/components/ui/list'
import { formatKobo } from '@/lib/format-kobo'
import { DAY_LABELS } from '../meal-plan.constants'

// One plain row a day: the day, the dish and its restaurant, then the price. No photos here.
export function PlanRows({ days }: { days: MealPlanEntry[] }) {
  return (
    <List role="list" aria-label="Lunches">
      {days.map(({ day, meal }) => (
        <ListRow key={day} role="listitem" className="gap-4">
          <span className="w-9 shrink-0 text-small-strong text-muted-foreground">{DAY_LABELS[day]}</span>
          <ListRowContent>
            <ListRowTitle>{meal.title}</ListRowTitle>
            <ListRowDescription>{meal.restaurant}</ListRowDescription>
          </ListRowContent>
          <ListRowValue variant="figure">{formatKobo(meal.price)}</ListRowValue>
        </ListRow>
      ))}
    </List>
  )
}
