import { AuthShell } from '@/components/auth-card/auth-shell'
import { CallbackFailed } from '@/features/chowdeck/connect/components/callback-failed'

export function ChowdeckCallbackPage() {
  return (
    <AuthShell back={false}>
      <CallbackFailed />
    </AuthShell>
  )
}
