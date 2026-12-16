import type { Tastes } from '@chowder/contracts'
import { useState, type FormEvent } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { TastePickers } from '@/features/tastes/components/taste-pickers'
import { ApiError } from '@/lib/api/api-fetch'
import { createProfile, profileQueryOptions } from '@/lib/profile/profile-api'
import { HTTP_CONFLICT } from '@/lib/profile/profile.constants'
import { queryClient } from '@/lib/query-client'
import { EMPTY_TASTES } from '../onboarding.constants'
import type { OnboardingFormProps } from '../onboarding.types'

// Step 2 of 2: the tastes Chowder picks around. Every question can be left as it is.
export function OnboardingForm({ onDone }: OnboardingFormProps) {
  const [tastes, setTastes] = useState<Tastes>(EMPTY_TASTES)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setFailed(false)

    try {
      queryClient.setQueryData(profileQueryOptions.queryKey, await createProfile(tastes))
      onDone()
    } catch (error) {
      // Saved already, from another tab or an earlier tap.
      if (error instanceof ApiError && error.status === HTTP_CONFLICT) {
        onDone()
        return
      }

      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col">
      <div className="flex flex-col gap-2">
        <h1 className="text-title">What should I know?</h1>
        <p className="text-reading text-muted-foreground">Pick what applies. You can change it any time.</p>
      </div>
      {failed ? (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>We couldn't save your tastes. Try again.</AlertDescription>
        </Alert>
      ) : null}
      <div className="pt-6 pb-8">
        <TastePickers value={tastes} onChange={setTastes} />
      </div>
      <div className="mt-auto">
        <Button type="submit" variant="primary" loading={saving} className="w-full">
          Get started
        </Button>
      </div>
    </form>
  )
}
