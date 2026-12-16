import { ADDRESS_LIMITS, ADDRESS_TAGS, type AddressTag } from '@chowder/contracts'
import { useId, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { ChoiceChips } from '@/components/ui/choice-chips'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import type { AddressConfirmProps } from '../addresses.types'
import { optionalText } from '../addresses.utils'
import { useSaveAddress } from '../hooks/use-save-address'
import { AddressesError } from './addresses-error'

// The resolved address with the details a rider needs, saved to Chowdeck as Home, Work or Other.
export function AddressConfirm({ confirm }: AddressConfirmProps) {
  const id = useId()
  const { address } = confirm

  const [houseNumber, setHouseNumber] = useState('')
  const [floor, setFloor] = useState('')
  const [direction, setDirection] = useState('')
  const [tag, setTag] = useState<AddressTag>('home')

  const { mutate: save, isPending, error } = useSaveAddress(confirm)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    save({
      ...address,
      houseNumber: optionalText(houseNumber),
      floor: optionalText(floor),
      direction: optionalText(direction),
      tag,
    })
  }

  const area = [address.city, address.state].filter(Boolean).join(', ')

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col gap-4">
      <div className="px-2">
        <p className="text-doc-title">{address.prettyName}</p>
        {area ? <p className="mt-0.5 text-ui text-muted-foreground">{area}</p> : null}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel htmlFor={`${id}-house`}>House or flat</FieldLabel>
          <Input
            id={`${id}-house`}
            maxLength={ADDRESS_LIMITS.textMaxLength}
            value={houseNumber}
            onChange={(event) => setHouseNumber(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-floor`}>Floor</FieldLabel>
          <Input
            id={`${id}-floor`}
            maxLength={ADDRESS_LIMITS.textMaxLength}
            value={floor}
            onChange={(event) => setFloor(event.target.value)}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor={`${id}-direction`}>Directions for the rider</FieldLabel>
        <Input
          id={`${id}-direction`}
          maxLength={ADDRESS_LIMITS.textMaxLength}
          value={direction}
          onChange={(event) => setDirection(event.target.value)}
        />
      </Field>
      <section aria-labelledby={`${id}-tag`} className="flex flex-col gap-2">
        <h2 id={`${id}-tag`} className="text-group-label">
          Save as
        </h2>
        <ChoiceChips
          aria-labelledby={`${id}-tag`}
          options={ADDRESS_TAGS}
          value={[tag]}
          onChange={(tags) => setTag(tags.find((next) => next !== tag) ?? tag)}
        />
      </section>
      {error ? <AddressesError error={error} reconnectTo={confirm.returnTo} /> : null}
      <div className="mt-auto pt-4">
        <Button type="submit" variant="primary" className="w-full" loading={isPending}>
          Save address
        </Button>
      </div>
    </form>
  )
}
