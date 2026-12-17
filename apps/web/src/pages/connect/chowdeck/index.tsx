import { useSearchParams } from 'react-router'
import { AuthShell } from '@/components/auth-card/auth-shell'
import { ConnectChowdeck } from '@/features/chowdeck/connect/components/connect-chowdeck'
import { returnPathFrom } from '@/features/chowdeck/chowdeck.utils'

// The Connect screen from Profile or the chat; back and "Not now" return there.
export function ConnectChowdeckPage() {
  const [searchParams] = useSearchParams()
  const returnTo = returnPathFrom(searchParams.get('returnTo'))

  return (
    <AuthShell back={returnTo}>
      <ConnectChowdeck returnTo={returnTo} notNowTo={returnTo} />
    </AuthShell>
  )
}
