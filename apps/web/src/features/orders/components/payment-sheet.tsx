import type { PaymentOption } from '@chowder/contracts'
import { CreditCardIcon } from '@phosphor-icons/react/dist/csr/CreditCard'
import { WalletIcon } from '@phosphor-icons/react/dist/csr/Wallet'
import { RadioGroup } from 'radix-ui'
import { ListRowIcon } from '@/components/ui/list'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { PAYMENT_SHEET_LINE, PAYMENT_SUBLINES } from '../orders.constants'
import type { PaymentSheetProps } from '../orders.types'
import { paymentKey } from '../orders.utils'

export function PaymentIcon({ method }: Pick<PaymentOption, 'method'>) {
  return method === 'card' ? <CreditCardIcon /> : <WalletIcon />
}

// The payments Chowdeck can take for this order, to pick one. Picking closes the sheet.
export function PaymentSheet({ open, onOpenChange, options, current, onPick }: PaymentSheetProps) {
  const pick = (key: string) => {
    onOpenChange(false)
    const option = options.find((candidate) => paymentKey(candidate) === key)
    if (option && key !== paymentKey(current)) onPick(option)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom">
        <SheetTitle className="text-doc-title">Pay with</SheetTitle>
        <SheetDescription className="mt-1 text-caption">{PAYMENT_SHEET_LINE}</SheetDescription>
        <RadioGroup.Root aria-label="Pay with" value={paymentKey(current)} onValueChange={pick} className="mt-3 flex flex-col">
          {options.map((option) => (
            <RadioGroup.Item
              key={paymentKey(option)}
              value={paymentKey(option)}
              aria-label={option.label}
              className="group/payment flex min-h-16 items-center gap-3 py-2 text-left outline-none not-first:border-t focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <ListRowIcon>
                <PaymentIcon method={option.method} />
              </ListRowIcon>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-reading-strong">{option.label}</span>
                <span className="text-caption text-muted-foreground">{PAYMENT_SUBLINES[option.method]}</span>
              </span>
              <span
                aria-hidden="true"
                className="size-[22px] shrink-0 rounded-full border-2 border-border group-data-[state=checked]/payment:border-[7px] group-data-[state=checked]/payment:border-primary"
              />
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
      </SheetContent>
    </Sheet>
  )
}
