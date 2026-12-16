import { cn } from "@/lib/utils"

type ChoiceChipsProps<T extends string> = Omit<React.ComponentProps<"div">, "onChange"> & {
  options: ReadonlyArray<{ value: T; label: string }>
  value: T[]
  onChange: (value: T[]) => void
  invalid?: boolean
}

// Toggle chips for picking one or more options. Unselected are outlined; selected fill with the brand tint. No check.
function ChoiceChips<T extends string>({
  options,
  value,
  onChange,
  invalid,
  className,
  ...props
}: ChoiceChipsProps<T>) {
  function toggle(option: T) {
    onChange(value.includes(option) ? value.filter((item) => item !== option) : [...value, option])
  }

  return (
    <div
      role="group"
      data-slot="choice-chips"
      data-invalid={invalid || undefined}
      className={cn("group/choice-chips flex flex-wrap gap-2", className)}
      {...props}
    >
      {options.map((option) => {
        const selected = value.includes(option.value)
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(option.value)}
            className="inline-flex h-10 items-center rounded-xl border border-border px-4 text-tab text-foreground transition-colors hover:bg-border-soft group-data-invalid/choice-chips:ring-1 group-data-invalid/choice-chips:ring-destructive aria-pressed:border-brand-tint aria-pressed:bg-brand-tint aria-pressed:font-semibold aria-pressed:text-brand-ink"
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export { ChoiceChips }
