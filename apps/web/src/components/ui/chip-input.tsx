import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { XIcon } from "@phosphor-icons/react/dist/csr/X"
import { cn } from "@/lib/utils"

type ChipInputProps = Omit<React.ComponentProps<"input">, "value" | "onChange" | "onKeyDown" | "max"> & {
  value: string[]
  onChange: (value: string[]) => void
  max?: number
}

// Type a value and press Enter to add it as a removable chip. The input hides once max is reached.
function ChipInput({ value, onChange, max, className, onBlur, ...props }: ChipInputProps) {
  const [draft, setDraft] = useState("")
  const containerRef = useRef<HTMLDivElement>(null)
  const refocusRef = useRef(false)
  const full = max !== undefined && value.length >= max

  // Adding the last chip removes the focused input, so keep focus on the last chip's remove button.
  useEffect(() => {
    if (!refocusRef.current) return
    refocusRef.current = false
    containerRef.current?.querySelector<HTMLButtonElement>("[data-slot=chip]:last-of-type button")?.focus()
  }, [value])

  function commit() {
    const next = draft.trim()
    setDraft("")
    if (!next || full || value.includes(next)) return
    refocusRef.current = max !== undefined && value.length + 1 >= max
    onChange([...value, next])
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      // Enter adds a chip; it never submits the surrounding form.
      event.preventDefault()
      commit()
    } else if (event.key === "Backspace" && draft === "" && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div
      ref={containerRef}
      data-slot="chip-input"
      className={cn(
        "surface flex min-h-field w-full flex-wrap items-center gap-1.5 rounded-field px-2 py-1.5 transition-colors has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-3 has-[[aria-invalid=true]]:ring-destructive-tint",
        className
      )}
    >
      {value.map((chip) => (
        <span
          key={chip}
          data-slot="chip"
          className="inline-flex h-9 items-center gap-0.5 rounded-xl bg-quiet pr-1 pl-3.5 text-tab text-foreground"
        >
          {chip}
          <button
            type="button"
            aria-label={`Remove ${chip}`}
            onClick={() => onChange(value.filter((item) => item !== chip))}
            className="flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <XIcon className="size-3.5" aria-hidden="true" />
          </button>
        </span>
      ))}
      {full ? null : (
        <input
          {...props}
          data-slot="chip-input-control"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={(event) => {
            commit()
            onBlur?.(event)
          }}
          className="min-w-30 flex-1 bg-transparent px-2 py-1 text-field text-foreground outline-none placeholder:text-muted-foreground"
        />
      )}
    </div>
  )
}

export { ChipInput }
