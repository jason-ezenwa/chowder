import { Button } from '@/components/ui/button'
import type { AuthCardProps } from './auth-card.types'
import { AuthShell } from './auth-shell'

// A form on the signed-out screen: heading, fields, then the submit button at the bottom.
export function AuthCard({
  back,
  barTitle,
  title,
  description,
  submitLabel,
  submitting,
  onSubmit,
  alternative,
  children,
}: AuthCardProps) {
  return (
    <AuthShell back={back} barTitle={barTitle}>
      <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col">
        <div className="flex flex-col gap-2">
          <h1 className="text-title">{title}</h1>
          <p className="text-reading text-muted-foreground">{description}</p>
        </div>
        <div className="pt-6 pb-8">{children}</div>
        <div className="mt-auto flex flex-col items-stretch gap-2">
          <Button type="submit" variant="primary" loading={submitting} className="w-full">
            {submitLabel}
          </Button>
          {alternative}
        </div>
      </form>
    </AuthShell>
  )
}
