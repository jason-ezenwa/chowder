import { MagnifyingGlassIcon } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { MapPinIcon } from '@phosphor-icons/react/dist/csr/MapPin'
import { NavigationArrowIcon } from '@phosphor-icons/react/dist/csr/NavigationArrow'
import { ADDRESS_LIMITS } from '@chowder/contracts'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Spinner } from '@/components/ui/spinner'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { addressSearchQueryOptions } from '../../chowdeck-api'
import {
  LOCATION_FAILED_MESSAGE,
  NO_MATCHES_MESSAGE,
  SEARCH_DEBOUNCE_MS,
  SEARCH_MIN_LENGTH,
} from '../addresses.constants'
import type { AddressSearchProps } from '../addresses.types'
import { splitDescription } from '../addresses.utils'
import { useCurrentLocation } from '../hooks/use-current-location'
import { useResolveAddress } from '../hooks/use-resolve-address'
import { AddressesError } from './addresses-error'

// Find an address to add: search Chowdeck's places, or start from where the user is.
export function AddressSearch({ addFlow }: AddressSearchProps) {
  const [text, setText] = useState('')
  // One per search, reused for the resolve, so Chowdeck bills the lookups as one session.
  const [sessionToken] = useState(() => crypto.randomUUID())
  const q = useDebouncedValue(text.trim(), SEARCH_DEBOUNCE_MS)
  const search = useQuery(addressSearchQueryOptions(q.length >= SEARCH_MIN_LENGTH ? q : '', sessionToken))

  const resolve = useResolveAddress(addFlow)
  const currentLocation = useCurrentLocation((coords) => resolve.mutate(coords))

  const suggestions = search.data?.suggestions ?? []
  const error = search.error ?? resolve.error

  return (
    <div className="flex flex-1 flex-col gap-4">
      <InputGroup size="lg">
        <InputGroupAddon>
          <MagnifyingGlassIcon aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          aria-label="Search for an address"
          placeholder="Street, area or building"
          autoComplete="off"
          maxLength={ADDRESS_LIMITS.searchMaxLength}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        {search.isFetching || resolve.isPending ? (
          <InputGroupAddon align="inline-end">
            <Spinner aria-label="Searching" />
          </InputGroupAddon>
        ) : null}
      </InputGroup>
      <Button
        type="button"
        variant="ghost"
        size="pill"
        align="start"
        loading={currentLocation.locating}
        disabled={resolve.isPending}
        onClick={currentLocation.locate}
      >
        <NavigationArrowIcon data-icon="inline-start" aria-hidden="true" className="text-primary" />
        Use my current location
      </Button>
      {currentLocation.failed ? (
        <Alert variant="destructive">
          <AlertDescription>{LOCATION_FAILED_MESSAGE}</AlertDescription>
        </Alert>
      ) : null}
      {error ? <AddressesError error={error} reconnectTo={addFlow.returnTo} /> : null}
      {suggestions.length > 0 ? (
        <ul className="surface rounded-2xl px-5 py-1">
          {suggestions.map((suggestion) => {
            const { main, area } = splitDescription(suggestion.description)

            return (
              <li key={suggestion.placeId} className="not-first:border-t">
                <button
                  type="button"
                  aria-label={suggestion.description}
                  disabled={resolve.isPending}
                  onClick={() => resolve.mutate({ placeId: suggestion.placeId, sessionToken })}
                  className="flex min-h-16 w-full items-center gap-3 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-45"
                >
                  <MapPinIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-reading-strong">{main}</span>
                    {area ? <span className="text-caption text-muted-foreground">{area}</span> : null}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : search.isSuccess ? (
        <p className="px-2 text-reading text-muted-foreground">{NO_MATCHES_MESSAGE}</p>
      ) : null}
      <p className="px-2 text-label text-muted-foreground">Saved to your Chowdeck account, so it works there too.</p>
    </div>
  )
}
