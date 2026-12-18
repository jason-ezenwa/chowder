import { BriefcaseIcon } from '@phosphor-icons/react/dist/csr/Briefcase'
import { HouseIcon } from '@phosphor-icons/react/dist/csr/House'
import { MapPinIcon } from '@phosphor-icons/react/dist/csr/MapPin'
import { RadioGroup } from 'radix-ui'
import type { AddressRadioListProps } from '../addresses.types'
import { addressDetail, addressTitle } from '../addresses.utils'

function iconFor(tag: string | null) {
  if (tag?.toLowerCase() === 'home') return HouseIcon
  if (tag?.toLowerCase() === 'work') return BriefcaseIcon
  return MapPinIcon
}

// The saved addresses as cards to pick one from, as the picker and Delivery addresses show them.
export function AddressRadioList({ addresses, value, onChange, disabled }: AddressRadioListProps) {
  return (
    <RadioGroup.Root
      aria-label="Delivery address"
      value={value === null ? '' : String(value)}
      onValueChange={(next) => onChange(Number(next))}
      disabled={disabled}
      className="flex flex-col gap-3"
    >
      {addresses.map((address) => {
        const Icon = iconFor(address.tag)
        const detail = addressDetail(address)

        return (
          <RadioGroup.Item
            key={address.id}
            value={String(address.id)}
            className="group/address surface flex items-center gap-3 rounded-3xl p-4 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-45 data-[state=checked]:border-[1.5px] data-[state=checked]:border-primary"
          >
            <Icon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground group-data-[state=checked]/address:text-primary" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="line-clamp-2 text-tile">{addressTitle(address)}</span>
              {detail ? <span className="line-clamp-2 text-caption text-muted-foreground">{detail}</span> : null}
            </span>
            <span
              aria-hidden="true"
              className="size-[22px] shrink-0 rounded-full border-2 border-border group-data-[state=checked]/address:border-[7px] group-data-[state=checked]/address:border-primary"
            />
          </RadioGroup.Item>
        )
      })}
    </RadioGroup.Root>
  )
}
