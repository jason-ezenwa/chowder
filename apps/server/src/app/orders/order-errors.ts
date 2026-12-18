import { HttpException } from '@nestjs/common';
import type { OrderErrorCode, PaymentRefusal } from '@chowder/contracts';
import { ORDER_ERRORS } from './orders.constants';

// `detail` adds what the client shows: the shortfall, or Chowdeck's reason.
export function orderError(
  code: OrderErrorCode,
  detail: Record<string, unknown> = {},
): HttpException {
  const { status, message } = ORDER_ERRORS[code];
  return new HttpException({ statusCode: status, code, message, ...detail }, status);
}

export function paymentRefusedError({ kind, ...detail }: PaymentRefusal): HttpException {
  return orderError(kind, detail);
}
