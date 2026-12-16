import type { AuthPanelProps } from './auth-card.types'

// A message on the signed-out screen, with its actions at the bottom.
export function AuthPanel({ title, description, children, actions }: AuthPanelProps) {
  return (
    <section aria-labelledby="auth-panel-title" className="flex flex-1 flex-col">
      <div className="flex flex-col gap-2">
        <h1 id="auth-panel-title" className="text-title">
          {title}
        </h1>
        <p className="text-reading text-muted-foreground">{description}</p>
        {children}
      </div>
      <div className="mt-auto flex flex-col items-stretch gap-2 pt-8">{actions}</div>
    </section>
  )
}
