import { Skeleton } from '@/components/ui/skeleton'
import { NO_SAVED_ADDRESSES_MESSAGE } from '../addresses.constants'
import type { SavedAddressOptionsProps } from '../addresses.types'
import { AddressRadioList } from './address-radio-list'
import { AddressesError } from './addresses-error'

// The saved addresses to pick from, or what stands in while they load, fail or are missing.
export function SavedAddressOptions({ query, reconnectTo, placeholders = 1, ...list }: SavedAddressOptionsProps) {
  if (query.isPending) {
    return Array.from({ length: placeholders }, (_, index) => <Skeleton key={index} className="h-20 w-full rounded-3xl" />)
  }

  if (query.isError) {
    return <AddressesError error={query.error} reconnectTo={reconnectTo} onRetry={() => void query.refetch()} />
  }

  if (query.data.addresses.length === 0) {
    return <p className="px-2 text-reading text-muted-foreground">{NO_SAVED_ADDRESSES_MESSAGE}</p>
  }

  return <AddressRadioList addresses={query.data.addresses} {...list} />
}
