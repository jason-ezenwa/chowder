import { APP_CONFIG } from '@chowder/contracts'
import { ArrowsLeftRightIcon } from '@phosphor-icons/react/dist/csr/ArrowsLeftRight'
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check'
import { ProhibitIcon } from '@phosphor-icons/react/dist/csr/Prohibit'
import { useNavigate } from 'react-router'
import { Mark } from '@/components/brand/mark'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ChowdeckMark } from '../../components/chowdeck-mark'
import { chowdeckErrorCode } from '../../chowdeck.utils'
import { CHOWDECK_ERROR_MESSAGES } from '../../chowdeck.constants'
import { CONNECT_CAN, CONNECT_CANNOT, START_FAILED_MESSAGE } from '../connect.constants'
import type { ConnectChowdeckProps } from '../connect.types'
import { useStartConnect } from '../hooks/use-start-connect'

// The Connect screen, for onboarding's last step and for every other way in.
export function ConnectChowdeck({ returnTo, notNowTo }: ConnectChowdeckProps) {
  const navigate = useNavigate()
  const { mutate: start, isPending, isSuccess, error } = useStartConnect()

  return (
    <section aria-labelledby="connect-chowdeck-title" className="flex flex-1 flex-col">
      <div className="flex items-center justify-center gap-3">
        <Mark size="lg" />
        <ArrowsLeftRightIcon aria-hidden="true" className="size-5 text-muted-foreground" />
        <ChowdeckMark size="lg" />
      </div>
      <h1 id="connect-chowdeck-title" className="mt-6 text-center text-title">
        Connect <span className="text-chowdeck">Chowdeck</span>
      </h1>
      <p className="mt-2 text-center text-reading text-muted-foreground">
        {APP_CONFIG.name} finds food and places orders through your Chowdeck account.
      </p>
      <div className="surface mt-6 rounded-2xl px-5 py-2">
        <h2 className="mt-3 mb-1 text-group-label">{APP_CONFIG.name} can</h2>
        <ul className="text-reading">
          {CONNECT_CAN.map((item) => (
            <li key={item} className="flex gap-3 py-2">
              <CheckIcon aria-hidden="true" weight="bold" className="mt-0.5 size-5 shrink-0 text-primary" />
              {item}
            </li>
          ))}
        </ul>
        <Separator className="mt-2 mb-3" />
        <h2 className="mb-1 text-group-label">{APP_CONFIG.name} can’t</h2>
        <ul className="mb-2 text-reading text-muted-foreground">
          {CONNECT_CANNOT.map((item) => (
            <li key={item} className="flex gap-3 py-2">
              <ProhibitIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
              {item}
            </li>
          ))}
        </ul>
      </div>
      {error ? (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>
            {chowdeckErrorCode(error) === 'chowdeck-unavailable'
              ? CHOWDECK_ERROR_MESSAGES['chowdeck-unavailable']
              : START_FAILED_MESSAGE}
          </AlertDescription>
        </Alert>
      ) : null}
      <div className="mt-auto flex flex-col gap-2 pt-8">
        <Button type="button" variant="primary" loading={isPending || isSuccess} onClick={() => start(returnTo)}>
          Continue to Chowdeck
        </Button>
        <p className="mt-1 text-center text-label text-muted-foreground">
          You’ll sign in on Chowdeck, then come back here.
        </p>
        <Button type="button" variant="ghost" onClick={() => navigate(notNowTo)}>
          Not now
        </Button>
      </div>
    </section>
  )
}
