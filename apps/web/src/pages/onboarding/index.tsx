import { useNavigate } from 'react-router'
import { AuthShell } from '@/components/auth-card/auth-shell'
import { OnboardingForm } from '@/features/onboarding/components/onboarding-form'
import { PATHS } from '@/lib/auth/auth.constants'

// After the email is verified: the tastes, then on to connecting Chowdeck.
export function OnboardingPage() {
  const navigate = useNavigate()

  return (
    <AuthShell back={false} barTitle="Step 2 of 3">
      <OnboardingForm onDone={() => navigate(PATHS.onboardingConnect, { replace: true })} />
    </AuthShell>
  )
}
