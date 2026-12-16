import { LEAVE_OUTS, USUAL_SPENDS, type UsualSpend } from '@chowder/contracts'
import { useId } from 'react'
import { ChoiceChips } from '@/components/ui/choice-chips'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { DIET_CHIPS } from '../tastes.constants'
import type { TastePickersProps } from '../tastes.types'
import { dietChipsFor, dietsFromChips } from '../tastes.utils'

const isUsualSpend = (value: string): value is UsualSpend => USUAL_SPENDS.some((spend) => spend.value === value)

// Diet, what to leave out and the usual spend, as onboarding and Preferences both ask them.
export function TastePickers({ value, onChange }: TastePickersProps) {
  const id = useId()

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby={`${id}-diet`} className="flex flex-col gap-2">
        <h2 id={`${id}-diet`} className="text-group-label">
          Diet
        </h2>
        <ChoiceChips
          aria-labelledby={`${id}-diet`}
          options={DIET_CHIPS}
          value={dietChipsFor(value.diets)}
          onChange={(chips) => onChange({ ...value, diets: dietsFromChips(value.diets, chips) })}
        />
      </section>
      <section aria-labelledby={`${id}-leave-out`} className="flex flex-col gap-2">
        <h2 id={`${id}-leave-out`} className="text-group-label">
          Leave out
        </h2>
        <ChoiceChips
          aria-labelledby={`${id}-leave-out`}
          options={LEAVE_OUTS}
          value={value.leaveOut}
          onChange={(leaveOut) => onChange({ ...value, leaveOut })}
        />
      </section>
      <section aria-labelledby={`${id}-spend`} className="flex flex-col gap-2">
        <h2 id={`${id}-spend`} className="text-group-label">
          Usual spend on a meal
        </h2>
        <SegmentedControl
          aria-labelledby={`${id}-spend`}
          value={value.usualSpend}
          onValueChange={(spend) => {
            if (isUsualSpend(spend)) onChange({ ...value, usualSpend: spend })
          }}
        >
          {USUAL_SPENDS.map((spend) => (
            <SegmentedControlItem key={spend.value} value={spend.value}>
              {spend.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </section>
    </div>
  )
}
