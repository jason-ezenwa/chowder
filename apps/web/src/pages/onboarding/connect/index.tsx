import { AuthShell } from '@/components/auth-card/auth-shell'
import { ConnectChowdeck } from '@/features/chowdeck/connect/components/connect-chowdeck'
import { PATHS } from '@/lib/auth/auth.constants'

// Onboarding's last step: connect Chowdeck, or go straight to the chat.
export function OnboardingConnectPage() {
  return (
    <AuthShell back={false} barTitle="Step 3 of 3">
      <ConnectChowdeck returnTo={PATHS.onboardingConnect} notNowTo={PATHS.home} />
    </AuthShell>
  )
}
