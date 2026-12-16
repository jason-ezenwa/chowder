import { Welcome } from '@/features/landing/components/welcome'
import { useRedirectSignedIn } from '@/features/landing/hooks/use-redirect-signed-in'

export function LandingPage() {
  useRedirectSignedIn()

  return <Welcome />
}
