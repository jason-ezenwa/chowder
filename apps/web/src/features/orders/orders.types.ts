import type { ChosenPayment, MoneyLine, OrderLine, PaymentOption } from '@chowder/contracts'

export type OrderConfirmationCardProps = {
  quoteId: string
  approvalId: string
  onConfirm: (approvalId: string) => void
}

export type MoneyRowsProps = { lines: OrderLine[]; fees: MoneyLine[] }

export type OrderProgressProps = { step: number }

export type OrderTimelineProps = OrderProgressProps & { restaurant: string }

export type PaymentSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  options: PaymentOption[]
  current: ChosenPayment
  onPick: (option: PaymentOption) => void
}
